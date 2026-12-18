import Link from "next/link";

import { LoginForm } from "@/features/auth/ui/login-form";
import { studioReturnTo } from "@/lib/auth/studio-return";
import styles from "./studio-login.module.css";

type Props = { searchParams: Promise<{ mode?: string; next?: string; callbackUrl?: string; error?: string }> };

export default async function LoginPage({ searchParams }: Props) {
  const params = await searchParams;
  const returnTo = studioReturnTo(params.next ?? params.callbackUrl);
  const register = params.mode === "register";
  const query = returnTo ? { next: returnTo } : {};
  return (
    <main className={styles.page}>
      <nav className={styles.nav} aria-label="Навигация">
        <Link href="/" className={styles.brand}>пара зовёт<span>.</span></Link>
        <Link href="/demo/in-frame">Пример приглашения <span aria-hidden="true">↗</span></Link>
      </nav>
      <section className={styles.spread}>
        <div className={styles.cover}>
          <div className={styles.coverContent}>
            <h1>У каждой свадьбы<br/>свой <em>почерк.</em></h1>
            <span>Приглашения, ответы гостей и план свадьбы в одном месте.</span>
          </div>
          <div className={styles.mark} aria-hidden="true">V.</div>
        </div>
        <div className={styles.form}>
          <h2>Личный кабинет</h2>
          <nav className={styles.modes} aria-label="Доступ к кабинету">
            <Link href={{ pathname: "/login", query: { mode: "register", ...query } }}
              aria-current={register ? "page" : undefined} scroll={false} replace>Регистрация</Link>
            <Link href={{ pathname: "/login", query }}
              aria-current={!register ? "page" : undefined} scroll={false} replace>Войти</Link>
          </nav>
          <p className={styles.note}>
            После {register ? "регистрации" : "входа"} черновики из этого браузера сохранятся в кабинете.
            Вы сможете продолжить с другого устройства.
          </p>
          {!register && params.error && <p className="login-error" role="alert">
            {params.error === "YandexConflict" ? "Не удалось создать кабинет. Если эта почта уже зарегистрирована, войдите с паролем."
              : params.error === "Expired" ? "Время подтверждения истекло. Войдите через Яндекс ещё раз."
              : params.error === "YandexEmail" ? "Яндекс не передал адрес почты. Разрешите доступ к почте или зарегистрируйтесь с паролем."
              : "Не удалось войти. Используйте тот же способ, которым входили раньше."}
          </p>}
          <LoginForm
            key={register ? "register" : "login"}
            mode={register ? "register" : "login"}
            returnTo={returnTo}
            yandexAvailable={!!(process.env.AUTH_YANDEX_ID && process.env.AUTH_YANDEX_SECRET)}
          />
          <Link className={styles.guestLink} href="/create">Создать приглашение без входа <span aria-hidden="true">↗</span></Link>
        </div>
      </section>
      <footer className={styles.footer}>
        <Link href="/">← На главную</Link>
        <Link href="/privacy" target="_blank" rel="noopener noreferrer">Конфиденциальность</Link>
        <Link href="/terms" target="_blank" rel="noopener noreferrer">Условия использования</Link>
      </footer>
    </main>
  );
}
