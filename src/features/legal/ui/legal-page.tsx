import { AnalyticsChoice } from "./cookie-banner";
import Link from "next/link";
import s from "./legal-page.module.css";

type LegalProps = {
  page: "privacy" | "terms";
  title: string;
  intro: string;
  sections: [id: string, heading: string, ...paragraphs: string[]][];
};

export function LegalPage({ page, title, intro, sections }: LegalProps) {
  return <main className={s.page} id="top">
    <div className={s.wrap}>
      <header>
        <Link href="/" className={s.brand}>пара зовёт.</Link>
        <Link href="/dashboard">Личный кабинет ↗</Link>
      </header>
      <nav aria-label="Документы">
        <Link href="/privacy" aria-current={page === "privacy" ? "page" : undefined}>Конфиденциальность</Link>
        <Link href="/terms" aria-current={page === "terms" ? "page" : undefined}>Условия использования</Link>
      </nav>
      <h1>{title}</h1>
      <p className={s.intro}>{intro}</p>
      <div className={s.body}>
        <aside>
          <strong>На этой странице</strong>
          {sections.map(([id, heading]) => <a key={id} href={"#" + id}>{heading}</a>)}
        </aside>
        <article>
          {sections.map(([id, heading, ...paragraphs]) => <section key={id} id={id}>
            <h2>{heading}</h2>
            {paragraphs.map(text => <p key={text}>{text}</p>)}
            {page === "privacy" && id === "cookies" && <AnalyticsChoice />}
          </section>)}
        </article>
      </div>
      <footer><Link href="/">← На главную</Link><span>Редакция от {page === "privacy" ? "20.12.2026" : "18.12.2026"}</span><a href="#top">Наверх ↑</a></footer>
    </div>
  </main>;
}
