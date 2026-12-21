import { useCallback, useContext, useEffect, useState } from "react";
import type { PullRequest } from "@/modules/review/domain/pull-request.value";
import { reviewStage } from "@/modules/review/domain/review-stage.policy";
import type { ReviewVerdict } from "@/modules/review/domain/review.value";
import { StageUpdateContext } from "./pull-request-stage";
import { readPullRequest, reviewPullRequest } from "./pull-request.service";

const STATE_LABELS: Readonly<Record<PullRequest["state"], string>> = { open: "відкритий", closed: "закритий", merged: "змерджений" };
const CHECK_LABELS: Readonly<Record<PullRequest["checkState"], string>> = { success: "CI пройшов", failure: "CI впав", pending: "CI ще йде", none: "без CI" };
const MY_REVIEW_LABELS: Readonly<Record<PullRequest["myReview"], string>> = { "approved": "ви апрувнули", "changes-requested": "ви просили зміни", "commented": "ви коментували", "none": "ви ще не рев'ювили" };
const VERDICT_LABELS: Readonly<Record<ReviewVerdict, string>> = { "approve": "Апрувнути", "request-changes": "Попросити зміни в" };

export function PullRequestReview({ url }: { readonly url: string }) {
  const [pullRequest, setPullRequest] = useState<PullRequest | null>(null);
  const [failure, setFailure] = useState("");
  const updateStage = useContext(StageUpdateContext);
  const accept = useCallback((loaded: PullRequest) => { setPullRequest(loaded); updateStage(url, reviewStage(loaded)); }, [url, updateStage]);
  useEffect(() => {
    const controller = new AbortController();
    readPullRequest(url, controller.signal).then(accept).catch((error: unknown) => { if (!controller.signal.aborted) setFailure(messageOf(error)); });
    return () => controller.abort();
  }, [url, accept]);
  if (failure) return <div className="pr"><a className="pr-title" href={url} target="_blank" rel="noopener noreferrer">{url.replace("https://github.com/", "")} ↗</a><p className="pr-error">{failure}</p></div>;
  if (!pullRequest) return <p className="drawer-muted">Завантажуємо PR…</p>;
  return <div className="pr"><PullRequestSummary pullRequest={pullRequest} />{pullRequest.state === "open" && <ReviewForm pullRequest={pullRequest} onReviewed={accept} />}</div>;
}
function PullRequestSummary({ pullRequest }: { readonly pullRequest: PullRequest }) {
  return <><a className="pr-title" href={pullRequest.url} target="_blank" rel="noopener noreferrer">{pullRequest.ref.owner}/{pullRequest.ref.repo} #{pullRequest.ref.number} ↗</a><p>{pullRequest.title}</p>
    <p className="pr-meta"><span className={`pr-state pr-state-${pullRequest.state}`}>{STATE_LABELS[pullRequest.state]}{pullRequest.isDraft && ", чернетка"}</span> · <span className={`pr-check pr-check-${pullRequest.checkState}`}>{CHECK_LABELS[pullRequest.checkState]}</span> · <span className={`pr-mine pr-mine-${pullRequest.myReview}`}>{MY_REVIEW_LABELS[pullRequest.myReview]}</span></p></>;
}
function ReviewForm({ pullRequest, onReviewed }: { readonly pullRequest: PullRequest; readonly onReviewed: (updated: PullRequest) => void }) {
  const [comment, setComment] = useState("");
  const [verdict, setVerdict] = useState<ReviewVerdict | null>(null);
  const [failure, setFailure] = useState("");
  const [isSending, setIsSending] = useState(false);
  function submit(chosen: ReviewVerdict) {
    setIsSending(true); setFailure("");
    reviewPullRequest(pullRequest.url, chosen, comment).then((updated) => { onReviewed(updated); setVerdict(null); setComment(""); }).catch((error: unknown) => { setFailure(messageOf(error)); setVerdict(null); }).finally(() => setIsSending(false));
  }
  return <div className="pr-form">
    <textarea rows={3} maxLength={5000} placeholder="Коментар студенту (для «Потрібні зміни» обов'язковий)" value={comment} disabled={verdict !== null} onChange={(event) => setComment(event.target.value)} />
    {verdict ? <ReviewConfirm pullRequest={pullRequest} verdict={verdict} isSending={isSending} onConfirm={() => submit(verdict)} onCancel={() => setVerdict(null)} />
      : <div className="pr-actions"><button type="button" className="pr-approve" onClick={() => setVerdict("approve")}>Approve</button><button type="button" disabled={!comment.trim()} title={comment.trim() ? undefined : "Спершу напишіть, що змінити"} onClick={() => setVerdict("request-changes")}>Потрібні зміни</button></div>}
    {failure && <p role="alert" className="pr-error">{failure}</p>}
  </div>;
}
function ReviewConfirm({ pullRequest, verdict, isSending, onConfirm, onCancel }: { readonly pullRequest: PullRequest; readonly verdict: ReviewVerdict; readonly isSending: boolean; readonly onConfirm: () => void; readonly onCancel: () => void }) {
  return <div className="pr-confirm" role="group" aria-label="Підтвердження рев'ю"><p>{VERDICT_LABELS[verdict]} PR #{pullRequest.ref.number} у {pullRequest.ref.owner}/{pullRequest.ref.repo}? Рев’ю піде від вашого GitHub-акаунта і буде записане в аудит.</p>
    <div className="pr-actions"><button type="button" className={verdict === "approve" ? "pr-approve" : "pr-changes"} disabled={isSending} onClick={onConfirm}>{isSending ? "Надсилаємо…" : "Так, надіслати"}</button><button type="button" disabled={isSending} onClick={onCancel}>Скасувати</button></div></div>;
}
function messageOf(error: unknown): string {
  return error instanceof Error ? error.message : "Не вдалося зв'язатися з GitHub.";
}
