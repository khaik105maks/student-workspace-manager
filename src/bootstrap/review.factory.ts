import { GithubPullRequestStatusService } from "@/modules/review/adapters/driven/github/pull-request-status.service";
import { GithubPullRequestService } from "@/modules/review/adapters/driven/github/pull-request.service";
import { JsonlReviewAuditRepo } from "@/modules/review/adapters/driven/repo/jsonl-review-audit.repo";
import { SystemClockService } from "@/modules/review/adapters/driven/system-clock.service";
import { PullRequestStageResolver } from "@/modules/review/adapters/driving/http/pull-request-stage.resolver";
import { PullRequestResolver } from "@/modules/review/adapters/driving/http/pull-request.resolver";
import { ReviewPullRequestResolver } from "@/modules/review/adapters/driving/http/review-pull-request.resolver";
import { ReadPullRequestStageCase } from "@/modules/review/application/use-cases/read-pull-request-stage.case";
import { ReadPullRequestCase } from "@/modules/review/application/use-cases/read-pull-request.case";
import { ReviewPullRequestCase } from "@/modules/review/application/use-cases/review-pull-request.case";

export interface ReviewConfig {
  readonly githubToken: string;
  readonly auditPath: string;
}

export class ReviewFactory {
  constructor(private readonly config: ReviewConfig) {}

  createPullRequestResolver(): PullRequestResolver {
    return new PullRequestResolver(new ReadPullRequestCase(this.createPullRequestService()));
  }

  createPullRequestStageResolver(): PullRequestStageResolver {
    return new PullRequestStageResolver(new ReadPullRequestStageCase(new GithubPullRequestStatusService(this.config.githubToken)));
  }

  createReviewPullRequestResolver(): ReviewPullRequestResolver {
    return new ReviewPullRequestResolver(new ReviewPullRequestCase({
      pullRequests: this.createPullRequestService(), audit: new JsonlReviewAuditRepo(this.config.auditPath), clock: new SystemClockService(),
    }));
  }

  private createPullRequestService(): GithubPullRequestService {
    return new GithubPullRequestService(this.config.githubToken);
  }
}
