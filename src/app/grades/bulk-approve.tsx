import { useContext, useEffect, useState } from "react";
import type { GradeBook } from "@/modules/classroom/domain/grade.value";
import type { PullRequest } from "@/modules/review/domain/pull-request.value";
import { reviewStage } from "@/modules/review/domain/review-stage.policy";
import { StageUpdateContext, type StageMap } from "./pull-request-stage";
import { reviewPullRequest } from "./pull-request.service";

export interface ApprovalCandidate {
  readonly url: string;
  readonly student: string;
  readonly assignment: string;
}
type OutcomeMap = ReadonlyMap<string, string>;
const APPROVED = "approved";

export function awaitingCandidates(book: GradeBook, stages: StageMap): ReadonlyArray<ApprovalCandidate> {
  const students = new Map(book.students.map((student) => [student.id, student.name]));
  const assignments = new Map(book.assignments.map((assignment) => [assignment.id, assignment.title]));
  const candidates = book.submissions.flatMap((submission) => submission.links.filter((link) => stages.get(link.url) === "awaiting")
    .map((link) => ({ url: link.url, student: students.get(submission.userId) ?? "Невідомий студент", assignment: assignments.get(submission.assignmentId) ?? "" })));
  return [...new Map(candidates.map((candidate) => [candidate.url, candidate])).values()];
}

export function BulkApprove({ candidates, onClose }: { readonly candidates: ReadonlyArray<ApprovalCandidate>; readonly onClose: () => void }) {
  const [excluded, setExcluded] = useState<ReadonlySet<string>>(new Set());
  const [comment, setComment] = useState("");
  const [isConfirming, setIsConfirming] = useState(false);
  const [run, setRun] = useState<ReadonlyArray<ApprovalCandidate> | null>(null);
  const [outcomes, setOutcomes] = useState<OutcomeMap>(new Map());
  const updateStage = useContext(StageUpdateContext);
  const chosen = candidates.filter((candidate) => !excluded.has(candidate.url));
  function start() {
    setRun(chosen);
    approveAll(chosen, comment, (url, outcome, pullRequest) => { setOutcomes((previous) => new Map(previous).set(url, outcome)); if (pullRequest) updateStage(url, reviewStage(pullRequest)); });
  }
  const isRunning = run !== null && outcomes.size < run.length;
  return <aside className="drawer" aria-label="Масовий апрув"><CloseOnEscape isEnabled={!isRunning} onClose={onClose} />
    <header className="drawer-head"><div><p className="drawer-kicker">Pull requests</p><h2>Апрув PR, що чекають</h2></div><button type="button" className="drawer-close" aria-label="Закрити" disabled={isRunning} onClick={onClose}>✕</button></header>
    {run ? <RunProgress run={run} outcomes={outcomes} />
      : <CandidatePicker candidates={candidates} excluded={excluded} onToggle={(url) => setExcluded((previous) => toggled(previous, url))} comment={comment} onComment={setComment} />}
    {!run && <BulkConfirm count={chosen.length} isConfirming={isConfirming} onAsk={() => setIsConfirming(true)} onCancel={() => setIsConfirming(false)} onConfirm={start} />}
  </aside>;
}

interface PickerProps {
  readonly candidates: ReadonlyArray<ApprovalCandidate>;
  readonly excluded: ReadonlySet<string>;
  readonly onToggle: (url: string) => void;
  readonly comment: string;
  readonly onComment: (comment: string) => void;
}
function CandidatePicker({ candidates, excluded, onToggle, comment, onComment }: PickerProps) {
  if (candidates.length === 0) return <p className="drawer-muted">Немає PR, які чекають вашого апруву.</p>;
  return <>
    <textarea className="bulk-comment" rows={2} maxLength={5000} placeholder="Спільний коментар до всіх апрувів (необов'язково)" value={comment} onChange={(event) => onComment(event.target.value)} />
    <p className="drawer-muted">Обрано {candidates.length - excluded.size} з {candidates.length}. Зніміть галочку, щоб пропустити PR.</p>
    <ul className="bulk-list">{candidates.map((candidate) => <li key={candidate.url}><label><input type="checkbox" checked={!excluded.has(candidate.url)} onChange={() => onToggle(candidate.url)} /><span><strong>{candidate.student}</strong><span className="drawer-muted">{candidate.assignment}</span><a href={candidate.url} target="_blank" rel="noopener noreferrer">{candidate.url.replace("https://github.com/", "")} ↗</a></span></label></li>)}</ul>
  </>;
}

interface ConfirmProps {
  readonly count: number;
  readonly isConfirming: boolean;
  readonly onAsk: () => void;
  readonly onCancel: () => void;
  readonly onConfirm: () => void;
}
function BulkConfirm({ count, isConfirming, onAsk, onCancel, onConfirm }: ConfirmProps) {
  if (count === 0) return null;
  if (!isConfirming) return <div className="pr-actions"><button type="button" className="pr-approve" onClick={onAsk}>Апрувнути {count} PR</button></div>;
  return <div className="pr-confirm" role="group" aria-label="Підтвердження масового апруву"><p>Апрувнути {count} PR від вашого GitHub-акаунта? Кожен апрув буде записаний в аудит.</p>
    <div className="pr-actions"><button type="button" className="pr-approve" onClick={onConfirm}>Так, апрувнути {count}</button><button type="button" onClick={onCancel}>Скасувати</button></div></div>;
}

function RunProgress({ run, outcomes }: { readonly run: ReadonlyArray<ApprovalCandidate>; readonly outcomes: OutcomeMap }) {
  const approved = [...outcomes.values()].filter((outcome) => outcome === APPROVED).length;
  const failed = outcomes.size - approved;
  return <>
    <p role="status">{outcomes.size < run.length ? `Апрувимо… ${outcomes.size} з ${run.length}` : `Готово: апрувнуто ${approved}${failed ? `, помилок ${failed}` : ""}.`}</p>
    <ul className="bulk-list">{run.map((candidate) => <li key={candidate.url} className="bulk-row"><span>{outcomeMark(outcomes.get(candidate.url))}</span><span><strong>{candidate.student}</strong><span className="drawer-muted">{candidate.assignment}</span>{isFailure(outcomes.get(candidate.url)) && <span className="pr-error">{outcomes.get(candidate.url)}</span>}</span></li>)}</ul>
  </>;
}

function CloseOnEscape({ isEnabled, onClose }: { readonly isEnabled: boolean; readonly onClose: () => void }) {
  useEffect(() => {
    const closeOnEscape = (event: KeyboardEvent) => { if (isEnabled && event.key === "Escape") onClose(); };
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [isEnabled, onClose]);
  return null;
}

function approveAll(run: ReadonlyArray<ApprovalCandidate>, comment: string, onOutcome: (url: string, outcome: string, pullRequest: PullRequest | null) => void): Promise<void> {
  return run.reduce((chain, candidate) => chain.then(() => reviewPullRequest(candidate.url, "approve", comment)
    .then((pullRequest) => onOutcome(candidate.url, APPROVED, pullRequest), (error: unknown) => onOutcome(candidate.url, error instanceof Error ? error.message : "Помилка GitHub", null))), Promise.resolve());
}

function toggled(set: ReadonlySet<string>, url: string): ReadonlySet<string> {
  return set.has(url) ? new Set([...set].filter((entry) => entry !== url)) : new Set([...set, url]);
}

function outcomeMark(outcome: string | undefined): string {
  if (outcome === undefined) return "…";
  return outcome === APPROVED ? "✓" : "✕";
}

function isFailure(outcome: string | undefined): boolean {
  return outcome !== undefined && outcome !== APPROVED;
}
