export type GradeLevel = "excellent" | "good" | "pass" | "fail" | "none";

const LEVEL_THRESHOLDS: ReadonlyArray<readonly [GradeLevel, number]> = [["excellent", 0.9], ["good", 0.75], ["pass", 0.6]];

export function gradeLevel(points: number | null, maxPoints: number | null): GradeLevel {
  if (points === null || !maxPoints) return "none";
  const share = points / maxPoints;
  return LEVEL_THRESHOLDS.find(([, threshold]) => share >= threshold)?.[0] ?? "fail";
}
