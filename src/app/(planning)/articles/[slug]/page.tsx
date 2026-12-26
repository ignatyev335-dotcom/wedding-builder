import { relatedArticles } from "@/features/planning/related-articles";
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
      siteName: schema.isPartOf.name, images: schema.image ?? [] } };
}

export default async function ArticlePage(props: Props) {
  const article = await getArticle(props);
  const { schema } = articleSearch(article);
  const [next, ...more] = relatedArticles(articles, article);
  const tool = tools.find(item => item.slug === article.tool);
  return <article className={s.story}>
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(schema) }} />
    <header className={s.opening}>
      <nav aria-label="Статьи по теме">
        <Link prefetch={false} href="/articles"><ArrowLeft size={17} aria-hidden/> Все статьи</Link>
        <Link prefetch={false} href={{ pathname: "/articles", query: { topic: article.topic } }}>{article.topic}</Link>
      </nav>
      <h1>{article.title}</h1>
      <p>{article.lead}</p>
    </header>
    {article.sections.map(({ title, paragraphs, example, photo }, index) => <Fragment key={index}>
      {title && <h2>{title}</h2>}
      {paragraphs.map(text => <p key={text}>{text}</p>)}
      {example && <div className={s.sample}>
        <blockquote>{example}</blockquote>
        <Copy text={example}/>
      </div>}
      {photo && <figure className={s.photo}>
        <div className={s.cover}>
          <Image src={photo.src} alt={photo.alt} fill sizes="(max-width:756px) 90vw, 680px"/>
        </div>
        {photo.caption && <figcaption>{photo.caption}</figcaption>}
      </figure>}
    </Fragment>)}
    <div className={s.end}>
      <Link prefetch={false} href="/create">Создать приглашение <ArrowRight size={17} aria-hidden/></Link>
      {tool && <Link prefetch={false} href={"/tools/" + tool.slug}>{tool.title}</Link>}
    </div>
    {next && <Link prefetch={false} href={"/articles/" + next.slug} className={s.next}>
      <div>
        <span>Читать дальше <ArrowRight size={17} aria-hidden/></span>
        <strong>{next.title}</strong>
      </div>
      {next.image && <div className={s.cover}>
        <Image src={next.image.src} alt="" fill sizes="(max-width:520px) 24vw, 160px"/>
      </div>}
    </Link>}
    {more.length > 0 && <nav aria-label="Ещё по теме" className={s.more}>
      {more.map(item => <Link key={item.slug} prefetch={false} href={"/articles/" + item.slug}>
        {item.title}<ArrowRight size={17} aria-hidden/>
      </Link>)}
    </nav>}
  </article>;
}
