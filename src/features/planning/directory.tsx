"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import type { tools } from "./catalog";
import { usePlans } from "./planning-shelf";
import { planLabel, swatches } from "./plan";
import s from "./planning.module.css";

const notes = {
  budget: "Смета, предоплаты и стоимость на гостя",
  drinks: "Список покупок в бутылках, литрах и рублях",
  checklist: "Дела и сроки от даты вашей свадьбы",
  palette: "Цвета дресс-кода и открытка для гостей",
};

export function Directory({ items }: { items: typeof tools }) {
  const { plans, status } = usePlans();
  return <div className={s.collection}>
    <h1>Подготовка к свадьбе</h1>
    <p>{status === "account" ? "Сохранённые результаты доступны и в личном кабинете." :
      status === "error" ? "Не удалось загрузить сохранённые результаты." :
        "Начните без регистрации. Чтобы продолжить с другого устройства, сохраните результат в личном кабинете."}</p>
    <div className={s.directory}>
      {items.map(({ slug, title, image }) => {
        const values = plans[slug]?.values ?? {};
        const result = planLabel(slug, values);
        return <Link prefetch={false} href={"/tools/" + slug} key={slug}>
          <div className={s.art} style={{ backgroundImage: "url(" + image + ")" }}/>
          <div><h2>{title}</h2><p>{notes[slug]}</p>
          <span>{result || "Открыть"}{result && slug === "palette" && <b>{swatches(values).map((color, i) =>
            <i key={i} style={{ backgroundColor: color }}/>)}</b>}<ArrowRight aria-hidden size={17}/></span></div>
        </Link>;
      })}
    </div>
  </div>;
}
