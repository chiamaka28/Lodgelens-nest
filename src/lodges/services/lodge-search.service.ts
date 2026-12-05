import {
  Injectable,
  Logger,
  ServiceUnavailableException,
} from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { MoreThan, Repository } from "typeorm";
import { EmbeddingService } from "../../common/services/embedding.service";
import { Amenity } from "../entities/amenity.entity";
import { Faculty } from "../entities/faculty.entity";
import { Lodge} from "../entities/lodge.entity";
import { LodgeStatus } from "../enums/lodge.enum";
import {
  CACHE_MAX_ENTRIES,
  CACHE_TTL_MS,
  INTERPRETATION_TIMEOUT_MS,
  MAX_INTERPRETATION_ATTEMPTS,
  MAX_RESULTS,
  RETRY_DELAY_MS,
} from "../types/lodge-search.constants";
import type {
  ReferenceData,
  SearchResponse,
  SearchedLodge,
} from "../types/lodge-search.type";
import type { InterpretedLodgeQuery } from "../types/query-interpretation.types";
import {
  buildRequirements,
  evaluateCandidates,
  isNotUnderstood,
  resolveNotice,
  selectPool,
  sleep,
  toCandidate,
  withTimeout,
} from "../utils/lodge.utils";
import { scoreCandidates } from "../utils/search-ranking";
import { interpretLodgeQuery } from "./query-interpretation.service";

interface CachedInterpretation {
  value: InterpretedLodgeQuery;
  expiresAt: number;
}

@Injectable()
export class LodgeSearchService {
  private readonly logger = new Logger(LodgeSearchService.name);
  private readonly interpretationCache = new Map<string, CachedInterpretation>();

  constructor(
    @InjectRepository(Lodge)
    private readonly lodgeRepository: Repository<Lodge>,
    @InjectRepository(Amenity)
    private readonly amenityRepository: Repository<Amenity>,
    @InjectRepository(Faculty)
    private readonly facultyRepository: Repository<Faculty>,
    private readonly embeddingService: EmbeddingService,
  ) {}

  // ---- Public entry point -----------------------------------------------

  async searchLodges(rawQuery: string): Promise<SearchResponse> {
    const query = rawQuery.trim();
    const reference = await this.loadReferenceData();

    const [interpretation, rows] = await Promise.all([
      this.getInterpretation(query, reference),
      this.findAvailableLodges(),
    ]);

    this.logger.debug(`Interpretation: ${JSON.stringify(interpretation)}`);

    // Gemini isn't sure what the user meant and found nothing to filter on.
    if (interpretation && isNotUnderstood(interpretation)) {
      return { lodges: [], notice: "NOT_UNDERSTOOD" };
    }

    if (rows.length === 0) {
      return { lodges: [], notice: null };
    }

    // Embed only the vague part of the query. If Gemini failed, use the raw query.
    // An empty semanticText ("") means there is nothing vague to embed.
    const semanticText = interpretation ? interpretation.semanticText : query;
    const queryEmbedding = semanticText
      ? await this.embedQuery(semanticText)
      : null;

    if (!interpretation && !queryEmbedding) {
      throw new ServiceUnavailableException("Search is temporarily unavailable");
    }

    const requirements = interpretation
      ? buildRequirements(interpretation, reference)
      : [];

    const evaluated = evaluateCandidates(rows.map(toCandidate), requirements);
    const { pool, matchType } = selectPool(evaluated, requirements.length);

    const scores = scoreCandidates(
      pool.map((item) => item.candidate),
      interpretation,
      reference,
      queryEmbedding,
    );

    // Smallest total shortfall first (all zero for exact matches), then score.
    const lodges: SearchedLodge[] = pool
      .map((item, index) => ({ ...item, score: scores[index]! }))
      .sort((a, b) => a.shortfall - b.shortfall || b.score - a.score)
      .slice(0, MAX_RESULTS)
      .map(({ candidate, unmet, score }) => ({
        ...candidate.view,
        match: {
          type: matchType,
          unmetRequirements: unmet,
          score: Math.round(score * 1000) / 1000,
        },
      }));

    return { lodges, notice: resolveNotice(interpretation, matchType) };
  }

  // ---- Data loading -----------------------------------------------------

  private async loadReferenceData(): Promise<ReferenceData> {
    const [amenities, faculties] = await Promise.all([
      this.amenityRepository.find(),
      this.facultyRepository.find(),
    ]);

    return {
      amenityNames: amenities.map((a) => a.name),
      facultyNames: faculties.map((f) => f.name),
      amenityIdByName: new Map(amenities.map((a) => [a.name, a.id])),
      facultyIdByName: new Map(faculties.map((f) => [f.name, f.id])),
    };
  }

  /** Lodges with no available rooms never appear in search results. */
  private findAvailableLodges(): Promise<Lodge[]> {
    return this.lodgeRepository.find({
      where: { status: LodgeStatus.APPROVED, available_rooms: MoreThan(0) },
      relations: { amenities: { amenity: true }, faculties: true },
    });
  }

  // ---- Query interpretation (cached, with timeout and fallback) ---------

  /** Returns null when Gemini fails, so search can fall back to plain semantic. */
  private async getInterpretation(
    query: string,
    reference: ReferenceData,
  ): Promise<InterpretedLodgeQuery | null> {
    const key = query.toLowerCase().replace(/\s+/g, " ");
    const cached = this.readCache(key);

    if (cached) return cached;

    for (let attempt = 1; attempt <= MAX_INTERPRETATION_ATTEMPTS; attempt++) {
      try {
        const value = await withTimeout(
          interpretLodgeQuery(query, {
            amenityNames: reference.amenityNames,
            facultyNames: reference.facultyNames,
          }),
          INTERPRETATION_TIMEOUT_MS,
        );

        this.writeCache(key, value);
        return value;
      } catch (error) {
        // Retry once when Google reports overload or rate limiting.
        // Timeouts are not retried: waiting again would only slow the search.
        const status = (error as { status?: number }).status;
        const isTransient = status === 503 || status === 429;

        if (isTransient && attempt < MAX_INTERPRETATION_ATTEMPTS) {
          await sleep(RETRY_DELAY_MS);
          continue;
        }

        this.logger.error(
          "Query interpretation failed, using plain semantic search",
          error instanceof Error ? error.stack : String(error),
        );
        return null;
      }
    }

    return null;
  }

  private readCache(key: string): InterpretedLodgeQuery | null {
    const entry = this.interpretationCache.get(key);
    return entry && entry.expiresAt > Date.now() ? entry.value : null;
  }

  private writeCache(key: string, value: InterpretedLodgeQuery): void {
    if (this.interpretationCache.size >= CACHE_MAX_ENTRIES) {
      const oldest = this.interpretationCache.keys().next().value;
      if (oldest !== undefined) {
        this.interpretationCache.delete(oldest);
      }
    }

    this.interpretationCache.set(key, {
      value,
      expiresAt: Date.now() + CACHE_TTL_MS,
    });
  }

  // ---- Embedding --------------------------------------------------------

  private async embedQuery(text: string): Promise<number[] | null> {
    try {
      return await this.embeddingService.embed(text, "query");
    } catch (error) {
      this.logger.error(
        "Query embedding failed",
        error instanceof Error ? error.stack : String(error),
      );
      return null;
    }
  }
}