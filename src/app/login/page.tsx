import { ArrowUpRight } from "lucide-react";
import Link from "next/link";

import { postboxCredentials } from "@/features/notifications/server/postbox";
import { EmailLogin } from "@/features/auth/ui/email-login";
import { LoginForm } from "@/features/auth/ui/login-form";
import { SiteHeader } from "@/features/landing/site-header";
import { installMetadata } from "@/features/studio/install";
import { studioReturnTo } from "@/lib/auth/studio-return";
import styles from "./studio-login.module.css";

type Props = { searchParams: Promise<{ mode?: string; next?: string; callbackUrl?: string; error?: string }> };

export const metadata = { ...installMetadata, title: "Вход в личный кабинет · Пара зовёт" };

export default async function LoginPage({ searchParams }: Props) {
  const params = await searchParams;
  const returnTo = studioReturnTo(params.next ?? params.callbackUrl);
  const tool = returnTo?.startsWith("/tools/") ? returnTo : null;
  const codes = !!await postboxCredentials();
  const yandex = !!(process.env.AUTH_YANDEX_ID && process.env.AUTH_YANDEX_SECRET);
  const register = !codes && params.mode === "register";
  const query = returnTo ? { next: returnTo } : {};
  return (
    <main className={styles.page}>
      <SiteHeader compact />
      <section className={styles.spread}>
        <div className={styles.form}>
          <h1>Личный <em>кабинет</em></h1>
          <p className={styles.note}>
            {register ? "Создайте аккаунт" : "Войдите"}, чтобы {tool
              ? "сохранить план и открыть его на другом устройстве."
              : "сохранить черновики и открыть их на любом устройстве."}
          </p>
          {!codes && <nav className={styles.modes} aria-label="Доступ к кабинету">
            <Link href={{ pathname: "/login", query }}
              aria-current={!register ? "page" : undefined} scroll={false} replace>Войти</Link>
            <Link href={{ pathname: "/login", query: { mode: "register", ...query } }}
              aria-current={register ? "page" : undefined} scroll={false} replace>Регистрация</Link>
          </nav>}
          {!register && params.error && <p className="login-error" role="alert">
            {params.error === "YandexConflict" ? "Не удалось создать кабинет. Если эта почта уже зарегистрирована, войдите по почте."
              : params.error === "Expired" ? "Время подтверждения истекло. Войдите через Яндекс ещё раз."
              : params.error === "YandexEmail" ? "Яндекс не передал адрес почты. Разрешите доступ к почте или войдите по почте."
              : "Не удалось войти. Используйте тот же способ, которым входили раньше."}
          </p>}
          {codes ? <EmailLogin returnTo={returnTo} yandex={yandex} /> : <LoginForm
            key={register ? "register" : "login"}
            mode={register ? "register" : "login"}
            returnTo={returnTo}
            yandexAvailable={yandex}
          />}
          <Link className={styles.guestLink} href={tool ?? "/create"}>
            {tool ? "Вернуться к инструменту" : "Создать приглашение без входа"} <ArrowUpRight size={16} aria-hidden />
          </Link>
        </div>
        <div className={styles.portrait} aria-hidden="true" />
      </section>
      <footer className={styles.footer}>
        <Link href="/demo/in-frame">Пример приглашения <ArrowUpRight size={16} aria-hidden /></Link>
        <Link href="/support" target="_blank" rel="noopener noreferrer">Поддержка</Link>
        <Link href="/privacy" target="_blank" rel="noopener noreferrer">Конфиденциальность</Link>
        <Link href="/terms" target="_blank" rel="noopener noreferrer">Условия использования</Link>
      </footer>
    </main>
  );
}
