import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowUpRight, LockKeyhole } from "lucide-react";

import { AdminLoginForm, YandexAdminLogin } from "@/features/admin/ui/admin-login-form";
import { AdminBrand } from "@/features/admin/ui/admin-workspace";
import s from "@/features/admin/ui/workspace.module.css";
import { getCurrentAdmin } from "@/lib/auth/admin-session";

export const dynamic = "force-dynamic";
export const metadata = { title: "Вход в управление Пара зовёт", robots: { index: false, follow: false } };

export default async function AdminPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  if (await getCurrentAdmin()) redirect("/admin/dashboard");
  const yandex = Boolean(process.env.AUTH_YANDEX_ID && process.env.AUTH_YANDEX_SECRET && process.env.ADMIN_YANDEX_LINK_ID);
  const password = Boolean(process.env.ADMIN_EMAIL && process.env.ADMIN_PASSWORD);
  const { error } = await searchParams;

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
        <div><LockKeyhole size={15} aria-hidden="true"/> Закрытая зона «Пара зовёт»</div>
      </section>
      <section className={s.loginBody}>
        <div className={s.loginInner}>
          <span className={s.folio}>Управление платформой</span>
          <h1>Вход администратора</h1>
          {yandex && <YandexAdminLogin />}
          {error === "access" && <p role="alert">У этого Яндекс ID нет доступа к управлению.</p>}
          {error === "session" && <p role="alert">Не удалось открыть сессию. Разрешите файлы cookie и повторите вход.</p>}
          {(password || !yandex) && <AdminLoginForm />}
          <Link className={s.returnLink} href="/admin/demo" prefetch={false}>
            Открыть демо <ArrowUpRight size={15} aria-hidden="true"/>
          </Link>
          <p>В демо только тестовые проекты. Изменения останутся в этом браузере.</p>
        </div>
      </section>
    </main>
  );
}
