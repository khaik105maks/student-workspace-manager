import type { ReviewVerdict } from "@/modules/review/domain/review.value";

export interface ReviewAuditEntry {
  readonly action: "pull-request-review";
  readonly actorEmail: string;
  readonly pullRequestUrl: string;
  readonly verdict: ReviewVerdict;
  readonly comment: string;
  readonly outcome: "submitted" | "failed";
  readonly occurredAt: string;
}

export interface ReviewAuditRepo {
  readonly append: (entry: ReviewAuditEntry) => Promise<void>;
}
