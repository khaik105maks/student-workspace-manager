import { expect, it } from "vitest";
import { totalGrade } from "./grade-total.policy";
import type { Assignment, Submission } from "./grade.value";

it("sums assigned grades of one student over the given assignments, ignoring drafts", () => {
  const assignments = [assignment("lab1", 10), assignment("lab2", 20), assignment("note", null)];
  const submissions = [submission({ userId: "1", assignmentId: "lab1", grade: 8 }), submission({ userId: "1", assignmentId: "lab2", grade: null, draftGrade: 15 }), submission({ userId: "1", assignmentId: "hidden", grade: 50 }), submission({ userId: "2", assignmentId: "lab1", grade: 10 })];
  expect(totalGrade(submissions, assignments, "1")).toEqual({ points: 8, maxPoints: 30 });
  expect(totalGrade(submissions, [], "1")).toEqual({ points: 0, maxPoints: 0 });
});

function assignment(id: string, maxPoints: number | null): Assignment {
  return { id, title: id, description: "", url: "", maxPoints, deadline: "" };
}

function submission(fields: Pick<Submission, "userId" | "assignmentId" | "grade"> & Partial<Submission>): Submission {
  return { state: "RETURNED", isLate: false, draftGrade: null, url: "", links: [], ...fields };
}
