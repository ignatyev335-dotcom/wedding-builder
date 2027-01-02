import Link from "next/link";
import { CookieBanner } from "@/features/legal/ui/cookie-banner";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { articles, tools } from "@/features/planning/catalog";
import { Planner } from "@/features/planning/planner";
import s from "@/features/planning/planning.module.css";

type Props = { params: Promise<{ slug: string }> };
export const generateStaticParams = () => tools.map(({ slug }) => ({ slug }));

async function getTool({ params }: Props) {
  const { slug } = await params;
  return tools.find(item => item.slug === slug) ?? notFound();
}

export async function generateMetadata(props: Props) {
  const { heading, intro, slug } = await getTool(props);
  return { title: heading + " · Пара зовёт", description: intro,
    alternates: { canonical: "https://parazovet.ru/tools/" + slug } };
}

export default async function ToolPage(props: Props) {
  const tool = await getTool(props);
  const related = articles.find(item => item.tool === tool.slug);
  return <div className={s.workbench}>
    <Link prefetch={false} className={s.back} href="/tools"><ArrowLeft size={17} aria-hidden/> Все инструменты</Link>
    <h1>{tool.heading}</h1>
    <CookieBanner publication={"/tools/" + tool.slug} title={tool.heading}/>
    <Planner key={tool.slug} tool={tool.slug}/>
    {related && <Link prefetch={false} className={s.related} href={"/articles/" + related.slug}>
      <span>Статья по теме</span>
      <strong>{related.title}</strong>
      <ArrowRight size={22} aria-hidden/>
    </Link>}
  </div>;
}
