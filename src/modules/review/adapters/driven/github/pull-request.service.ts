import type { z } from "zod";
import type { PullRequestService } from "@/modules/review/application/ports/pull-request.service";
import type { CheckState, PullRequest, PullRequestRef } from "@/modules/review/domain/pull-request.value";
import { latestReviewState } from "@/modules/review/domain/review-stage.policy";
import type { Review, ReviewVerdict } from "@/modules/review/domain/review.value";
import { checkRunListSchema, pullSchema, reviewListSchema, viewerSchema } from "./pull-request.schema";

const REVIEW_EVENTS: Readonly<Record<ReviewVerdict, string>> = { "approve": "APPROVE", "request-changes": "REQUEST_CHANGES" };
const FAILED_CONCLUSIONS: ReadonlySet<string> = new Set(["failure", "timed_out", "cancelled", "action_required", "startup_failure"]);

export class GithubPullRequestService implements PullRequestService {
  constructor(private readonly token: string, private readonly fetcher: typeof fetch = fetch) {}

  async read(ref: PullRequestRef): Promise<PullRequest> {
    const [pull, viewer, reviews] = await Promise.all([this.get(pullPath(ref), pullSchema), this.get("/user", viewerSchema), this.get(`${pullPath(ref)}/reviews?per_page=100`, reviewListSchema)]);
    const checkState = await this.checkState(ref, pull.head.sha);
    return { ref, title: pull.title, url: pull.html_url, author: pull.user.login, state: pull.merged ? "merged" : pull.state, isDraft: pull.draft, checkState, myReview: latestReviewState(reviews.map((review) => ({ author: review.user?.login ?? null, state: review.state })), viewer.login) };
  }

  async review(ref: PullRequestRef, review: Review): Promise<void> {
    await this.request(`${pullPath(ref)}/reviews`, { method: "POST", body: JSON.stringify({ event: REVIEW_EVENTS[review.verdict], body: review.comment }) });
  }

  private async checkState(ref: PullRequestRef, sha: string): Promise<CheckState> {
    const checks = await this.get(`/repos/${ref.owner}/${ref.repo}/commits/${sha}/check-runs?per_page=100`, checkRunListSchema).catch(() => null);
    return checks ? summarizeChecks(checks.check_runs) : "none";
  }

  private async get<T>(path: string, schema: z.ZodType<T>): Promise<T> {
    return schema.parse(await (await this.request(path, { method: "GET" })).json());
  }

  private async request(path: string, init: RequestInit): Promise<Response> {
    const response = await this.fetcher(`https://api.github.com${path}`, { ...init, cache: "no-store", headers: {
      Accept: "application/vnd.github+json", Authorization: `Bearer ${this.token}`, "X-GitHub-Api-Version": "2022-11-28",
    } });
    if (!response.ok) throw new GithubRequestError(response.status);
    return response;
  }
}

export class GithubRequestError extends Error {
  constructor(readonly statusCode: number) { super("GitHub request failed"); }
}

function pullPath(ref: PullRequestRef): string {
  return `/repos/${ref.owner}/${ref.repo}/pulls/${ref.number}`;
}

function summarizeChecks(runs: z.infer<typeof checkRunListSchema>["check_runs"]): CheckState {
  if (runs.length === 0) return "none";
  if (runs.some((run) => run.conclusion !== null && FAILED_CONCLUSIONS.has(run.conclusion))) return "failure";
  return runs.every((run) => run.status === "completed") ? "success" : "pending";
}
