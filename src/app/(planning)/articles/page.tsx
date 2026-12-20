import Link from "next/link";
import Image from "next/image";
import { ArrowUpRight } from "lucide-react";
import { articles } from "@/features/planning/catalog";
import s from "@/features/planning/planning.module.css";

export const metadata = {
  title: "Статьи о подготовке к свадьбе · Пара зовёт",
  description: "Дресс-код с примерами для приглашения, смета банкета и последние приготовления перед свадьбой.",
  alternates: { canonical: "https://parazovet.ru/articles" },
};

export default function ArticlesPage() {
  return <>
    <h1>Статьи <em>о свадьбе</em></h1>
    <div className={s.articles}>
      {articles.map(({ slug, image, category, intro, title }) =>
        <Link prefetch={false} key={slug} href={"/articles/" + slug}>
          <div className={s.photo}><Image src={image} alt="" fill sizes="(max-width:740px) 95vw, 46vw"/></div>
          <div>
            <span className={s.label}>{category}</span>
            <h2>{title}</h2>
            <p>{intro}</p>
            <span className={s.read}>Читать <ArrowUpRight size={18}/></span>
          </div>
        </Link>)}
    </div>
  </>;
}
