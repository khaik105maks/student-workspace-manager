import { describe, expect, it, vi } from "vitest";
import type { PullRequestService } from "../ports/pull-request.service";
import type { ReviewAuditEntry } from "../ports/review-audit.repo";
import type { PullRequest } from "@/modules/review/domain/pull-request.value";
import { ReviewPullRequestCase, type ReviewPullRequestCommand } from "./review-pull-request.case";

const PR_URL = "https://github.com/student/lab-1/pull/7";
const pullRequest: PullRequest = { ref: { owner: "student", repo: "lab-1", number: 7 }, title: "Lab 1", url: PR_URL, author: "student", state: "open", isDraft: false, checkState: "success", myReview: "none" };
const command: ReviewPullRequestCommand = { actorEmail: "teacher@khai.edu", url: PR_URL, review: { verdict: "approve", comment: "Добре" }, isHumanConfirmed: true };

function setup(review: PullRequestService["review"] = vi.fn().mockResolvedValue(undefined), state: PullRequest["state"] = "open") {
  const entries: Array<ReviewAuditEntry> = [];
  const pullRequests: PullRequestService = { read: vi.fn().mockResolvedValue({ ...pullRequest, state }), review };
  const reviewCase = new ReviewPullRequestCase({ pullRequests, audit: { append: async (entry) => { entries.push(entry); } }, clock: { now: () => "2026-12-20T10:00:00.000Z" } });
  return { entries, pullRequests, reviewCase };
}

describe("ReviewPullRequestCase", () => {
  it("submits a confirmed review and records it", async () => {
    const { entries, pullRequests, reviewCase } = setup();
    await reviewCase.execute(command);
    expect(pullRequests.review).toHaveBeenCalledWith(pullRequest.ref, command.review);
    expect(entries).toEqual([expect.objectContaining({ action: "pull-request-review", actorEmail: "teacher@khai.edu", verdict: "approve", outcome: "submitted" })]);
  });
  it("records a failed submission and rethrows", async () => {
    const { entries, reviewCase } = setup(vi.fn().mockRejectedValue(new Error("422")));
    await expect(reviewCase.execute(command)).rejects.toThrow("422");
    expect(entries).toEqual([expect.objectContaining({ outcome: "failed" })]);
  });
  it("writes nothing without confirmation or for a merged pull request", async () => {
    const unconfirmed = setup();
    await expect(unconfirmed.reviewCase.execute({ ...command, isHumanConfirmed: false })).rejects.toThrow();
    const merged = setup(undefined, "merged");
    await expect(merged.reviewCase.execute(command)).rejects.toThrow();
    expect([...unconfirmed.entries, ...merged.entries]).toEqual([]);
    expect(merged.pullRequests.review).not.toHaveBeenCalled();
  });
});
