import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowRight, ArrowUpRight, FlaskConical, LockKeyhole } from "lucide-react";

import { AdminLoginForm } from "@/features/admin/ui/admin-login-form";
import { AdminBrand } from "@/features/admin/ui/admin-workspace";
import s from "@/features/admin/ui/workspace.module.css";
import { getCurrentAdmin } from "@/lib/auth/admin-session";

export const dynamic = "force-dynamic";
export const metadata = { title: "Вход в управление Vowly", robots: { index: false, follow: false } };

export default async function AdminPage({ searchParams }: { searchParams: Promise<{ mode?: string | string[] }> }) {
  const protectedLogin = (await searchParams).mode === "protected";
  if (protectedLogin && await getCurrentAdmin()) redirect("/admin/dashboard");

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
        <div>{protectedLogin
          ? <><LockKeyhole size={15} aria-hidden="true"/> Закрытая зона Vowly</>
          : <><FlaskConical size={15} aria-hidden="true"/> Тестовая среда Vowly</>}
        </div>
      </section>
      <section className={s.loginBody}>
        <div className={s.loginInner}>
          <span className={s.folio}>Управление платформой</span>
          <h1>Вход в админку</h1>
          {protectedLogin ? <>
            <p>Войди с учётной записью администратора Vowly.</p>
            <AdminLoginForm />
            <Link className={s.returnLink} href="/admin" prefetch={false}>Вернуться к тестовому входу</Link>
          </> : <>
            <p>Попробуй админку на вымышленных проектах. Изменения остаются в этом браузере.</p>
            <div className={s.loginForm}>
              <a className={s.demoEntry} href="/admin/demo">Войти без пароля <ArrowRight size={18} aria-hidden="true"/></a>
            </div>
            <Link className={s.returnLink} href="/admin?mode=protected" prefetch={false}>Вход администратора <ArrowUpRight size={15} aria-hidden="true"/></Link>
          </>}
        </div>
      </section>
    </main>
  );
}
