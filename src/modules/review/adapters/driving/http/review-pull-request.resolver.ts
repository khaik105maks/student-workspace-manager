import type { ReviewPullRequestCase } from "@/modules/review/application/use-cases/review-pull-request.case";
import type { PullRequest } from "@/modules/review/domain/pull-request.value";
import { reviewRequestSchema } from "./review.schema";

export class ReviewPullRequestResolver {
  constructor(private readonly reviewPullRequest: ReviewPullRequestCase) {}

  resolve(payload: unknown, actorEmail: string): Promise<PullRequest> {
    const request = reviewRequestSchema.parse(payload);
    return this.reviewPullRequest.execute({ actorEmail, url: request.url, review: { verdict: request.verdict, comment: request.comment }, isHumanConfirmed: request.isHumanConfirmed });
  }
}
