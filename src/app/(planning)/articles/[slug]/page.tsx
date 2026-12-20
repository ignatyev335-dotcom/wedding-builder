import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { articles, tools } from "@/features/planning/catalog";
import { Copy } from "@/features/planning/copy";
import s from "@/features/planning/planning.module.css";

type Props = { params: Promise<{ slug: string }> };
export const generateStaticParams = () => articles.map(({ slug }) => ({ slug }));

async function getArticle({ params }: Props) {
  const { slug } = await params;
  return articles.find(item => item.slug === slug) ?? notFound();
}

export async function generateMetadata(props: Props) {
  const { title, intro, slug, image } = await getArticle(props);
  const canonical = "https://parazovet.ru/articles/" + slug;
  return { title: title + " · Пара зовёт", description: intro, alternates: { canonical },
    openGraph: { type: "article", url: canonical, title, description: intro, images: ["https://parazovet.ru" + image] } };
}

export default async function ArticlePage(props: Props) {
  const article = await getArticle(props);
  return <>
    <Link prefetch={false} className={s.back} href="/articles"><ArrowLeft size={17}/> Все статьи</Link>
    <article className={s.story}>
      <div className={s.photo}><Image src={article.image} alt="" fill sizes="(max-width:740px) 95vw, 38vw"/></div>
      <div>
        <span className={s.label}>{article.category}</span>
        <h1>{article.title}</h1>
        <p>{article.intro}</p>
        {article.sections.map(({ title, text, example }) => <section key={title}>
          <h2>{title}</h2><p>{text}</p>
          {example && <blockquote>{example}<Copy text={example}/></blockquote>}
        </section>)}
        <Link prefetch={false} className={s.action} href={"/tools/" + article.tool}>
          {tools.find(item => item.slug === article.tool)?.title} <ArrowRight size={18}/>
        </Link>
        {article.tool === "budget" && <Link prefetch={false} className={s.back} href="/tools/drinks">Рассчитать напитки <ArrowRight size={17}/></Link>}
      </div>
    </article>
  </>;
}
