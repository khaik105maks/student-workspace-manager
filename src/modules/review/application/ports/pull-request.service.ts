import type { PullRequest, PullRequestRef } from "@/modules/review/domain/pull-request.value";
import type { Review } from "@/modules/review/domain/review.value";

export interface PullRequestService {
  readonly read: (ref: PullRequestRef) => Promise<PullRequest>;
  readonly review: (ref: PullRequestRef, review: Review) => Promise<void>;
}
