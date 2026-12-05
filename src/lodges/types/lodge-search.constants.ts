import type {
  PreferenceImportance,
  RankingCriterion,
} from "./query-interpretation.types";

export const MAX_RESULTS = 20;

export const INTERPRETATION_TIMEOUT_MS = 12_000;
export const MAX_INTERPRETATION_ATTEMPTS = 2;
export const RETRY_DELAY_MS = 1_500;

export const CACHE_TTL_MS = 10 * 60 * 1000;
export const CACHE_MAX_ENTRIES = 500;

/** A REQUIRED faculty condition means "within this distance of the faculty". */
export const REQUIRED_FACULTY_RADIUS_M = 1_000;

/** Below this confidence, with nothing extracted, the query is "not understood". */
export const LOW_CONFIDENCE_THRESHOLD = 0.3;

/** v1: reviews carry no ranking weight. Flip to true to include ratings. */
export const RATING_ENABLED = false;

export const IMPORTANCE_WEIGHT: Record<PreferenceImportance, number> = {
  LOW: 1,
  MEDIUM: 2,
  HIGH: 4,
};

/** Used when the user expressed no priority for a criterion. */
export const DEFAULT_WEIGHT: Record<RankingCriterion, number> = {
  SEMANTIC_RELEVANCE: 2,
  AFFORDABILITY: 0.5,
  PROXIMITY: 0.5,
  RATING: 0.5,
};

/** Weight of how many PREFERRED amenities / room type a lodge satisfies. */
export const PREFERENCE_FIT_WEIGHT = 2;

export const ROOM_TYPE_LABEL: Record<string, string> = {
  SELF_CONTAIN: "Self-contained",
  SINGLE_ROOM: "Single room",
  FLAT: "Flat",
};