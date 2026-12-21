import { describe, expect, it, vi } from "vitest";
import { GithubPullRequestService } from "./pull-request.service";

const REF = { owner: "student", repo: "lab-1", number: 7 };
const PULL = { title: "Lab 1", html_url: "https://github.com/student/lab-1/pull/7", state: "open", draft: false, merged: false, user: { login: "student" }, head: { sha: "a".repeat(40) } };

function githubFetcher(responses: Readonly<Record<string, unknown>>) {
  return vi.fn<typeof fetch>(async (input) => {
    const path = new URL(String(input)).pathname;
    return path in responses ? Response.json(responses[path]) : new Response(null, { status: 404 });
  });
}

describe("GithubPullRequestService", () => {
  it("reads the pull request with the teacher's latest review and CI state", async () => {
    const fetcher = githubFetcher({ "/repos/student/lab-1/pulls/7": PULL, "/user": { login: "teacher" },
      "/repos/student/lab-1/pulls/7/reviews": [{ user: { login: "teacher" }, state: "CHANGES_REQUESTED" }, { user: { login: "other" }, state: "APPROVED" }, { user: { login: "teacher" }, state: "APPROVED" }],
      [`/repos/student/lab-1/commits/${"a".repeat(40)}/check-runs`]: { check_runs: [{ status: "completed", conclusion: "success" }, { status: "in_progress", conclusion: null }] } });
    const pullRequest = await new GithubPullRequestService("token", fetcher).read(REF);
    expect(pullRequest).toMatchObject({ title: "Lab 1", author: "student", state: "open", myReview: "approved", checkState: "pending" });
  });
  it("treats merged pull requests as merged and missing checks as none", async () => {
    const fetcher = githubFetcher({ "/repos/student/lab-1/pulls/7": { ...PULL, state: "closed", merged: true }, "/user": { login: "teacher" }, "/repos/student/lab-1/pulls/7/reviews": [] });
    expect(await new GithubPullRequestService("token", fetcher).read(REF)).toMatchObject({ state: "merged", checkState: "none", myReview: "none" });
  });
  it("submits the review event with the comment and surfaces GitHub errors", async () => {
    const fetcher = vi.fn<typeof fetch>().mockResolvedValueOnce(Response.json({})).mockResolvedValueOnce(new Response(null, { status: 422 }));
    const service = new GithubPullRequestService("token", fetcher);
    await service.review(REF, { verdict: "request-changes", comment: "Додайте тести" });
    expect(JSON.parse(String(fetcher.mock.calls[0]?.[1]?.body))).toEqual({ event: "REQUEST_CHANGES", body: "Додайте тести" });
    await expect(service.review(REF, { verdict: "approve", comment: "" })).rejects.toMatchObject({ statusCode: 422 });
  });
});
