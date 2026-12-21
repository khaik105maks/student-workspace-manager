import type { Assignment, Submission } from "./grade.value";

export interface GradeTotal {
  readonly points: number;
  readonly maxPoints: number;
}

export function totalGrade(submissions: ReadonlyArray<Submission>, assignments: ReadonlyArray<Assignment>, studentId: string): GradeTotal {
  const assignmentIds = new Set(assignments.map((assignment) => assignment.id));
  const points = submissions
    .filter((submission) => submission.userId === studentId && assignmentIds.has(submission.assignmentId))
    .reduce((sum, submission) => sum + (submission.grade ?? 0), 0);
  return { points, maxPoints: assignments.reduce((sum, assignment) => sum + (assignment.maxPoints ?? 0), 0) };
}
