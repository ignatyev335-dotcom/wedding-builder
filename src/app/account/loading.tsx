import Link from "next/link";

import { Wordmark } from "@/features/landing/site-header";
import shell from "../dashboard/dashboard-shell.module.css";

export default function AccountLoading() {
  return (
    <main className={shell.page} aria-busy="true">
      <header className={shell.mast}>
        <Link href="/" className={shell.wordmark} aria-label="Пара зовёт, на главную"><Wordmark /></Link>
      </header>
      <div className={shell.heading}>
        <div>
          <h1>Личный <i>кабинет</i></h1>
          <p className={shell.kicker} role="status">Загружаем ваши приглашения…</p>
        </div>
      </div>
    </main>
  );
}
