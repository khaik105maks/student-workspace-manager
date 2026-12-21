import type { PullRequestService } from "../ports/pull-request.service";
import { requirePullRequestRef } from "@/modules/review/domain/pull-request-ref.factory";
import type { PullRequest } from "@/modules/review/domain/pull-request.value";

export class ReadPullRequestCase {
  constructor(private readonly pullRequests: PullRequestService) {}

  execute(url: string): Promise<PullRequest> {
    return this.pullRequests.read(requirePullRequestRef(url));
  }
}
