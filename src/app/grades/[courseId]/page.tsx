import Link from "next/link";
import { auth } from "@/bootstrap/auth.factory";
import { GradeReport } from "../grade-report";
export default async function CourseGradesPage({ params }: PageProps<"/grades/[courseId]">) {
  const [{ courseId }, session] = await Promise.all([params, auth()]);
  if (!session) return <main className="app-main"><p>Увійдіть університетським обліковим записом, щоб переглянути оцінки. <Link className="grade-link" href="/grades">← До курсів</Link></p></main>;
  return <GradeReport courseId={courseId} />;
}
