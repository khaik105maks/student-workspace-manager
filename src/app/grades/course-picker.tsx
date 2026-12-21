"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import type { Course } from "@/modules/classroom/domain/course.value";
import { readCourses } from "../student-list.service";
import { readWorkspace } from "../workspace.service";
interface CourseChoice {
  readonly courses: ReadonlyArray<Course>;
  readonly currentId: string;
}
export function CoursePicker() {
  const [choice, setChoice] = useState<CourseChoice | null>(null);
  const [failure, setFailure] = useState("");
  const [revision, setRevision] = useState(0);
  useEffect(() => {
    const lifecycle = { isActive: true };
    Promise.all([readCourses(), readWorkspace()]).then(([courses, workspace]) => { if (lifecycle.isActive) setChoice({ courses, currentId: workspace.courseId }); })
      .catch(() => { if (lifecycle.isActive) setFailure("Не вдалося завантажити курси. Перевірте вхід і повторіть спробу."); });
    return () => { lifecycle.isActive = false; };
  }, [revision]);
  function retry() { setFailure(""); setChoice(null); setRevision((previous) => previous + 1); }
  if (failure) return <p role="alert">{failure} <button type="button" onClick={retry}>Повторити</button></p>;
  if (!choice) return <p role="status">Завантажуємо курси…</p>;
  if (choice.courses.length === 0) return <p>Активних курсів у Classroom не знайдено.</p>;
  return <ul className="course-grid">{currentFirst(choice).map((course) => <li key={course.id}><CourseCard course={course} isCurrent={course.id === choice.currentId} /></li>)}</ul>;
}
function CourseCard({ course, isCurrent }: { readonly course: Course; readonly isCurrent: boolean }) {
  return <Link className="course-card" href={`/grades/${encodeURIComponent(course.id)}`}>{isCurrent && <span className="course-badge">Поточний курс</span>}<strong>{course.name}</strong>{course.section && <span className="course-section">{course.section}</span>}<span className="course-open">Відкрити таблицю →</span></Link>;
}
function currentFirst(choice: CourseChoice): ReadonlyArray<Course> {
  return [...choice.courses].sort((first, second) => Number(second.id === choice.currentId) - Number(first.id === choice.currentId));
}
