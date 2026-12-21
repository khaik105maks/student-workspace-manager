import type { PullRequestStatusService } from "../ports/pull-request-status.service";
import { pullRequestRef } from "@/modules/review/domain/pull-request-ref.factory";
import type { PullRequestRef } from "@/modules/review/domain/pull-request.value";
import { reviewStage, type ReviewStage } from "@/modules/review/domain/review-stage.policy";

export interface PullRequestStage {
  readonly url: string;
  readonly stage: ReviewStage;
}

interface StageTarget {
  readonly url: string;
  readonly ref: PullRequestRef;
}

export class ReadPullRequestStageCase {
  constructor(private readonly statuses: PullRequestStatusService) {}

  async execute(urls: ReadonlyArray<string>): Promise<ReadonlyArray<PullRequestStage>> {
    const targets = [...new Set(urls)].flatMap(toTarget);
    const statuses = await this.statuses.readStatuses(targets.map((target) => target.ref));
    return targets.flatMap((target, index) => {
      const status = statuses[index];
      return status ? [{ url: target.url, stage: reviewStage(status) }] : [];
    });
  }
}

function toTarget(url: string): ReadonlyArray<StageTarget> {
  const ref = pullRequestRef(url);
  return ref ? [{ url, ref }] : [];
}
