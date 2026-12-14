import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowUpRight, LockKeyhole } from "lucide-react";

import { AdminLoginForm } from "@/features/admin/ui/admin-login-form";
import { AdminBrand } from "@/features/admin/ui/admin-workspace";
import s from "@/features/admin/ui/workspace.module.css";
import { getCurrentAdmin } from "@/lib/auth/admin-session";

export const dynamic = "force-dynamic";
export const metadata = { title: "Вход в управление Vowly", robots: { index: false, follow: false } };

export default async function AdminPage() {
  if (await getCurrentAdmin()) redirect("/admin/dashboard");

  return (
    <main className={s.login}>
      <section className={s.loginCover}>
        <AdminBrand href="/" />
        <svg viewBox="0 0 360 360" focusable="false" aria-hidden="true" className={s.loginSeal}>
          <g stroke="currentColor" fill="none">
            <circle cx="180" cy="180" r="152" strokeDasharray="1 5" />
            <circle cx="180" cy="180" r="144" />
            <path d="M180 48 312 180 180 312 48 180Z M180 70 290 180 180 290 70 180Z"/>
            <path d="M112 125h51m34 0h51m-122 0 54 118 54-118m-70 79 16-39 16 39" strokeWidth="2"/>
            <path d="M180 10v72m0 196v72M10 180h72m196 0h72" />
          </g>
          <circle cx="180" cy="48" r="6" fill="currentColor" /><circle cx="180" cy="312" r="6" fill="currentColor" />
        </svg>
        <div><LockKeyhole size={15} aria-hidden="true"/> Закрытая зона Vowly</div>
      </section>
      <section className={s.loginBody}>
        <div className={s.loginInner}>
          <span className={s.folio}>Управление платформой</span>
          <h1>Вход в админку</h1>
          <p>Войди с учётной записью администратора Vowly.</p>
          <AdminLoginForm />
          <Link className={s.returnLink} href="/login">Вход для клиентов <ArrowUpRight size={15} aria-hidden="true"/></Link>
        </div>
      </section>
    </main>
  );
}
