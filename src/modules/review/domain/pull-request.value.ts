export interface PullRequestRef {
  readonly owner: string;
  readonly repo: string;
  readonly number: number;
}

export type PullRequestState = "open" | "closed" | "merged";
export type CheckState = "success" | "failure" | "pending" | "none";
export type ReviewState = "approved" | "changes-requested" | "commented" | "none";

export interface PullRequest {
  readonly ref: PullRequestRef;
  readonly title: string;
  readonly url: string;
  readonly author: string;
  readonly state: PullRequestState;
  readonly isDraft: boolean;
  readonly checkState: CheckState;
  readonly myReview: ReviewState;
}

export interface PullRequestStatus {
  readonly state: PullRequestState;
  readonly myReview: ReviewState;
}

export interface ReviewRecord {
  readonly author: string | null;
  readonly state: string;
}
