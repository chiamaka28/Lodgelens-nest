import type { Amenity } from "../entities/amenity.entity";
import type { Lodge } from "../entities/lodge.entity";
import type { RankingCriterion } from "./query-interpretation.types";

export type ScoringCriterion = RankingCriterion | "PREFERENCE_FIT";
export type MatchType = "EXACT" | "PARTIAL";

export type SearchNotice =
  | "NOT_UNDERSTOOD"
  | "NO_EXACT_MATCHES"
  | "APPROXIMATE_RESULTS"
  | null;

export type AmenityView = Pick<Amenity, "id" | "name" | "icon">;

export type SafeLodge = Omit<
  Lodge,
  "ownerId" | "embedding" | "amenities" | "faculties"
> & {
  amenities: AmenityView[];
};

export interface ReferenceData {
  amenityNames: string[];
  facultyNames: string[];
  amenityIdByName: Map<string, number>;
  facultyIdByName: Map<string, number>;
}

export interface Candidate {
  roomType: string;
  rentPerYear: number;
  distanceToCampusM: number | null;
  ratingAvg: number;
  ratingCount: number;
  embedding: number[] | null;
  amenityIds: Set<number>;
  facultyDistances: Map<number, number>;
  view: SafeLodge;
}

/** shortfall: 0 = requirement met, 1 = missed completely. */
export interface Evaluation {
  shortfall: number;
  note?: string;
}

export interface Requirement {
  label: string;
  evaluate: (candidate: Candidate) => Evaluation;
}

export interface EvaluatedCandidate {
  candidate: Candidate;
  unmet: string[];
  shortfall: number;
}

export interface LodgeMatch {
  type: MatchType;
  unmetRequirements: string[];
  score: number;
}

export type SearchedLodge = SafeLodge & {
  match: LodgeMatch;
};

export interface SearchResponse {
  lodges: SearchedLodge[];
  notice: SearchNotice;
}