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
  const { items, q, topic, topics, total, page, pages } = findArticles(articles, await searchParams);
  const href = (number: number) => {
    const params = new URLSearchParams();
    if (q) params.set("q", q);
    if (topic) params.set("topic", topic);
    if (number > 1) params.set("page", String(number));
    return params.size ? "/articles?" + params : "/articles";
  };
  return <div className={s.index}>
    <h1>Статьи <em>о свадьбе</em></h1>
    <form className={s.search} role="search" action="/articles" method="get" key={href(page)}>
      <label>
        <Search size={19} aria-hidden/>
        <input type="search" aria-label="Поиск по статьям" name="q" maxLength={100}
          defaultValue={q} placeholder="Например, дресс-код"/>
      </label>
      <button className={s.find} type="submit" name="topic" value={topic}>Найти</button>
      <TopicPicker topic={topic} topics={topics}/>
    </form>
    {(q || topic) && <div className={s.results}>
      <span>{total ? "Найдено: " + total : "Ничего не нашли"}</span>
      <Link href="/articles">Сбросить</Link>
    </div>}
    {!total && <p>Попробуйте другое слово или выберите «Все темы».</p>}
    <div className={s.spread}>
    {items.map(({ slug, image, intro, title, topic: category }, i) =>
      <Link prefetch={false} key={slug} href={"/articles/" + slug} className={s.feature}>
        {image && <div className={s.cover}>
          <Image src={image.src} alt={image.alt} fill sizes="(max-width:740px) 90vw, (max-width:1300px) 42vw, 536px" preload={i === 0}/>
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
      {page > 1 && <Link href={href(page - 1)}><ArrowLeft size={17}/> Назад</Link>}
      <span aria-current="page">{page} из {pages}</span>
      {page < pages && <Link href={href(page + 1)}>Далее <ArrowRight size={17}/></Link>}
    </nav>}
  </div>;
}
