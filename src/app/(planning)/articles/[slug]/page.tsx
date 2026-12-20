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
  const { title, intro, slug, image, published } = await getArticle(props);
  const canonical = "https://parazovet.ru/articles/" + slug;
  return { title: title + " · Пара зовёт", description: intro, alternates: { canonical },
    openGraph: { type: "article", url: canonical, title, description: intro, publishedTime: published,
      images: image ? ["https://parazovet.ru" + image.src] : [] } };
}

export default async function ArticlePage(props: Props) {
  const article = await getArticle(props);
  const next = articles.find(item => item.slug !== article.slug);
  const tool = tools.find(item => item.slug === article.tool);
  return <article className={s.story}>
    <Link prefetch={false} className={s.back} href="/articles"><ArrowLeft size={16}/> Все статьи</Link>
    <h1>{article.title}</h1>
    <p className={s.lead}>{article.lead}</p>
    {article.sections.map(({ title, paragraphs, example, photo, sources }) => <section key={title}>
      <h2>{title}</h2>
      {paragraphs.map(text => <p key={text}>{text}</p>)}
      {sources && <ul aria-label="Источники" className={s.sources}>
        {sources.map(({ label, href }) => <li key={href}><a href={href}>{label}</a></li>)}
      </ul>}
      {example && <div className={s.sample}>
        <blockquote>{example}</blockquote>
        <Copy text={example}/>
      </div>}
      {photo && <figure className={s.photo}>
        <div className={s.cover}>
          <Image src={photo.src} alt={photo.alt} fill sizes="(max-width:740px) 90vw, 666px"/>
        </div>
        <figcaption>{photo.caption}</figcaption>
      </figure>}
    </section>)}
    <div className={s.end}>
      <Link prefetch={false} href="/create">Создать приглашение <ArrowRight size={17}/></Link>
      {tool && <Link prefetch={false} href={"/tools/" + tool.slug}>{tool.title}</Link>}
    </div>
    {next && <Link prefetch={false} href={"/articles/" + next.slug} className={s.next}>
      <span>Читать дальше <ArrowRight size={17} aria-hidden/></span>
      <strong>{next.title}</strong>
    </Link>}
  </article>;
}
