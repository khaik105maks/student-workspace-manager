import type { PullRequestStatus, ReviewRecord, ReviewState } from "./pull-request.value";

export type ReviewStage = "awaiting" | "approved" | "changes-requested" | "merged" | "closed";

const REVIEW_STATES: Readonly<Record<string, ReviewState>> = { APPROVED: "approved", CHANGES_REQUESTED: "changes-requested", COMMENTED: "commented" };
const OPEN_STAGES: Readonly<Partial<Record<ReviewState, ReviewStage>>> = { "approved": "approved", "changes-requested": "changes-requested" };

export function latestReviewState(reviews: ReadonlyArray<ReviewRecord>, login: string): ReviewState {
  const mine = reviews.filter((review) => review.author === login && review.state in REVIEW_STATES);
  return REVIEW_STATES[mine.at(-1)?.state ?? ""] ?? "none";
}

export function reviewStage(status: PullRequestStatus): ReviewStage {
  if (status.state === "merged") return "merged";
  if (status.state === "closed") return "closed";
  return OPEN_STAGES[status.myReview] ?? "awaiting";
}
