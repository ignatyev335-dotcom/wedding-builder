import Link from "next/link";
import Image from "next/image";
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
  const { title, intro, slug } = await getTool(props);
  return { title: title + " онлайн · Пара зовёт", description: intro,
    alternates: { canonical: "https://parazovet.ru/tools/" + slug } };
}

export default async function ToolPage(props: Props) {
  const tool = await getTool(props);
  const related = articles.find(item => item.tool === (tool.slug === "drinks" ? "budget" : tool.slug));
  return <>
    <Link prefetch={false} className={s.back} href="/tools"><ArrowLeft size={17}/> Все инструменты</Link>
    <div className={s.workbench}>
      <div>
        <h1>{tool.title}</h1><p>{tool.intro}</p>
        <Image src={tool.image} width={300} height={230} alt=""/>
      </div>
      <Planner key={tool.slug} tool={tool.slug}/>
    </div>
    {related && <Link prefetch={false} className={s.back} href={"/articles/" + related.slug}>{related.title} <ArrowRight size={18}/></Link>}
  </>;
}
