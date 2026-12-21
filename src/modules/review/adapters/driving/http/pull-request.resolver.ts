import type { ReadPullRequestCase } from "@/modules/review/application/use-cases/read-pull-request.case";
import type { PullRequest } from "@/modules/review/domain/pull-request.value";
import { pullRequestRequestSchema } from "./review.schema";

export class PullRequestResolver {
  constructor(private readonly readPullRequest: ReadPullRequestCase) {}

  resolve(payload: unknown): Promise<PullRequest> {
    return this.readPullRequest.execute(pullRequestRequestSchema.parse(payload).url);
  }
}
