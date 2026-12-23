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
    <header className={s.intro}>
      <h1>Подготовка <em>к свадьбе</em></h1>
      <p role="status">{status === "account" ? "Ваши расчёты и планы доступны и в личном кабинете." :
        status === "error" ? "Не удалось загрузить сохранённые результаты." :
        status === "loading" ? "Загружаем ваши планы…" :
          "Начните без регистрации. Чтобы продолжить на другом устройстве, сохраните результат в кабинете."}</p>
    </header>
    <div className={s.directory}>
      {items.map(({ slug, title, image }) => {
        const values = plans[slug]?.values ?? {};
        const result = planLabel(slug, values);
        return <Link prefetch={false} href={"/tools/" + slug} key={slug}>
          <h2>{title}</h2>
          <p>{notes[slug]}</p>
          <div className={s.art} aria-hidden style={{ backgroundImage: "url(" + image + ")" }}/>
          <span>{result || "Открыть"}{result && slug === "palette" && <b aria-hidden>{swatches(values).map((color, i) =>
            <i key={i} style={{ backgroundColor: color }}/>)}</b>}<ArrowRight aria-hidden size={18}/></span>
        </Link>;
      })}
    </div>
  </div>;
}
