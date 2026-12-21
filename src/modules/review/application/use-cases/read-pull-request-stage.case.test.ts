import { expect, it, vi } from "vitest";
import type { PullRequestStatusService } from "../ports/pull-request-status.service";
import { ReadPullRequestStageCase } from "./read-pull-request-stage.case";

it("reads each pull request once, skips other links and drops inaccessible ones", async () => {
  const readStatuses = vi.fn<PullRequestStatusService["readStatuses"]>().mockResolvedValue([{ state: "open", myReview: "approved" }, null, { state: "merged", myReview: "none" }]);
  const urls = ["https://github.com/a/lab/pull/1", "https://github.com/a/lab", "https://github.com/a/lab/pull/1", "https://github.com/b/lab/pull/2", "https://github.com/c/lab/pull/3"];
  const stages = await new ReadPullRequestStageCase({ readStatuses }).execute(urls);
  expect(readStatuses.mock.calls[0]?.[0]).toHaveLength(3);
  expect(stages).toEqual([{ url: "https://github.com/a/lab/pull/1", stage: "approved" }, { url: "https://github.com/c/lab/pull/3", stage: "merged" }]);
});
