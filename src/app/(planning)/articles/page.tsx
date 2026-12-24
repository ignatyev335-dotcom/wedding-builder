import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, ArrowRight, Search } from "lucide-react";
import { articleCanonical, findArticles, type Filters } from "@/features/planning/article-search";
import { articles } from "@/features/planning/catalog";
import { TopicPicker } from "@/features/planning/topic-picker";
import s from "@/features/planning/articles.module.css";

type PageProps = { searchParams: Promise<Filters> };

export async function generateMetadata({ searchParams }: PageProps) {
  return {
    title: "Статьи о свадьбе · Пара зовёт",
    description: "Статьи о подготовке к свадьбе, гостях, программе вечера, свадебных традициях и стиле.",
    alternates: { canonical: articleCanonical(articles.length, await searchParams) },
  };
}

export default async function ArticlesPage({ searchParams }: PageProps) {
  const { items, q, topic, topics, total, page, pages, pageLinks } = findArticles(articles, await searchParams);
  return <div className={s.index}>
    <header className={s.mast}>
      <h1>Статьи <em>о свадьбе</em></h1>
      <form className={s.search} role="search" action="/articles" method="get" key={pageLinks[page - 1]?.href ?? JSON.stringify([q, topic])}>
        <label>
          <Search size={20} aria-hidden/>
          <input type="search" aria-label="Поиск по статьям" name="q" maxLength={100}
            defaultValue={q} placeholder="Например, дресс-код"/>
        </label>
        <button className={s.find} type="submit" name="topic" value={topic}>Найти</button>
        <TopicPicker topic={topic} topics={topics}/>
      </form>
    </header>
    {(q || topic) && <div className={s.results} role="status">
      <span>{total ? "Найдено: " + total : "Ничего не нашли"}</span>
      <Link href="/articles">Сбросить фильтры</Link>
    </div>}
    {!total && <p className={s.empty}>Попробуйте другое слово или выберите «Все темы».</p>}
    <div className={s.spread}>
    {items.map(({ slug, image, intro, title, topic: category }, i) =>
      <Link prefetch={false} key={slug} href={"/articles/" + slug} className={s.feature}>
        {image && <div className={s.cover}>
          <Image src={image.src} alt={image.alt} fill sizes="(max-width:740px) 90vw, (max-width:1466px) 44vw, 640px" preload={i === 0}/>
        </div>}
        <div className={s.caption}>
          <small>{category}</small>
          <h2>{title}</h2>
          <p>{intro}</p>
          <span>Читать статью <ArrowRight size={17} aria-hidden/></span>
        </div>
      </Link>)}
    </div>
    {pages > 1 && <nav aria-label="Страницы статей" className={s.pager}>
      {page > 1 && <Link rel="prev" href={pageLinks[page - 2].href}><ArrowLeft size={17} aria-hidden/> Назад</Link>}
      <span>{page} из {pages}</span>
      {page < pages && <Link rel="next" href={pageLinks[page].href}>Далее <ArrowRight size={17} aria-hidden/></Link>}
      <details className={s.jump}>
        <summary>Перейти к странице</summary>
        <div>
          {pageLinks.map(({ number, href }) => number === page
            ? <strong key={number} aria-current="page">{number}</strong>
            : <Link key={number} href={href} prefetch={false} aria-label={"Страница " + number}>{number}</Link>)}
        </div>
      </details>
    </nav>}
  </div>;
}
