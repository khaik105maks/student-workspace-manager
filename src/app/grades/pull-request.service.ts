import { z } from "zod";
import { pullRequestViewSchema, stageListSchema } from "@/modules/review/adapters/driving/http/review.schema";
import type { PullRequestStage } from "@/modules/review/application/use-cases/read-pull-request-stage.case";
import type { PullRequest } from "@/modules/review/domain/pull-request.value";
import type { ReviewVerdict } from "@/modules/review/domain/review.value";

export async function readPullRequest(url: string, signal: AbortSignal): Promise<PullRequest> {
  return parsePullRequest(await fetch(`/api/github/pull-request?url=${encodeURIComponent(url)}`, { signal, cache: "no-store" }));
}

export async function reviewPullRequest(url: string, verdict: ReviewVerdict, comment: string): Promise<PullRequest> {
  return parsePullRequest(await fetch("/api/github/review", {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ url, verdict, comment, isHumanConfirmed: true }),
  }));
}

export async function readPullRequestStages(urls: ReadonlyArray<string>, signal: AbortSignal): Promise<ReadonlyArray<PullRequestStage>> {
  const response = await fetch("/api/github/pull-request-stage", { method: "POST", signal, headers: { "Content-Type": "application/json" }, body: JSON.stringify({ urls }) });
  if (!response.ok) return [];
  return z.object({ stages: stageListSchema }).parse(await response.json()).stages;
}

async function parsePullRequest(response: Response): Promise<PullRequest> {
  const payload: unknown = await response.json();
  if (!response.ok) throw new Error(z.object({ message: z.string() }).parse(payload).message);
  return pullRequestViewSchema.parse(payload);
}
