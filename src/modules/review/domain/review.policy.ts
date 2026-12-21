import type { PullRequest } from "./pull-request.value";
import { MAX_REVIEW_COMMENT_LENGTH, type Review } from "./review.value";

export type ReviewRejection = "not-open" | "comment-required" | "comment-too-long";

export class ReviewRejectedError extends Error {
  constructor(readonly reason: ReviewRejection) { super(`Review rejected: ${reason}`); }
}

export function requireHumanConfirmation(isHumanConfirmed: boolean): void {
  if (!isHumanConfirmed) throw new Error("Human confirmation is required");
}

export function requireValidReview(pullRequest: PullRequest, review: Review): void {
  const reason = rejectionReason(pullRequest, review);
  if (reason) throw new ReviewRejectedError(reason);
}

function rejectionReason(pullRequest: PullRequest, review: Review): ReviewRejection | null {
  if (pullRequest.state !== "open") return "not-open";
  if (review.comment.length > MAX_REVIEW_COMMENT_LENGTH) return "comment-too-long";
  return review.verdict === "request-changes" && review.comment.trim() === "" ? "comment-required" : null;
}
