import { expect, it } from "vitest";
import { countSubmissions } from "./submission-count.policy";
import type { GradeBook, Submission } from "./grade.value";

it("counts turned-in and returned work of enrolled students for one assignment", () => {
  const book: GradeBook = {
    assignments: [],
    students: [{ id: "1", email: "a@x.ua", name: "A" }, { id: "2", email: "b@x.ua", name: "B" }, { id: "3", email: "c@x.ua", name: "C" }],
    submissions: [submission({ userId: "1", state: "TURNED_IN", isLate: true }), submission({ userId: "2", state: "RETURNED" }), submission({ userId: "3", state: "CREATED" }), submission({ userId: "4", state: "TURNED_IN" }), submission({ userId: "3", state: "TURNED_IN", assignmentId: "other" })],
  };
  expect(countSubmissions(book, "lab")).toEqual({ turnedIn: 2, late: 1, total: 3 });
});

function submission(fields: Pick<Submission, "userId" | "state"> & Partial<Submission>): Submission {
  return { assignmentId: "lab", isLate: false, grade: null, draftGrade: null, url: "", links: [], ...fields };
}
