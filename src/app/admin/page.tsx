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
          <g fill="none" stroke="currentColor">
            <rect x="34" y="52" width="292" height="246" rx="20" opacity=".68" />
            <path d="M34 99h292M105 99v199M128 161h172m-172 37h172m-172 37h172m-172 37h172" opacity=".35" />
            <path d="M63 81h9m11 0h9m11 0h9M54 129h31m-31 31h31m-31 31h22" strokeWidth="3" strokeLinecap="round" />
            <path d="M129 242l37-21 35 8 38-41 32 7 28-45" strokeWidth="3" strokeLinejoin="round" />
          </g>
          <circle cx="299" cy="150" r="6" fill="currentColor" />
        </svg>
        <div>{protectedLogin
          ? <><LockKeyhole size={15} aria-hidden="true"/> Закрытая зона Vowly</>
          : <><FlaskConical size={15} aria-hidden="true"/> Тестовая среда Vowly</>}
        </div>
      </section>
      <section className={s.loginBody}>
        <div className={s.loginInner}>
          <span className={s.folio}>Управление платформой</span>
          <h1>{protectedLogin ? "Вход администратора" : "Панель управления"}</h1>
          {protectedLogin ? <>
            <p>Введите данные учётной записи администратора Vowly.</p>
            <AdminLoginForm />
            <Link className={s.returnLink} href="/admin" prefetch={false}>Вернуться к тестовому входу</Link>
          </> : <>
            <p>Изучите панель на тестовых проектах. Изменения останутся в этом браузере.</p>
            <div className={s.loginForm}>
              <a className={s.demoEntry} href="/admin/demo">Открыть демо <ArrowRight size={18} aria-hidden="true"/></a>
            </div>
            <Link className={s.returnLink} href="/admin?mode=protected" prefetch={false}>Вход администратора <ArrowUpRight size={15} aria-hidden="true"/></Link>
          </>}
        </div>
      </section>
    </main>
  );
}
