import Image from "next/image";
import { CookieBanner } from "@/features/legal/ui/cookie-banner";
import Link from "next/link";
import { ArrowLeft, ArrowRight, Search } from "lucide-react";
import { journalSearch, findArticles, type Filters } from "@/features/planning/article-search";
import { articles } from "@/features/planning/catalog";
import { TopicPicker } from "@/features/planning/topic-picker";
import s from "@/features/planning/articles.module.css";

type PageProps = { searchParams: Promise<Filters> };

// The same order feeds pagination, search and page descriptions.
const front = [
  "svadba-vdvoem", "bumazhnaya-svadba", "first-dress-appointment", "devichnik-doma-pasta",
  "menyu-ot-zakuski-do-torta", "dinner-guest-count", "uzhin-pered-vyborom-restorana", "bolshoi-tort-v-odin-yarus",
  "tolko-na-rospis", "otvetim-za-dvoih", "che-imya-vperedi", "sitcevaya-svadba",
];
const rank = new Map(front.map((slug, index) => [slug, index]));
const journal = [...articles].sort((a, b) => (rank.get(a.slug) ?? front.length) - (rank.get(b.slug) ?? front.length));

function StoryLink({ item, large, first }: { item: typeof articles[number]; large?: boolean; first?: boolean }) {
  const { slug, title, image, intro, topic } = item;
  const cover = large && slug === "svadba-vdvoem";
  return <Link prefetch={false} href={"/articles/" + slug} className={large ? s.mainStory : s.feature}>
    {image && <div className={s.cover}>
      <Image src={image.src} alt={image.alt} fill preload={first}
        sizes={large ? "(max-width:760px) 100vw, (max-width:1466px) 56vw, 810px"
          : "(max-width:600px) 90vw, (max-width:960px) 44vw, (max-width:1466px) 29vw, 420px"}/>
    </div>}
    <div className={s.caption}>
      {cover && <svg className={s.ribbon} viewBox="0 0 120 50" fill="none" stroke="currentColor"
        strokeWidth="1.45" strokeLinecap="round" aria-hidden>
        <path d="M3 42C31 51 35 20 60 21C42 5 15 0 22 14C28 25 52 24 61 19C73 9 98 -4 96 10C94 20 70 26 59 20C76 18 82 48 116 38"/>
        <path d="M57 18Q62 14 64 21Q61 25 57 22Z"/>
      </svg>}
      <small>{cover ? "На обложке" : topic}</small>
      <h2>{cover ? <>Свадьба <em>вдвоём</em></> : title}</h2>
      <p>{cover ? "В четыре за вами зайдёт муж. Первое свидание после загса и восемь свободных часов до ужина." : intro}</p>
      {large && <span>{cover ? "Читать историю" : "Читать статью"} <ArrowRight size={20} aria-hidden/></span>}
    </div>
  </Link>;
}

function Edition({ items }: { items: typeof articles }) {
  return <>
    <StoryLink item={items[0]} large first/>
    <h2 className={s.heading}>Выбор <em>редакции</em></h2>
    <div className={s.spread}>
      {items.slice(1, 4).map(item => <StoryLink key={item.slug} item={item}/>)}
    </div>
    <section className={s.supper}>
      <h2 className={s.heading}>За одним <em>столом</em></h2>
      <div>
        <StoryLink item={items[4]} large/>
        <div className={s.column}>
          {items.slice(5, 8).map(item => <StoryLink key={item.slug} item={item}/>)}
        </div>
      </div>
    </section>
    <h2 className={s.heading}>Между <em>близкими</em></h2>
    <div className={s.notes}>
      {items.slice(8).map(item => <StoryLink key={item.slug} item={item}/>)}
    </div>
  </>;
}

export async function generateMetadata({ searchParams }: PageProps) {
  const { title, description, canonical } = journalSearch(journal, await searchParams);
  return { title, description, alternates: { canonical } };
}

export default async function ArticlesPage({ searchParams }: PageProps) {
  const { items, q, topic, topics, total, page, pages, pageLinks } = findArticles(journal, await searchParams);
  return <div className={s.index}>
    <header className={s.mast}>
      <h1><Link href="/articles">Журнал</Link></h1>
      <form className={s.search} role="search" action="/articles" method="get" key={pageLinks[page - 1]?.href ?? JSON.stringify([q, topic])}>
        <div className={s.field}>
          <input type="search" aria-label="Поиск по статьям" name="q" maxLength={100}
            defaultValue={q} placeholder="Поиск по журналу"/>
          <button className={s.find} type="submit" name="topic" value={topic} aria-label="Найти"><Search size={20} aria-hidden/></button>
        </div>
        <TopicPicker topic={topic} topics={topics}/>
        <div className={s.topics}>
          {["Стиль", "Гости", "Приглашения", "Банкет", "История и обычаи"].map(name =>
            <button type="submit" key={name} name="topic" value={name} aria-pressed={name === topic}>{name}</button>)}
        </div>
      </form>
    </header>
    {!q && !topic && <CookieBanner publication="/articles" title="Журнал"/>}
    {(q || topic) && <div className={s.results} role="status">
      <span>{total ? "Найдено: " + total : "Ничего не нашли"}</span>
      <Link href="/articles">Сбросить фильтры</Link>
    </div>}
    {!total && <p className={s.empty}>Попробуйте другое слово или выберите «Все темы».</p>}
    {!q && !topic && page === 1 && items.every((item, i) => item.slug === front[i]) && items.length === front.length
      ? <Edition items={items}/>
      : <div className={s.spread}>
        {items.map((item, i) => <StoryLink key={item.slug} item={item} first={i === 0}/>)}
      </div>}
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
