import Link from "next/link";
import { auth } from "@/bootstrap/auth.factory";
import { AuthButton } from "../auth-button";
import { CoursePicker } from "./course-picker";
export default async function GradesPage() {
  const session = await auth();
  return <div className="app-shell"><header className="app-header"><Link className="brand" href="/">← Список студентів</Link><AuthButton isAuthenticated={session !== null} /></header>
    <main className="app-main"><header className="page-heading"><p className="eyebrow">GOOGLE CLASSROOM</p><h1>Лабораторні та оцінки</h1><p>Оберіть курс, щоб відкрити таблицю оцінок на весь екран.</p></header>
      {session ? <CoursePicker /> : <p>Увійдіть університетським обліковим записом, щоб переглянути оцінки.</p>}
    </main></div>;
}
