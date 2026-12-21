import type { PullRequestStatusService } from "@/modules/review/application/ports/pull-request-status.service";
import type { PullRequestRef, PullRequestState, PullRequestStatus } from "@/modules/review/domain/pull-request.value";
import { latestReviewState } from "@/modules/review/domain/review-stage.policy";
import { pullRequestNodeSchema, statusResponseSchema, viewerSchema } from "./pull-request.schema";
import { GithubRequestError } from "./pull-request.service";

const BATCH_SIZE = 40;
const STATES: Readonly<Record<string, PullRequestState>> = { OPEN: "open", CLOSED: "closed", MERGED: "merged" };

export class GithubPullRequestStatusService implements PullRequestStatusService {
  constructor(private readonly token: string, private readonly fetcher: typeof fetch = fetch) {}

  async readStatuses(refs: ReadonlyArray<PullRequestRef>): Promise<ReadonlyArray<PullRequestStatus | null>> {
    const batches = Array.from({ length: Math.ceil(refs.length / BATCH_SIZE) }, (_, index) => refs.slice(index * BATCH_SIZE, (index + 1) * BATCH_SIZE));
    return (await Promise.all(batches.map((batch) => this.readBatch(batch)))).flat();
  }

  private async readBatch(refs: ReadonlyArray<PullRequestRef>): Promise<ReadonlyArray<PullRequestStatus | null>> {
    const response = await this.fetcher("https://api.github.com/graphql", { method: "POST", cache: "no-store",
      headers: { Authorization: `Bearer ${this.token}`, "Content-Type": "application/json" },
      body: JSON.stringify({ query: statusQuery(refs.length), variables: statusVariables(refs) }) });
    if (!response.ok) throw new GithubRequestError(response.status);
    const nodes = statusResponseSchema.parse(await response.json()).data ?? {};
    const login = viewerSchema.safeParse(nodes["viewer"]).data?.login ?? "";
    return refs.map((_, index) => toStatus(nodes[`p${index}`], login));
  }
}

function statusQuery(count: number): string {
  const parameters = Array.from({ length: count }, (_, index) => `$o${index}: String!, $r${index}: String!, $n${index}: Int!`).join(", ");
  const fields = Array.from({ length: count }, (_, index) => `p${index}: repository(owner: $o${index}, name: $r${index}) { pullRequest(number: $n${index}) { state reviews(last: 50) { nodes { author { login } state } } } }`).join(" ");
  return `query(${parameters}) { viewer { login } ${fields} }`;
}

function statusVariables(refs: ReadonlyArray<PullRequestRef>): Readonly<Record<string, string | number>> {
  return Object.fromEntries(refs.flatMap((ref, index) => [[`o${index}`, ref.owner], [`r${index}`, ref.repo], [`n${index}`, ref.number]]));
}

function toStatus(node: unknown, login: string): PullRequestStatus | null {
  const pullRequest = pullRequestNodeSchema.safeParse(node).data?.pullRequest;
  if (!pullRequest) return null;
  const reviews = pullRequest.reviews.nodes.flatMap((review) => review ? [{ author: review.author?.login ?? null, state: review.state }] : []);
  return { state: STATES[pullRequest.state] ?? "open", myReview: latestReviewState(reviews, login) };
}
