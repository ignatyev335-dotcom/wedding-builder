import { relatedArticles } from "@/features/planning/related-articles";
import { CookieBanner } from "@/features/legal/ui/cookie-banner";
import { articleSearch, jsonLd } from "@/features/search/public-search";
import { Fragment } from "react";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { articles, tools } from "@/features/planning/catalog";
import { Copy } from "@/features/planning/copy";
import s from "@/features/planning/articles.module.css";

type Props = { params: Promise<{ slug: string }> };
export const generateStaticParams = () => articles.map(({ slug }) => ({ slug }));

async function getArticle({ params }: Props) {
  const { slug } = await params;
  return articles.find(item => item.slug === slug) ?? notFound();
}

export async function generateMetadata(props: Props) {
  const article = await getArticle(props);
  const { title, intro, published } = article;
  const { canonical, schema, title: searchTitle, description } = articleSearch(article);
  return { title: searchTitle, description, alternates: { canonical },
    openGraph: { type: "article", url: canonical, title, description: intro, publishedTime: published,
      modifiedTime: article.modified, siteName: schema.isPartOf.name, images: schema.image ?? [] } };
}

type Story = typeof articles[number];
type Photo = NonNullable<Story["image"]>;

function Photograph({ photo, opening = false }: { photo: Photo; opening?: boolean }) {
  // Contact sheets yield 370 or 498 px prints. Keep these near their native size.
  const small = photo.src.includes("/frames/") || /\/\d+\.webp$/.test(photo.src);
  return <figure className={small ? s.print : s.photo}>
    <div className={s.cover}>
      <Image src={photo.src} alt={photo.alt} fill preload={opening}
        sizes={small ? "(max-width:520px) 90vw, 460px" : "(max-width:1080px) 95vw, 980px"}/>
    </div>
    {photo.caption && <figcaption>{photo.caption}</figcaption>}
  </figure>;
}

function Places() {
  return <figure className={s.places}>
    {[5, 6].map(count => <div key={count}>
      <strong>{count === 5 ? "40 гостей" : "42 гостя"}</strong>
      <div aria-hidden>{Array.from({ length: count }, (_, i) =>
        <i key={i}>{Array.from({ length: 8 }, (_, j) => <b key={j}/>)}</i>)}</div>
      <span>{count} столов по {count === 5 ? 8 : 7} человек</span>
      <small>{count * 8} порций в наборах по 8</small>
    </div>)}
    <figcaption>Светлые точки — свободные места. Если ресторан продаёт закуски наборами по восемь порций на стол, на каждом блюде останется по одной лишней.</figcaption>
  </figure>;
}

function Headline({ title }: { title: string }) {
  const split = title.indexOf(". ");
  return split < 0 ? <h1>{title}</h1> : <h1>{title.slice(0, split + 1)} <em>{title.slice(split + 2)}</em></h1>;
}

export default async function ArticlePage(props: Props) {
  const article = await getArticle(props);
  const { schema } = articleSearch(article);
  const [next, ...more] = relatedArticles(articles, article);
  const tool = tools.find(item => item.slug === article.tool);
  const opener = article.sections.find(section => section.photo)?.photo;
  const words = [article.lead, ...article.sections.flatMap(section => [...section.paragraphs, section.example])]
    .join(" ").trim().split(/\s+/).length;
  return <article className={s.story}>
    <CookieBanner publication={"/articles/" + article.slug} title={article.title}/>
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(schema) }} />
    <nav className={s.trail} aria-label="Статьи по теме">
      <Link prefetch={false} href="/articles"><ArrowLeft size={17} aria-hidden/> Все статьи</Link>
      <Link prefetch={false} href={{ pathname: "/articles", query: { topic: article.topic } }}>{article.topic}</Link>
      <span>{Math.ceil(words / 180)} мин чтения</span>
    </nav>
    <header className={s.opening}>
      <div>
        <Headline title={article.title}/>
        <p>{article.lead}</p>
      </div>
      {opener && <Photograph photo={opener} opening/>}
    </header>
    <div className={s.prose}>
      {article.sections.map(({ title, paragraphs, example, photo }, index) => <Fragment key={index}>
        {title && <h2>{title}</h2>}
        {paragraphs.map(text => <p key={text}>{text.split(/(\b(?:[01]?\d|2[0-3]):[0-5]\d\b)/).map((part, i) =>
          i % 2 ? <time key={i} dateTime={part.padStart(5, "0")}>{part}</time> : part
        )}</p>)}
        {article.slug === "dinner-guest-count" && index === 0 && <Places/>}
        {example && <div className={s.sample}>
          <blockquote>{example}</blockquote>
          <Copy text={example}/>
        </div>}
        {photo && photo !== opener && <Photograph photo={photo}/>}
      </Fragment>)}
    </div>
    <footer className={s.credit} data-journal-credit="true">
      Журнал «{schema.author.name}» · <time dateTime={article.published}>{formatDate(article.published)}</time>
      {article.modified && <> · Обновлено <time dateTime={article.modified}>{formatDate(article.modified)}</time></>}
    </footer>
    <div className={s.end}>
      <Link prefetch={false} href="/create">Создать приглашение <ArrowRight size={17} aria-hidden/></Link>
      {tool && <Link prefetch={false} href={"/tools/" + tool.slug}>{tool.title}</Link>}
    </div>
    {next && <nav aria-label="Ещё по теме" className={s.more}>
      <div className={s.heading}>Читать <em>дальше</em></div>
      <div className={s.spread}>
        {[next, ...more].map(item => <Link key={item.slug} prefetch={false} href={"/articles/" + item.slug} className={s.feature}>
          {item.image && <div className={s.cover}>
            <Image src={item.image.src} alt="" fill sizes="(max-width:600px) 40vw, (max-width:960px) 44vw, 420px"/>
          </div>}
          <div className={s.caption}>
            <small>{item.topic}</small>
            <strong>{item.title}</strong>
          </div>
        </Link>)}
      </div>
    </nav>}
  </article>;
}

function formatDate(day: string) {
  return new Date(day).toLocaleDateString("ru-RU", { timeZone: "UTC", dateStyle: "long" });
}
