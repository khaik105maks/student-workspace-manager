import type { PullRequestRef, PullRequestStatus } from "@/modules/review/domain/pull-request.value";

export interface PullRequestStatusService {
  readonly readStatuses: (refs: ReadonlyArray<PullRequestRef>) => Promise<ReadonlyArray<PullRequestStatus | null>>;
}
