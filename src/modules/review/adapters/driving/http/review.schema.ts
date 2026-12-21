import { z } from "zod";
import type { PullRequestStage } from "@/modules/review/application/use-cases/read-pull-request-stage.case";
import type { PullRequest } from "@/modules/review/domain/pull-request.value";
import { MAX_REVIEW_COMMENT_LENGTH } from "@/modules/review/domain/review.value";

export const pullRequestRequestSchema = z.object({ url: z.url() });

export const reviewRequestSchema = z.object({
  url: z.url(),
  verdict: z.enum(["approve", "request-changes"]),
  comment: z.string().max(MAX_REVIEW_COMMENT_LENGTH),
  isHumanConfirmed: z.literal(true),
});

export const pullRequestViewSchema: z.ZodType<PullRequest> = z.object({
  ref: z.object({ owner: z.string(), repo: z.string(), number: z.number() }),
  title: z.string(),
  url: z.string(),
  author: z.string(),
  state: z.enum(["open", "closed", "merged"]),
  isDraft: z.boolean(),
  checkState: z.enum(["success", "failure", "pending", "none"]),
  myReview: z.enum(["approved", "changes-requested", "commented", "none"]),
});

export const REVIEW_STAGES = ["awaiting", "approved", "changes-requested", "merged", "closed"] as const;

export const stageRequestSchema = z.object({ urls: z.array(z.string()).max(1000) });

export const stageListSchema: z.ZodType<ReadonlyArray<PullRequestStage>> = z.array(z.object({ url: z.string(), stage: z.enum(REVIEW_STAGES) }));
