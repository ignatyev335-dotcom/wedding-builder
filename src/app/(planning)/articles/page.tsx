import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { articles } from "@/features/planning/catalog";
import s from "@/features/planning/articles.module.css";

export const metadata = {
  title: "Статьи о свадьбе · Пара зовёт",
  description: "Практические советы для пары и готовые формулировки для свадебных приглашений.",
  alternates: { canonical: "https://parazovet.ru/articles" },
};

export default function ArticlesPage() {
  return <div className={s.index}>
    <h1>Статьи <em>о свадьбе</em></h1>
    <div className={s.spread}>
    {articles.map(({ slug, image, intro, title }, i) =>
      <Link prefetch={false} key={slug} href={"/articles/" + slug} className={s.feature}>
        {image && <div className={s.cover}>
          <Image src={image.src} alt={image.alt} fill sizes="(max-width:740px) 90vw, (max-width:1300px) 42vw, 536px" preload={i === 0}/>
        </div>}
        <div className={s.caption}>
          <h2>{title}</h2>
          <p>{intro}</p>
          <span>Читать статью <ArrowRight size={17} aria-hidden/></span>
        </div>
      </Link>)}
    </div>
  </div>;
}
