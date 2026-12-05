import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { MoreThan, Repository } from "typeorm";
import { Lodge} from "../entities/lodge.entity";
import { LodgeStatus } from "../enums/lodge.enum";
import type { SafeLodge } from "../types/lodge-search.type";
import { toSafeLodge } from "../utils/lodge.utils";

const DEFAULT_LIMIT = 3;
const MAX_LIMIT = 12;
const CACHE_TTL_MS = 60 * 1000;
const MIN_LOVED_RATING = 4;
const PRIOR_RATING = 4;
const PRIOR_WEIGHT = 3;

export type RecommendationReason = "TOP_RATED" | "NEW";

export type TopLodge = SafeLodge & {
  recommendation: { reason: RecommendationReason };
};

interface CachedTopLodges {
  data: TopLodge[];
  expiresAt: number;
}

@Injectable()
export class LodgeTopService {
  private readonly cache = new Map<number, CachedTopLodges>();

  constructor(
    @InjectRepository(Lodge)
    private readonly lodgeRepository: Repository<Lodge>,
  ) {}


  async getTopLodges(limit?: number): Promise<TopLodge[]> {
    const size = this.resolveSize(limit);
    const cached = this.cache.get(size);

    if (cached && cached.expiresAt > Date.now()) {
      return cached.data;
    }

    const data = await this.loadTopLodges(size);
    this.cache.set(size, { data, expiresAt: Date.now() + CACHE_TTL_MS });

    return data;
  }

  private async loadTopLodges(size: number): Promise<TopLodge[]> {
    const lodges = await this.lodgeRepository.find({
      where: { status: LodgeStatus.APPROVED, available_rooms: MoreThan(0) },
      relations: { amenities: { amenity: true } },
    });

    const topRated = lodges
      .filter(
        (lodge) =>
          lodge.ratingCount > 0 && lodge.ratingAvg >= MIN_LOVED_RATING,
      )
      .sort(
        (a, b) =>
          this.weightedRating(b.ratingAvg, b.ratingCount) -
            this.weightedRating(a.ratingAvg, a.ratingCount) ||
          b.ratingCount - a.ratingCount,
      );

    // Until enough lodges have good reviews, fill up with the newest unreviewed
    // ones (a higher id means a newer lodge).
    const unreviewed = lodges
      .filter((lodge) => lodge.ratingCount === 0)
      .sort((a, b) => b.id - a.id);

    return [
      ...topRated.map((lodge) => this.toTopLodge(lodge, "TOP_RATED")),
      ...unreviewed.map((lodge) => this.toTopLodge(lodge, "NEW")),
    ].slice(0, size);
  }

  private toTopLodge(lodge: Lodge, reason: RecommendationReason): TopLodge {
    return { ...toSafeLodge(lodge), recommendation: { reason } };
  }

  private weightedRating(average: number, count: number): number {
    return (
      (count * average + PRIOR_WEIGHT * PRIOR_RATING) / (count + PRIOR_WEIGHT)
    );
  }

  private resolveSize(limit?: number): number {
    if (limit === undefined || !Number.isFinite(limit)) {
      return DEFAULT_LIMIT;
    }

    return Math.min(Math.max(Math.trunc(limit), 1), MAX_LIMIT);
  }
}