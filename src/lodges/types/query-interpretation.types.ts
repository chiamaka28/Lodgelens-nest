export type PreferenceImportance = "LOW" | "MEDIUM" | "HIGH";

export type PreferenceMode = "REQUIRED" | "PREFERRED";

export type BudgetIntent = "CHEAPEST" | "AFFORDABLE" | "NO_PREFERENCE";

export type RankingCriterion =
  | "AFFORDABILITY"
  | "PROXIMITY"
  | "SEMANTIC_RELEVANCE"
  | "RATING";

export interface InterpretedAmenity {
  name: string;
  mode: PreferenceMode;
}

export interface InterpretedRoomType {
  value: "SELF_CONTAIN" | "SINGLE_ROOM" | "FLAT";
  mode: PreferenceMode;
}

export interface InterpretedBudget {
  intent: BudgetIntent;
  maxRentPerYear: number | null;
}

export interface InterpretedLocation {
  facultyName: string | null;
  mode: PreferenceMode;
}

export interface InterpretedPriority {
  criterion: RankingCriterion;
  importance: PreferenceImportance;
}

export interface InterpretedLodgeQuery {
  roomType: InterpretedRoomType | null;
  amenities: InterpretedAmenity[];
  budget: InterpretedBudget;
  location: InterpretedLocation;
  priorities: InterpretedPriority[];
  /** Vague qualities the structured fields can't capture. May be "". */
  semanticText: string;
  confidence: number;
}

/** Real names from the database, so Gemini returns exact matches. */
export interface InterpreterReferenceData {
  amenityNames: string[];
  facultyNames: string[];
}