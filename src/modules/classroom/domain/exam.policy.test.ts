import { expect, it } from "vitest";
import { isExam } from "./exam.policy";
import type { Assignment } from "./grade.value";

it("recognises exams by title in Ukrainian or English regardless of case", () => {
  expect(["Іспит", "Підсумковий ЕКЗАМЕН", "Final exam"].map((title) => isExam(assignment(title)))).toEqual([true, true, true]);
  expect(["Лабораторна 1", "Модульна контрольна", "Залік"].map((title) => isExam(assignment(title)))).toEqual([false, false, false]);
});

function assignment(title: string): Assignment {
  return { id: title, title, description: "", url: "", maxPoints: null, deadline: "" };
}
