import { expect, it } from "vitest";
import { latestReviewState, reviewStage } from "./review-stage.policy";

it("takes the teacher's latest meaningful review and ignores others", () => {
  const reviews = [{ author: "teacher", state: "CHANGES_REQUESTED" }, { author: "student", state: "APPROVED" }, { author: "teacher", state: "APPROVED" }, { author: "teacher", state: "DISMISSED" }, { author: null, state: "APPROVED" }];
  expect(latestReviewState(reviews, "teacher")).toBe("approved");
  expect(latestReviewState(reviews, "nobody")).toBe("none");
});

it("puts merged and closed first, then the teacher's verdict, otherwise awaiting", () => {
  expect(reviewStage({ state: "merged", myReview: "none" })).toBe("merged");
  expect(reviewStage({ state: "closed", myReview: "approved" })).toBe("closed");
  expect(reviewStage({ state: "open", myReview: "approved" })).toBe("approved");
  expect(reviewStage({ state: "open", myReview: "changes-requested" })).toBe("changes-requested");
  expect([reviewStage({ state: "open", myReview: "commented" }), reviewStage({ state: "open", myReview: "none" })]).toEqual(["awaiting", "awaiting"]);
});
