import { expect, it } from "vitest";
import { pullRequestRef, requirePullRequestRef } from "./pull-request-ref.factory";

it("reads owner, repository and number from GitHub pull request links", () => {
  expect(pullRequestRef("https://github.com/student/lab-1/pull/12")).toEqual({ owner: "student", repo: "lab-1", number: 12 });
  expect(pullRequestRef("https://github.com/student/lab.web/pull/3/files")).toEqual({ owner: "student", repo: "lab.web", number: 3 });
});

it("rejects repositories, other hosts, plain http and malformed links", () => {
  const links = ["https://github.com/student/lab-1", "https://github.com.evil.example/a/b/pull/1", "http://github.com/a/b/pull/1", "https://github.com/a/b/pull/0", "not a link"];
  expect(links.map(pullRequestRef)).toEqual([null, null, null, null, null]);
  expect(() => requirePullRequestRef("https://github.com/student/lab-1")).toThrow();
});
