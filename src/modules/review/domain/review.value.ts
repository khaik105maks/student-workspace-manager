export type ReviewVerdict = "approve" | "request-changes";

export interface Review {
  readonly verdict: ReviewVerdict;
  readonly comment: string;
}

export const MAX_REVIEW_COMMENT_LENGTH = 5000;
