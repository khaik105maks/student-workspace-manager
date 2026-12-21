import type { ClockService } from "../ports/clock.service";
import type { PullRequestService } from "../ports/pull-request.service";
import type { ReviewAuditRepo } from "../ports/review-audit.repo";
import { requirePullRequestRef } from "@/modules/review/domain/pull-request-ref.factory";
import type { PullRequest, PullRequestRef } from "@/modules/review/domain/pull-request.value";
import { requireHumanConfirmation, requireValidReview } from "@/modules/review/domain/review.policy";
import type { Review } from "@/modules/review/domain/review.value";

export interface ReviewPullRequestCommand {
  readonly actorEmail: string;
  readonly url: string;
  readonly review: Review;
  readonly isHumanConfirmed: boolean;
}

export interface ReviewPullRequestDependencies {
  readonly pullRequests: PullRequestService;
  readonly audit: ReviewAuditRepo;
  readonly clock: ClockService;
}

export class ReviewPullRequestCase {
  constructor(private readonly dependencies: ReviewPullRequestDependencies) {}

  async execute(command: ReviewPullRequestCommand): Promise<PullRequest> {
    requireHumanConfirmation(command.isHumanConfirmed);
    const ref = requirePullRequestRef(command.url);
    requireValidReview(await this.dependencies.pullRequests.read(ref), command.review);
    await this.submit(ref, command);
    return this.dependencies.pullRequests.read(ref);
  }

  private async submit(ref: PullRequestRef, command: ReviewPullRequestCommand): Promise<void> {
    const failure = await this.dependencies.pullRequests.review(ref, command.review).then(() => null, (error: unknown) => toError(error));
    await this.dependencies.audit.append({
      action: "pull-request-review", actorEmail: command.actorEmail, pullRequestUrl: command.url, verdict: command.review.verdict,
      comment: command.review.comment, outcome: failure ? "failed" : "submitted", occurredAt: this.dependencies.clock.now(),
    });
    if (failure) throw failure;
  }
}

function toError(error: unknown): Error {
  return error instanceof Error ? error : new Error("Pull request review failed");
}
