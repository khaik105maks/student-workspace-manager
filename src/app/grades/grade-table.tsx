"use client";
import { orderAssignments } from "@/modules/classroom/domain/assignment-order.policy";
import { isExam } from "@/modules/classroom/domain/exam.policy";
import { totalGrade } from "@/modules/classroom/domain/grade-total.policy";
import { countSubmissions } from "@/modules/classroom/domain/submission-count.policy";
import { useState } from "react";
import type { Assignment, GradeBook, Submission } from "@/modules/classroom/domain/grade.value";
import { awaitingCandidates, BulkApprove } from "./bulk-approve";
import { GradeCell, STAGE_LABELS } from "./grade-cell";
import { StageUpdateContext, usePullRequestStages, type StageMap } from "./pull-request-stage";
import { SubmissionDrawer } from "./submission-drawer";
interface CellRef {
  readonly studentId: string;
  readonly assignmentId: string;
}
type Panel = CellRef | "bulk" | null;
export function GradeTable({ book }: { readonly book: GradeBook }) {
  const [query, setQuery] = useState("");
  const [studentQuery, setStudentQuery] = useState("");
  const [selected, setSelected] = useState<Panel>(null);
  const { stages, updateStage } = usePullRequestStages(book);
  const ordered = orderAssignments(book.assignments);
  const assignments = ordered.filter((assignment) => !isExam(assignment) && assignment.title.toLowerCase().includes(query.toLowerCase()));
  const columns = [...ordered.filter(isExam), ...assignments];
  const students = book.students.filter((student) => `${student.name} ${student.email}`.toLowerCase().includes(studentQuery.toLowerCase()));
  const submissions = new Map(book.submissions.map((submission) => [cellKey(submission.userId, submission.assignmentId), submission]));
  return <StageUpdateContext value={updateStage}><div className="sheet-body"><div className="sheet-tools"><input type="search" aria-label="Пошук студента" placeholder="Знайти студента" value={studentQuery} onChange={(event) => setStudentQuery(event.target.value)} /><input type="search" aria-label="Пошук завдання" placeholder="Знайти завдання" value={query} onChange={(event) => setQuery(event.target.value)} /><StageSummary stages={stages} onBulk={() => setSelected("bulk")} /><p className="sheet-count">{students.length} студентів · {assignments.length} завдань</p></div>
    {(assignments.length === 0 || students.length === 0) && <p className="sheet-empty">Нічого не знайдено. Змініть пошук.</p>}
    <div className="sheet-main"><div className="sheet-scroll" tabIndex={0} role="region" aria-label="Таблиця оцінок"><table className="grade-table"><caption className="sr-only">Оцінки та статуси здачі за завданнями</caption>
      <thead><tr><th scope="col" className="col-student">Студент</th><th scope="col" className="col-total">Сума</th>{columns.map((assignment) => <th scope="col" key={assignment.id} className={columnClass(assignment)}><AssignmentHeading book={book} assignment={assignment} /></th>)}</tr></thead>
      <tbody>{students.map((student) => <tr key={student.id}><th scope="row" className="col-student" title={student.email}>{student.name}</th><td className="col-total"><Total book={book} assignments={assignments} studentId={student.id} /></td>
        {columns.map((assignment) => <td key={assignment.id} className={`${columnClass(assignment)} ${isSelected(selected, student.id, assignment.id) ? "is-selected" : ""}`}><GradeCell submission={submissions.get(cellKey(student.id, assignment.id))} maxPoints={assignment.maxPoints} stages={stages} onOpen={() => setSelected({ studentId: student.id, assignmentId: assignment.id })} /></td>)}</tr>)}</tbody></table></div>
      <SidePanel book={book} panel={selected} stages={stages} submissions={submissions} onClose={() => setSelected(null)} /></div>
  </div></StageUpdateContext>;
}
function StageSummary({ stages, onBulk }: { readonly stages: StageMap; readonly onBulk: () => void }) {
  const counts = (["awaiting", "approved", "changes-requested", "merged"] as const).map((stage) => [stage, [...stages.values()].filter((value) => value === stage).length] as const).filter(([, count]) => count > 0);
  if (counts.length === 0) return null;
  return <p className="stage-summary"><span>PR:</span>{counts.map(([stage, count]) => <span key={stage} className="stage-chip" title={STAGE_LABELS[stage]}><span className={`stage-dot gc-pr-${stage}`} />{count} {STAGE_SHORT[stage]}{stage === "awaiting" && <button type="button" className="stage-action" onClick={onBulk}>Апрувнути всі</button>}</span>)}</p>;
}
const STAGE_SHORT: Readonly<Record<string, string>> = { "awaiting": "чекають апруву", "approved": "апрувнуто", "changes-requested": "на доопрацюванні", "merged": "змерджено" };
function AssignmentHeading({ book, assignment }: { readonly book: GradeBook; readonly assignment: Assignment }) {
  const count = countSubmissions(book, assignment.id);
  const deadline = assignment.deadline ? new Date(assignment.deadline).toLocaleDateString("uk-UA", { day: "numeric", month: "short" }) : "без дедлайну";
  return <div className="col-head" title={assignment.description || assignment.title}><span className="col-title">{assignment.title}</span><span className="col-meta">{assignment.maxPoints ?? "—"} б · {deadline}</span><span className="col-meta">здали {count.turnedIn} з {count.total}</span></div>;
}
function Total({ book, assignments, studentId }: { readonly book: GradeBook; readonly assignments: ReadonlyArray<Assignment>; readonly studentId: string }) {
  const total = totalGrade(book.submissions, assignments, studentId);
  return <><strong>{total.points}</strong><span className="total-max">/{total.maxPoints}</span></>;
}
interface SidePanelProps {
  readonly book: GradeBook;
  readonly panel: Panel;
  readonly stages: StageMap;
  readonly submissions: ReadonlyMap<string, Submission>;
  readonly onClose: () => void;
}
function SidePanel({ book, panel, stages, submissions, onClose }: SidePanelProps) {
  if (panel === "bulk") return <BulkApprove candidates={awaitingCandidates(book, stages)} onClose={onClose} />;
  return panel && <SelectedDrawer book={book} selected={panel} submissions={submissions} onClose={onClose} />;
}
function SelectedDrawer({ book, selected, submissions, onClose }: { readonly book: GradeBook; readonly selected: CellRef; readonly submissions: ReadonlyMap<string, Submission>; readonly onClose: () => void }) {
  const student = book.students.find((candidate) => candidate.id === selected.studentId);
  const assignment = book.assignments.find((candidate) => candidate.id === selected.assignmentId);
  if (!student || !assignment) return null;
  return <SubmissionDrawer key={cellKey(student.id, assignment.id)} student={student} assignment={assignment} submission={submissions.get(cellKey(student.id, assignment.id))} onClose={onClose} />;
}
function cellKey(studentId: string, assignmentId: string) { return `${studentId}:${assignmentId}`; }
function isSelected(selected: Panel, studentId: string, assignmentId: string) { return typeof selected === "object" && selected?.studentId === studentId && selected.assignmentId === assignmentId; }
function columnClass(assignment: Assignment) { return isExam(assignment) ? "col-exam" : "col-assignment"; }
