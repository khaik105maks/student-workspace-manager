import type { PullRequestStage, ReadPullRequestStageCase } from "@/modules/review/application/use-cases/read-pull-request-stage.case";
import { stageRequestSchema } from "./review.schema";

export class PullRequestStageResolver {
  constructor(private readonly readStage: ReadPullRequestStageCase) {}

  resolve(payload: unknown): Promise<ReadonlyArray<PullRequestStage>> {
    return this.readStage.execute(stageRequestSchema.parse(payload).urls);
  }
}
