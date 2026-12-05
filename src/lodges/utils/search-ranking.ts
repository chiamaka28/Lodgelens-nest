import {
  DEFAULT_WEIGHT,
  IMPORTANCE_WEIGHT,
  PREFERENCE_FIT_WEIGHT,
  RATING_ENABLED,
} from "../types/lodge-search.constants";
import type {
  Candidate,
  ReferenceData,
  ScoringCriterion,
} from "../types/lodge-search.type";
import type {
  InterpretedLodgeQuery,
  PreferenceImportance,
  RankingCriterion,
} from "../types/query-interpretation.types";
import { buildPreferenceChecks } from "./lodge.utils";

export function cosineSimilarity(a: number[], b: number[]): number {
  const length = Math.min(a.length, b.length);
  let dot = 0;
  let normA = 0;
  let normB = 0;

  for (let i = 0; i < length; i++) {
    dot += a[i]! * b[i]!;
    normA += a[i]! * a[i]!;
    normB += b[i]! * b[i]!;
  }

  return normA > 0 && normB > 0 ? dot / Math.sqrt(normA * normB) : 0;
}

/** Scales values to 0..1 across the lodges being ranked. null scores 0. */
export function minMaxNormalize(
  values: Array<number | null>,
  higherIsBetter: boolean,
): number[] {
  const present = values.filter((v): v is number => v !== null);

  if (present.length === 0) {
    return values.map(() => 0);
  }

  const min = Math.min(...present);
  const max = Math.max(...present);

  if (max === min) {
    return values.map((v) => (v === null ? 0 : 1));
  }

  return values.map((v) => {
    if (v === null) return 0;
    const scaled = (v - min) / (max - min);
    return higherIsBetter ? scaled : 1 - scaled;
  });
}

export function buildWeights(
  interpretation: InterpretedLodgeQuery | null,
  active: ScoringCriterion[],
): Map<ScoringCriterion, number> {
  const importance = new Map<RankingCriterion, PreferenceImportance>();

  for (const priority of interpretation?.priorities ?? []) {
    importance.set(priority.criterion, priority.importance);
  }

  // Budget wording can imply a priority Gemini didn't list explicitly.
  if (!importance.has("AFFORDABILITY")) {
    if (interpretation?.budget.intent === "CHEAPEST") {
      importance.set("AFFORDABILITY", "HIGH");
    } else if (interpretation?.budget.intent === "AFFORDABLE") {
      importance.set("AFFORDABILITY", "MEDIUM");
    }
  }

  const raw = new Map<ScoringCriterion, number>();

  for (const criterion of active) {
    if (criterion === "PREFERENCE_FIT") {
      raw.set(criterion, PREFERENCE_FIT_WEIGHT);
      continue;
    }

    const level = importance.get(criterion);
    raw.set(
      criterion,
      level ? IMPORTANCE_WEIGHT[level] : DEFAULT_WEIGHT[criterion],
    );
  }

  const total = [...raw.values()].reduce((sum, weight) => sum + weight, 0);

  return new Map(
    [...raw.entries()].map(([criterion, weight]) => [
      criterion,
      weight / total,
    ]),
  );
}

export function scoreCandidates(
  candidates: Candidate[],
  interpretation: InterpretedLodgeQuery | null,
  reference: ReferenceData,
  queryEmbedding: number[] | null,
): number[] {
  const values = new Map<ScoringCriterion, number[]>();

  if (queryEmbedding) {
    values.set(
      "SEMANTIC_RELEVANCE",
      minMaxNormalize(
        candidates.map((candidate) =>
          candidate.embedding
            ? cosineSimilarity(candidate.embedding, queryEmbedding)
            : null,
        ),
        true,
      ),
    );
  }

  // Rent, distance and preferences only apply when the query was interpreted.
  // Without an interpretation, ranking is purely semantic.
  if (interpretation) {
    const facultyName = interpretation.location.facultyName;
    const facultyId = facultyName
      ? (reference.facultyIdByName.get(facultyName) ?? null)
      : null;

    values.set(
      "AFFORDABILITY",
      minMaxNormalize(
        candidates.map((candidate) => candidate.rentPerYear),
        false,
      ),
    );

    // Distance to the named faculty if there is one, else to the campus point.
    values.set(
      "PROXIMITY",
      minMaxNormalize(
        candidates.map((candidate) =>
          facultyId !== null
            ? (candidate.facultyDistances.get(facultyId) ?? null)
            : candidate.distanceToCampusM,
        ),
        false,
      ),
    );

    const preferenceChecks = buildPreferenceChecks(interpretation, reference);

    if (preferenceChecks.length > 0) {
      values.set(
        "PREFERENCE_FIT",
        candidates.map(
          (candidate) =>
            preferenceChecks.filter((check) => check(candidate)).length /
            preferenceChecks.length,
        ),
      );
    }

    if (RATING_ENABLED) {
      values.set(
        "RATING",
        candidates.map((candidate) =>
          candidate.ratingCount > 0 ? candidate.ratingAvg / 5 : 0,
        ),
      );
    }
  }

  const weights = buildWeights(interpretation, [...values.keys()]);

  return candidates.map((_, index) => {
    let score = 0;

    for (const [criterion, list] of values) {
      score += (weights.get(criterion) ?? 0) * list[index]!;
    }

    return score;
  });
}