import { cookies } from "next/headers";
import Link from "next/link";
import { redirect } from "next/navigation";
import { SiteHeader } from "@/features/landing/site-header";
import { prisma } from "@/lib/prisma";
import { adminCookieName } from "@/lib/auth/admin-session";
import { authCookieName, createSessionToken, getCurrentUser } from "@/lib/auth/session";
import { moveBrowserProjects } from "@/lib/auth/attach-projects";
import { studioReturnTo } from "@/lib/auth/studio-return";
import { pendingYandex, readPendingYandex, registerYandex } from "@/lib/auth/yandex-registration";
import styles from "../studio-login.module.css";

export default async function YandexSignup({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const ticket = (await cookies()).get(pendingYandex)?.value;
  const identity = readPendingYandex(ticket);
  if (!identity) redirect("/login?error=Expired");
  const next = studioReturnTo((await searchParams).next) ?? "/dashboard";

  async function complete(fields: FormData) {
    "use server";
    const jar = await cookies();
    const value = jar.get(pendingYandex)?.value;
    if (!value || value !== ticket || fields.get("consent") !== "yes") redirect("/login?error=Expired");
    const current = await getCurrentUser();
    if (current && current.provider !== "ANONYMOUS") redirect("/dashboard");
    const user = await prisma.$transaction(async tx => {
      const created = await registerYandex(tx, value, fields.get("consent") === "yes");
      if (created && current) await moveBrowserProjects(tx, current.id, created.id);
      return created;
    }).catch(error => {
      if (error?.code === "P2002") return null;
      throw error;
    });
    jar.delete(pendingYandex);
    if (!user) redirect("/login?error=YandexConflict");
    jar.delete(adminCookieName);
    jar.set(authCookieName, createSessionToken(user.id), {
      httpOnly: true, sameSite: "lax", path: "/", secure: process.env.NODE_ENV === "production", maxAge: 31536000,
    });
    redirect(next);
  }

  return <main className={styles.page}>
    <SiteHeader compact />
    <section className={styles.form + " " + styles.confirmation}>
      <h1>Первый вход через <em>Яндекс</em></h1>
      <p className={styles.note}>Сохраним ваши приглашения в кабинете для <strong>{identity.email}</strong>.</p>
      <div className="login-card">
        <form action={complete}>
          <label className={styles.consent}>
            <input type="checkbox" name="consent" value="yes" required />
            <span>Даю согласие на <Link href="/privacy" target="_blank" rel="noopener noreferrer">обработку персональных данных</Link>.</span>
          </label>
          <button type="submit" className="login-submit">Создать кабинет</button>
        </form>
      </div>
      <Link href="/login" className={styles.guestLink}>Выбрать другой способ входа</Link>
    </section>
    <footer className={styles.footer}>
      <Link href="/terms" target="_blank" rel="noopener noreferrer">Условия использования</Link>
    </footer>
  </main>;
}
