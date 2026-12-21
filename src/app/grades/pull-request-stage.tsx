import { createContext, useCallback, useEffect, useState } from "react";
import type { GradeBook } from "@/modules/classroom/domain/grade.value";
import { pullRequestRef } from "@/modules/review/domain/pull-request-ref.factory";
import type { ReviewStage } from "@/modules/review/domain/review-stage.policy";
import { readPullRequestStages } from "./pull-request.service";

export type StageMap = ReadonlyMap<string, ReviewStage>;
export const StageUpdateContext = createContext<(url: string, stage: ReviewStage) => void>(() => undefined);

export function usePullRequestStages(book: GradeBook) {
  const [stages, setStages] = useState<StageMap>(new Map());
  useEffect(() => {
    const controller = new AbortController();
    const urls = [...new Set(book.submissions.flatMap((submission) => submission.links.map((link) => link.url)))].filter((url) => pullRequestRef(url) !== null);
    if (urls.length > 0) readPullRequestStages(urls, controller.signal).then((loaded) => setStages(new Map(loaded.map((entry) => [entry.url, entry.stage])))).catch(() => undefined);
    return () => controller.abort();
  }, [book]);
  const updateStage = useCallback((url: string, stage: ReviewStage) => setStages((previous) => new Map(previous).set(url, stage)), []);
  return { stages, updateStage };
}
