import { useEffect } from "react";
import { isGithubLink } from "@/modules/classroom/domain/submission-link.policy";
import { pullRequestRef } from "@/modules/review/domain/pull-request-ref.factory";
import type { Assignment, Submission, SubmissionLink } from "@/modules/classroom/domain/grade.value";
import type { Student } from "@/modules/classroom/domain/student.value";
import { submissionLabels } from "./grade-cell";
import { PullRequestReview } from "./pull-request-review";
interface DrawerProps {
  readonly student: Student;
  readonly assignment: Assignment;
  readonly submission: Submission | undefined;
  readonly onClose: () => void;
}
export function SubmissionDrawer({ student, assignment, submission, onClose }: DrawerProps) {
  useEffect(() => {
    const closeOnEscape = (event: KeyboardEvent) => { if (event.key === "Escape") onClose(); };
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [onClose]);
  return <aside className="drawer" aria-label="Деталі здачі">
    <header className="drawer-head"><div><p className="drawer-kicker">{assignment.title}</p><h2>{student.name}</h2><p className="drawer-muted">{student.email}</p></div><button type="button" className="drawer-close" aria-label="Закрити" onClick={onClose}>✕</button></header>
    {submission ? <SubmissionFacts assignment={assignment} submission={submission} /> : <p className="drawer-muted">Classroom не повернув даних про цю здачу.</p>}
  </aside>;
}
function SubmissionFacts({ assignment, submission }: { readonly assignment: Assignment; readonly submission: Submission }) {
  const other = submission.links.filter((link) => !isGithubLink(link.url));
  return <>
    <FactList assignment={assignment} submission={submission} />
    <GithubSection links={submission.links} />
    {other.length > 0 && <LinkList title="Інші вкладення" links={other} empty="" format={(link) => link.title} />}
    {submission.url.startsWith("https://") && <a className="drawer-classroom" href={submission.url} target="_blank" rel="noopener noreferrer">Відкрити в Classroom ↗</a>}
  </>;
}
function GithubSection({ links }: { readonly links: ReadonlyArray<SubmissionLink> }) {
  const pullRequests = links.filter((link) => pullRequestRef(link.url) !== null);
  const repositories = links.filter((link) => isGithubLink(link.url) && pullRequestRef(link.url) === null);
  return <>
    {pullRequests.length > 0 && <section className="drawer-section"><h3>Pull request</h3>{pullRequests.map((link) => <PullRequestReview key={link.url} url={link.url} />)}</section>}
    {(repositories.length > 0 || pullRequests.length === 0) && <LinkList title="GitHub" links={repositories} empty="Студент не прикріпив посилання на GitHub." format={githubPath} />}
  </>;
}
function FactList({ assignment, submission }: { readonly assignment: Assignment; readonly submission: Submission }) {
  return <dl className="drawer-facts"><dt>Статус</dt><dd>{submissionLabels[submission.state] ?? "Невідомий статус"}{submission.isLate && <span className="drawer-late"> · із запізненням</span>}</dd>
    <dt>Оцінка</dt><dd>{gradeText(submission)} <span className="drawer-muted">з {assignment.maxPoints ?? "—"}</span></dd>
    <dt>Дедлайн</dt><dd>{assignment.deadline ? new Date(assignment.deadline).toLocaleString("uk-UA", { dateStyle: "long", timeStyle: "short" }) : "Без дедлайну"}</dd></dl>;
}
function LinkList({ title, links, empty, format }: { readonly title: string; readonly links: ReadonlyArray<SubmissionLink>; readonly empty: string; readonly format: (link: SubmissionLink) => string }) {
  return <section className="drawer-section"><h3>{title}</h3>{links.length === 0 ? <p className="drawer-muted">{empty}</p> : <ul>{links.map((link) => <li key={link.url}><a href={link.url} target="_blank" rel="noopener noreferrer">{format(link)} ↗</a></li>)}</ul>}</section>;
}
function gradeText(submission: Submission): string {
  if (submission.grade !== null) return String(submission.grade);
  return submission.draftGrade === null ? "—" : `${submission.draftGrade} (чернетка)`;
}
function githubPath(link: SubmissionLink): string {
  return new URL(link.url).pathname.replace(/^\/|\/$/gu, "") || link.title;
}
