import Link from "next/link";
import Image from "next/image";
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
    <h1>Инструменты <em>для свадьбы</em></h1>
    <div className={s.directory}>
      {tools.map(({ slug, image, intro, title }) => <Link prefetch={false} href={"/tools/" + slug} key={slug}>
        <Image src={image} width={148} height={118} alt=""/>
        <div><h2>{title}</h2><p>{intro}</p></div>
        <ArrowUpRight aria-hidden size={27} strokeWidth={1.4}/>
      </Link>)}
    </div>
  </>;
}
