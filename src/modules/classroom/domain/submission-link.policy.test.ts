import { expect, it } from "vitest";
import { isGithubLink } from "./submission-link.policy";

it("recognises GitHub repositories and gists but not lookalike or malformed links", () => {
  expect(isGithubLink("https://github.com/student/lab-1")).toBe(true);
  expect(isGithubLink("https://GIST.github.com/student/abc")).toBe(true);
  expect(isGithubLink("https://github.com.evil.example/student")).toBe(false);
  expect(isGithubLink("https://docs.google.com/document/d/1")).toBe(false);
  expect(isGithubLink("github.com/student/lab-1")).toBe(false);
});
