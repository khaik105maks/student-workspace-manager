import type { GradeBook, Submission } from "./grade.value";

export interface SubmissionCount {
  readonly turnedIn: number;
  readonly late: number;
  readonly total: number;
}

const TURNED_IN_STATES: ReadonlySet<string> = new Set(["TURNED_IN", "RETURNED"]);

export function countSubmissions(book: GradeBook, assignmentId: string): SubmissionCount {
  const studentIds = new Set(book.students.map((student) => student.id));
  const turnedIn = book.submissions.filter((submission) => submission.assignmentId === assignmentId && studentIds.has(submission.userId) && isTurnedIn(submission));
  return { turnedIn: turnedIn.length, late: turnedIn.filter((submission) => submission.isLate).length, total: studentIds.size };
}

function isTurnedIn(submission: Submission): boolean {
  return TURNED_IN_STATES.has(submission.state);
}
