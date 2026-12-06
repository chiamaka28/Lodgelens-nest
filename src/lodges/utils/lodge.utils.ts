import { NotificationType } from "../../notification/enums/notification.enums";
import { CreateLodgeDto } from "../dto/lodge.dto";
import type { Lodge } from "../entities/lodge.entity";
import { LodgeStatus } from "../enums/lodge.enum";
import {
  LOW_CONFIDENCE_THRESHOLD,
  REQUIRED_FACULTY_RADIUS_M,
  ROOM_TYPE_LABEL,
} from "../types/lodge-search.constants";
import type {
  Candidate,
  EvaluatedCandidate,
  MatchType,
  ReferenceData,
  Requirement,
  SafeLodge,
  SearchNotice,
} from "../types/lodge-search.type";
import type { InterpretedLodgeQuery } from "../types/query-interpretation.types";


export function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(
      () => reject(new Error("Query interpretation timed out")),
      ms,
    );

    promise.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (error) => {
        clearTimeout(timer);
        reject(error);
      },
    );
  });
}


export function toSafeLodge(lodge: Lodge): SafeLodge {
  const { ownerId, embedding, amenities, faculties, ...rest } = lodge;

  return {
    ...rest,
    amenities: amenities.map(({ amenity }) => ({
      id: amenity.id,
      name: amenity.name,
      icon: amenity.icon,
    })),
  };
}

export function toCandidate(lodge: Lodge): Candidate {
  return {
    roomType: lodge.roomType,
    rentPerYear: lodge.rentPerYear,
    distanceToCampusM: lodge.distanceToCampusM ?? null,
    ratingAvg: lodge.ratingAvg,
    ratingCount: lodge.ratingCount,
    embedding: Array.isArray(lodge.embedding) ? lodge.embedding : null,
    amenityIds: new Set(lodge.amenities.map((item) => item.amenityId)),
    facultyDistances: new Map(
      lodge.faculties.map((item) => [item.facultyId, item.distanceM]),
    ),
    view: toSafeLodge(lodge),
  };
}


/** Nothing usable extracted and Gemini itself is unsure what the user meant. */
export function isNotUnderstood(
  interpretation: InterpretedLodgeQuery,
): boolean {
  const extractedNothing =
    interpretation.roomType === null &&
    interpretation.amenities.length === 0 &&
    interpretation.budget.maxRentPerYear === null &&
    interpretation.budget.intent === "NO_PREFERENCE" &&
    interpretation.location.facultyName === null;

  return extractedNothing && interpretation.confidence < LOW_CONFIDENCE_THRESHOLD;
}

export function resolveNotice(
  interpretation: InterpretedLodgeQuery | null,
  matchType: MatchType,
): SearchNotice {
  if (!interpretation) return "APPROXIMATE_RESULTS";
  if (matchType === "PARTIAL") return "NO_EXACT_MATCHES";
  return null;
}


export function buildRequirements(
  interpretation: InterpretedLodgeQuery,
  reference: ReferenceData,
): Requirement[] {
  const requirements: Requirement[] = [];

  if (interpretation.roomType?.mode === "REQUIRED") {
    const roomType = interpretation.roomType.value;

    requirements.push({
      label: `Room type: ${ROOM_TYPE_LABEL[roomType] ?? roomType}`,
      evaluate: (candidate) => ({
        shortfall: candidate.roomType === roomType ? 0 : 1,
      }),
    });
  }

  for (const amenity of interpretation.amenities) {
    if (amenity.mode !== "REQUIRED") continue;

    const amenityId = reference.amenityIdByName.get(amenity.name);
    if (amenityId === undefined) continue;

    requirements.push({
      label: amenity.name,
      evaluate: (candidate) => ({
        shortfall: candidate.amenityIds.has(amenityId) ? 0 : 1,
      }),
    });
  }

  const maxRent = interpretation.budget.maxRentPerYear;

  if (maxRent !== null) {
    requirements.push({
      label: `Rent of ₦${maxRent.toLocaleString("en-NG")} per year or less`,
      evaluate: (candidate) => {
        if (candidate.rentPerYear <= maxRent) {
          return { shortfall: 0 };
        }

        const over = candidate.rentPerYear - maxRent;

        return {
          shortfall: over / candidate.rentPerYear,
          note: `₦${over.toLocaleString("en-NG")} over`,
        };
      },
    });
  }

  const { facultyName, mode } = interpretation.location;

  if (facultyName && mode === "REQUIRED") {
    const facultyId = reference.facultyIdByName.get(facultyName);

    if (facultyId !== undefined) {
      requirements.push({
        label: `Within ${REQUIRED_FACULTY_RADIUS_M} m of ${facultyName}`,
        evaluate: (candidate) => {
          const distance = candidate.facultyDistances.get(facultyId);

          if (distance === undefined) {
            return { shortfall: 1, note: "distance unknown" };
          }

          if (distance <= REQUIRED_FACULTY_RADIUS_M) {
            return { shortfall: 0 };
          }

          return {
            shortfall: (distance - REQUIRED_FACULTY_RADIUS_M) / distance,
            note: `${distance} m away`,
          };
        },
      });
    }
  }

  return requirements;
}

export function buildPreferenceChecks(
  interpretation: InterpretedLodgeQuery,
  reference: ReferenceData,
): Array<(candidate: Candidate) => boolean> {
  const checks: Array<(candidate: Candidate) => boolean> = [];

  if (interpretation.roomType?.mode === "PREFERRED") {
    const roomType = interpretation.roomType.value;
    checks.push((candidate) => candidate.roomType === roomType);
  }

  for (const amenity of interpretation.amenities) {
    if (amenity.mode !== "PREFERRED") continue;

    const amenityId = reference.amenityIdByName.get(amenity.name);
    if (amenityId === undefined) continue;

    checks.push((candidate) => candidate.amenityIds.has(amenityId));
  }

  return checks;
}


export function evaluateCandidates(
  candidates: Candidate[],
  requirements: Requirement[],
): EvaluatedCandidate[] {
  return candidates.map((candidate) => {
    const unmet: string[] = [];
    let shortfall = 0;

    for (const requirement of requirements) {
      const result = requirement.evaluate(candidate);
      if (result.shortfall <= 0) continue;

      shortfall += result.shortfall;
      unmet.push(
        result.note
          ? `${requirement.label} (${result.note})`
          : requirement.label,
      );
    }

    return { candidate, unmet, shortfall };
  });
}

export function selectPool(
  evaluated: EvaluatedCandidate[],
  requirementCount: number,
): { pool: EvaluatedCandidate[]; matchType: MatchType } {
  const strict = evaluated.filter((item) => item.unmet.length === 0);

  if (strict.length > 0) {
    return { pool: strict, matchType: "EXACT" };
  }

  const partial = evaluated.filter(
    (item) => item.unmet.length < requirementCount,
  );

  return {
    pool: partial.length > 0 ? partial : evaluated,
    matchType: "PARTIAL",
  };
}

export function buildLodgeText(
  dto: Pick<
    CreateLodgeDto,
    "name" | "description" | "roomType" | "area"
  >,
  amenityNames: string[],
): string {
  const roomType = dto.roomType.replace("_", " ").toLowerCase();

  return `${dto.name}. ${dto.description}. Room type: ${roomType}. Area: ${dto.area}. Amenities: ${amenityNames.join(", ")}.`;
}

export function ownerNotification(
  lodgeName: string,
  status: LodgeStatus,
): { type: NotificationType; message: string } | null {
  switch (status) {
    case LodgeStatus.APPROVED:
      return {
        type: NotificationType.LODGE_APPROVED,
        message: `Your lodge "${lodgeName}" has been approved`,
      };
    case LodgeStatus.REJECTED:
      return {
        type: NotificationType.LODGE_REJECTED,
        message: `Your lodge "${lodgeName}" was rejected`,
      };
    case LodgeStatus.SUSPENDED:
      return {
        type: NotificationType.LODGE_SUSPENDED,
        message: `Your lodge "${lodgeName}" has been suspended`,
      };
    default:
      return null;
  }
}



export const ALLOWED_STATUS_TRANSITIONS: Record<LodgeStatus, LodgeStatus[]> = {
  [LodgeStatus.PENDING]: [LodgeStatus.APPROVED, LodgeStatus.REJECTED],
  [LodgeStatus.APPROVED]: [LodgeStatus.SUSPENDED],
  [LodgeStatus.SUSPENDED]: [LodgeStatus.APPROVED],
  [LodgeStatus.REJECTED]: [],
};