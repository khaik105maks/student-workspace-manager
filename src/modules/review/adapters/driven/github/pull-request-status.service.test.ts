import { describe, expect, it, vi } from "vitest";
import { GithubPullRequestStatusService } from "./pull-request-status.service";

const node = (state: string, reviews: ReadonlyArray<unknown> = []) => ({ pullRequest: { state, reviews: { nodes: reviews } } });

describe("GithubPullRequestStatusService", () => {
  it("reads many pull requests in one query with variables and maps inaccessible ones to null", async () => {
    const fetcher = vi.fn<typeof fetch>().mockResolvedValue(Response.json({ "data": { viewer: { login: "teacher" },
      p0: node("OPEN", [{ author: { login: "teacher" }, state: "APPROVED" }]), p1: null, p2: node("MERGED") }, errors: [{ type: "NOT_FOUND" }] }));
    const statuses = await new GithubPullRequestStatusService("token", fetcher).readStatuses([{ owner: "a", repo: "lab", number: 1 }, { owner: "b", repo: "lab", number: 2 }, { owner: "c", repo: "lab", number: 3 }]);
    expect(statuses).toEqual([{ state: "open", myReview: "approved" }, null, { state: "merged", myReview: "none" }]);
    const body = JSON.parse(String(fetcher.mock.calls[0]?.[1]?.body));
    expect(body.variables).toMatchObject({ o0: "a", r0: "lab", n0: 1, o2: "c" });
    expect(body.query).not.toContain("\"a\"");
  });
  it("splits large requests into batches and surfaces HTTP errors", async () => {
    const fetcher = vi.fn<typeof fetch>().mockImplementation(async () => Response.json({ "data": { viewer: { login: "t" } } }));
    const refs = Array.from({ length: 85 }, (_, index) => ({ owner: "a", repo: "lab", number: index + 1 }));
    expect(await new GithubPullRequestStatusService("token", fetcher).readStatuses(refs)).toHaveLength(85);
    expect(fetcher).toHaveBeenCalledTimes(3);
    const failing = vi.fn<typeof fetch>().mockResolvedValue(new Response(null, { status: 401 }));
    await expect(new GithubPullRequestStatusService("token", failing).readStatuses(refs.slice(0, 1))).rejects.toMatchObject({ statusCode: 401 });
  });
});
