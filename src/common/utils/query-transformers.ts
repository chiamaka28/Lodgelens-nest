export const blankToUndefined = ({ value }: { value: unknown }) =>
  typeof value === "string" && value.trim() !== "" ? value.trim() : undefined;

export const clampedInt =
  (fallback: number, min: number, max: number) =>
  ({ value }: { value: unknown }) =>
    Math.min(max, Math.max(min, Math.trunc(Number(value)) || fallback));

export const escapeLike = (value: string) => value.replace(/[\\%_]/g, "\\$&");