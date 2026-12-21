import Link from "next/link";
import { ToolArt, hints } from "@/features/planning/tool-art";
import { ArrowUpRight } from "lucide-react";
import { tools } from "@/features/planning/catalog";
import s from "@/features/planning/planning.module.css";

export const metadata = {
  title: "Инструменты для подготовки к свадьбе · Пара зовёт",
  description: "Рассчитайте бюджет и напитки для банкета, составьте чек-лист дел и подберите палитру свадьбы без регистрации.",
  alternates: { canonical: "https://parazovet.ru/tools" },
};

export default function ToolsPage() {
  return <>
    <h1 className={s.toolsTitle}>Инструменты для свадьбы</h1>
    <div className={s.directory}>
      {tools.map(({ slug, title }) => <Link prefetch={false} href={"/tools/" + slug} key={slug}>
        <ToolArt slug={slug}/>
        <div><h2>{title}</h2><p>{hints[slug][0]}</p>
          <span>{hints[slug][1]} <ArrowUpRight aria-hidden size={18}/></span></div>

      </Link>)}
    </div>
  </>;
}
