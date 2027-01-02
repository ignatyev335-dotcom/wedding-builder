"use client";

import { useState } from "react";
import { CookieBanner } from "@/features/legal/ui/cookie-banner";
import { ArrowRight } from "lucide-react";
import type { tools } from "./catalog";
import { usePlans } from "./planning-shelf";
import { planLabel, swatches } from "./plan";
import s from "./planning.module.css";

const categories = ["Все", "Подготовка", "Расходы", "Банкет", "День свадьбы"];

export function Directory({ items }: { items: typeof tools }) {
  const { plans, status } = usePlans();
  const [filter, setFilter] = useState("Все");
  const started = items.filter(item => Object.keys(plans[item.slug]?.values ?? {}).length);
  const visible = filter === "Начатые" ? started : items.filter(item => filter === "Все" || item.group === filter);
  return <div className={s.collection}>
    <header className={s.intro}>
      <h1>Подготовка <em>к свадьбе</em></h1>
      <p role="status">{status === "account" ? "Ваши расчёты и планы доступны и в личном кабинете." :
        status === "error" ? "Не удалось загрузить сохранённые результаты." :
        status === "loading" ? "Загружаем ваши планы…" :
          "Начните без регистрации. Чтобы продолжить на другом устройстве, сохраните результат в кабинете."}</p>
    </header>
    <div className={s.filters} role="group" aria-label="Задачи">
      {[...categories, ...(started.length ? ["Начатые"] : [])].map(name =>
        <button key={name} type="button" aria-pressed={filter === name} onClick={() => setFilter(name)}>
          {name}{name === "Начатые" && " (" + started.length + ")"}
        </button>)}
    </div>
    <CookieBanner publication="/tools" title="Инструменты для подготовки к свадьбе"/>
    <div className={s.directory}>
      {visible.map(({ slug, title, image, note }) => {
        const values = plans[slug]?.values ?? {};
        const result = planLabel(slug, values);
        // A separate document lets the browser protect unsaved edits on Back.
        return <a href={"/tools/" + slug} key={slug}>
          <h2>{title}</h2>
          <p>{note}</p>
          <div className={s.art} aria-hidden style={{ backgroundImage: "url(" + image + ")" }}/>
          <span>{result || "Открыть"}{result && slug === "palette" && <b aria-hidden>{swatches(values).map((color, i) =>
            <i key={i} style={{ backgroundColor: color }}/>)}</b>}<ArrowRight aria-hidden size={18}/></span>
        </a>;
      })}
    </div>
  </div>;
}
