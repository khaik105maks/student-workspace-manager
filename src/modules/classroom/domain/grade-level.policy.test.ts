import { expect, it } from "vitest";
import { gradeLevel } from "./grade-level.policy";

it("maps a grade share to the university level bands", () => {
  expect([9, 7.5, 6, 5.9, 0].map((points) => gradeLevel(points, 10))).toEqual(["excellent", "good", "pass", "fail", "fail"]);
});

it("has no level without a grade or a maximum", () => {
  expect([gradeLevel(null, 10), gradeLevel(5, null), gradeLevel(0, 0)]).toEqual(["none", "none", "none"]);
});
