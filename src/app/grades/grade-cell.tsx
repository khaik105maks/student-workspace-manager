import { gradeLevel } from "@/modules/classroom/domain/grade-level.policy";
import type { Submission } from "@/modules/classroom/domain/grade.value";
import { pullRequestRef } from "@/modules/review/domain/pull-request-ref.factory";
import type { ReviewStage } from "@/modules/review/domain/review-stage.policy";
import type { StageMap } from "./pull-request-stage";
const GITHUB_MARK = "M8 0c4.42 0 8 3.58 8 8a8.013 8.013 0 0 1-5.45 7.59c-.4.08-.55-.17-.55-.38 0-.27.01-1.13.01-2.2 0-.75-.25-1.23-.54-1.48 1.78-.2 3.65-.88 3.65-3.95 0-.88-.31-1.59-.82-2.15.08-.2.36-1.02-.08-2.12 0 0-.67-.22-2.2.82-.64-.18-1.32-.27-2-.27-.68 0-1.36.09-2 .27-1.53-1.03-2.2-.82-2.2-.82-.44 1.1-.16 1.92-.08 2.12-.51.56-.82 1.28-.82 2.15 0 3.06 1.86 3.75 3.64 3.95-.23.2-.44.55-.51 1.07-.46.21-1.61.55-2.33-.66-.15-.24-.6-.83-1.23-.82-.67.01-.27.38.01.53.34.19.73.9.82 1.13.16.45.68 1.31 2.69.94 0 .67.01 1.3.01 1.49 0 .21-.15.45-.55.38A7.995 7.995 0 0 1 0 8c0-4.42 3.58-8 8-8Z";
export const STAGE_LABELS: Readonly<Record<ReviewStage, string>> = { "awaiting": "PR чекає вашого апруву", "approved": "PR апрувнуто вами", "changes-requested": "у PR попросили зміни", "merged": "PR змерджено", "closed": "PR закрито без мерджу" };
const CELL_STAGE_LABELS: Readonly<Record<ReviewStage | "unknown", string>> = { ...STAGE_LABELS, unknown: "є pull request" };
export const submissionLabels: Readonly<Record<string, string>> = { NEW: "Не розпочато", CREATED: "Не здано", TURNED_IN: "Здано, чекає перевірки", RETURNED: "Перевірено", RECLAIMED_BY_STUDENT: "Здачу скасовано студентом" };
interface GradeCellProps {
  readonly submission: Submission | undefined;
  readonly maxPoints: number | null;
  readonly stages: StageMap;
  readonly onOpen: () => void;
}
export function GradeCell({ submission, maxPoints, stages, onOpen }: GradeCellProps) {
  if (!submission) return <span className="gc gc-missing">—</span>;
  const pullRequestUrl = submission.links.find((link) => pullRequestRef(link.url) !== null)?.url;
  const stage = pullRequestUrl ? stages.get(pullRequestUrl) ?? "unknown" : null;
  const label = cellLabel(submission, stage);
  return <button type="button" className={`gc ${cellTone(submission, maxPoints)}`} title={label} aria-label={`${cellText(submission)}. ${label}`} onClick={onOpen}>{cellText(submission)}<CellMarks submission={submission} stage={stage} /></button>;
}
function CellMarks({ submission, stage }: { readonly submission: Submission; readonly stage: ReviewStage | "unknown" | null }) {
  return <>{stage && <svg className={`gc-pr gc-pr-${stage}`} viewBox="0 0 16 16" aria-hidden="true"><path fill="currentColor" d={GITHUB_MARK} /></svg>}{submission.isLate && <span className="gc-late" aria-hidden="true" />}</>;
}
function cellLabel(submission: Submission, stage: ReviewStage | "unknown" | null): string {
  return [submissionLabels[submission.state] ?? "Невідомий статус", submission.isLate ? "із запізненням" : "", stage ? CELL_STAGE_LABELS[stage] : ""].filter(Boolean).join(", ");
}
function cellText(submission: Submission): string {
  if (submission.grade !== null) return String(submission.grade);
  if (submission.draftGrade !== null) return String(submission.draftGrade);
  return submission.state === "TURNED_IN" ? "здано" : "—";
}
function cellTone(submission: Submission, maxPoints: number | null): string {
  if (submission.grade !== null) return gradeLevel(submission.grade, maxPoints) === "fail" ? "gc-fail" : "gc-graded";
  if (submission.draftGrade !== null) return "gc-draft";
  return submission.state === "TURNED_IN" ? "gc-turned-in" : "gc-missing";
}
