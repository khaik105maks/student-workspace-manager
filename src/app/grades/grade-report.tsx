"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import type { GradeBook } from "@/modules/classroom/domain/grade.value";
import { CourseTitle } from "./course-title";
import { readGradeBook } from "./grade.service";
import { GradeTable } from "./grade-table";
export function GradeReport({ courseId }: { readonly courseId: string }) {
  const [book, setBook] = useState<GradeBook | null>(null);
  const [failure, setFailure] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [revision, setRevision] = useState(0);
  const [updatedAt, setUpdatedAt] = useState("");
  useEffect(() => {
    const controller = new AbortController();
    readGradeBook(courseId, controller.signal).then((loaded) => { setBook(loaded); setUpdatedAt(new Date().toLocaleString("uk-UA")); }).catch((error: unknown) => { if (!controller.signal.aborted) setFailure(error instanceof Error ? error.message : "Помилка завантаження."); }).finally(() => { if (!controller.signal.aborted) setIsLoading(false); });
    return () => controller.abort();
  }, [courseId, revision]);
  function refresh() { setIsLoading(true); setFailure(""); setRevision((previous) => previous + 1); }
  return <div className="sheet">
    <SheetBar courseId={courseId} updatedAt={updatedAt} onRefresh={isLoading ? null : refresh} />
    {failure && <p role="alert" className="sheet-alert">{failure} Дані не оновлено.</p>}
    {book ? <GradeTable book={book} /> : <p role="status" className="sheet-empty">{isLoading && "Завантажуємо оцінки з Classroom…"}</p>}
  </div>;
}
function SheetBar({ courseId, updatedAt, onRefresh }: { readonly courseId: string; readonly updatedAt: string; readonly onRefresh: (() => void) | null }) {
  return <header className="sheet-bar"><Link className="sheet-back" href="/grades">← Курси</Link><CourseTitle courseId={courseId} /><div className="sheet-refresh">{updatedAt && <span>Оновлено: {updatedAt}</span>}<button className="sheet-refresh-button" type="button" disabled={!onRefresh} onClick={onRefresh ?? undefined}>{onRefresh ? "↻ Оновити" : "Завантажуємо…"}</button></div></header>;
}
