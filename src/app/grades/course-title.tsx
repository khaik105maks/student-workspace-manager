"use client";
import { useEffect, useState } from "react";
import type { Course } from "@/modules/classroom/domain/course.value";
import { readCourses } from "../student-list.service";
export function CourseTitle({ courseId }: { readonly courseId: string }) {
  const [course, setCourse] = useState<Course | null>(null);
  useEffect(() => {
    const lifecycle = { isActive: true };
    readCourses().then((courses) => { if (lifecycle.isActive) setCourse(courses.find((candidate) => candidate.id === courseId) ?? null); }).catch(() => undefined);
    return () => { lifecycle.isActive = false; };
  }, [courseId]);
  return <div className="sheet-title"><span className="eyebrow">ОЦІНКИ КУРСУ</span><h1>{course?.name ?? "Курс Classroom"}</h1>{course?.section && <span>{course.section}</span>}</div>;
}
