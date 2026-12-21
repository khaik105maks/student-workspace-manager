import { expect, it } from "vitest";
import type { PullRequest } from "./pull-request.value";
import { requireHumanConfirmation, requireValidReview } from "./review.policy";

const openPullRequest: PullRequest = { ref: { owner: "s", repo: "r", number: 1 }, title: "Lab", url: "https://github.com/s/r/pull/1", author: "s", state: "open", isDraft: false, checkState: "none", myReview: "none" };

it("accepts an approval without a comment and changes with a comment", () => {
  expect(() => requireValidReview(openPullRequest, { verdict: "approve", comment: "" })).not.toThrow();
  expect(() => requireValidReview(openPullRequest, { verdict: "request-changes", comment: "Додайте тести" })).not.toThrow();
});

it("rejects closed pull requests, empty change requests and oversized comments", () => {
  expect(() => requireValidReview({ ...openPullRequest, state: "merged" }, { verdict: "approve", comment: "" })).toThrow(expect.objectContaining({ reason: "not-open" }));
  expect(() => requireValidReview(openPullRequest, { verdict: "request-changes", comment: "  " })).toThrow(expect.objectContaining({ reason: "comment-required" }));
  expect(() => requireValidReview(openPullRequest, { verdict: "approve", comment: "x".repeat(5001) })).toThrow(expect.objectContaining({ reason: "comment-too-long" }));
});

it("requires an explicit human confirmation", () => {
  expect(() => requireHumanConfirmation(false)).toThrow();
});
