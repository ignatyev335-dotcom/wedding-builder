import { redirect } from "next/navigation";
import { LockKeyhole } from "lucide-react";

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
      <section className={s.loginInner}>
          <AdminBrand href="/" />
          <h1><LockKeyhole size={20} aria-hidden/>Вход администратора</h1>
          {yandex && <YandexAdminLogin />}
          {error === "access" && <p role="alert">У этого Яндекс ID нет доступа к управлению.</p>}
          {error === "session" && <p role="alert">Не удалось открыть сессию. Разрешите файлы cookie и повторите вход.</p>}
          {password && <AdminLoginForm />}
          {!password && !yandex && <p role="alert">Вход пока не настроен.</p>}
      </section>
    </main>
  );
}
