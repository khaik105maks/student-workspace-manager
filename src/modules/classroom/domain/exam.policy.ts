import type { Assignment } from "./grade.value";

const EXAM_PATTERN = /іспит|екзамен|exam/iu;

export function isExam(assignment: Assignment): boolean {
  return EXAM_PATTERN.test(assignment.title);
}
