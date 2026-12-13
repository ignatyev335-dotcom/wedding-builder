import Link from "next/link";

import { LoginForm } from "@/features/auth/ui/login-form";
import { studioReturnTo } from "@/lib/auth/studio-return";
import styles from "./studio-login.module.css";

type Props = { searchParams: Promise<{ next?: string; callbackUrl?: string; mode?: string }> };

export default async function LoginPage({ searchParams }: Props) {
  const params = await searchParams;
  const returnTo = studioReturnTo(params.next ?? params.callbackUrl);
  const registering = params.mode === "register";
  return (
    <main className={styles.page}>
      <nav className={styles.nav} aria-label="Навигация">
        <Link href="/" className={styles.brand}>vowly<span>.</span></Link>
        <Link href="/#templates">Смотреть шаблоны <span aria-hidden="true">↗</span></Link>
      </nav>
      <section className={styles.spread}>
        <div className={styles.cover}>
          <div className={styles.coverContent}>
            <p>ЛИЧНАЯ СТУДИЯ / VOWLY</p>
            <h1>У каждой свадьбы<br/>свой <em>почерк.</em></h1>
            <span>Приглашение, ответы гостей и все ваши правки остаются здесь.</span>
          </div>
          <div className={styles.mark} aria-hidden="true">V.</div>
        </div>
        <div className={styles.form}>
          <span className={styles.label}>ВАШ ПРОЕКТ</span>
          <h2>{returnTo?.startsWith("/create") ? "Продолжим?" : "Войти в студию"}</h2>
          {returnTo?.startsWith("/create") && <p className={styles.note}>Войдите или создайте аккаунт, чтобы открыть приглашение в редакторе.</p>}
          <LoginForm returnTo={returnTo} initialMode={registering ? "register" : "login"} yandexAvailable={!!(process.env.AUTH_YANDEX_ID && process.env.AUTH_YANDEX_SECRET)} />
        </div>
      </section>
      <footer className={styles.footer}><Link href="/">← На главную</Link><span>VOWLY / СВАДЕБНЫЕ ПРИГЛАШЕНИЯ</span></footer>
    </main>
  );
}
