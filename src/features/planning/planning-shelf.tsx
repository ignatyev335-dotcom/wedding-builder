"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowUpRight, Calculator, ListChecks, Palette, Wine, Cake, Bus, Camera, Clock, Utensils, Armchair, CalendarDays, MapPin, LayoutGrid } from "lucide-react";
import { localKey, planLabel, swatches, type Plans, type Tool, type Values } from "./plan";
import { guestToolKeys, guestTools, planHref } from "./guest-plan";
import s from "./shelf.module.css";

const entries = [
  ["budget", "Бюджет свадьбы", Calculator], ["drinks", "Напитки", Wine],
  ["checklist", "Чек-лист", ListChecks], ["palette", "Палитра", Palette],
  ["venues", "Сравнение площадок", MapPin], ["payments", "График платежей", CalendarDays],
  ["seating", "Рассадка гостей", Armchair], ["menu", "Банкетное меню", Utensils],
  ["cake", "Свадебный торт", Cake], ["transfer", "Трансфер гостей", Bus],
  ["timeline", "Расписание дня", Clock], ["photos", "Список кадров", Camera],
] as const;

export function readDraft(tool: Tool): Values {
  const data = JSON.parse(localStorage.getItem(localKey(tool)) || "{}");
  if (!data || typeof data !== "object" || Array.isArray(data)) return {};
  return Object.fromEntries(Object.entries(data).filter(([, value]) => typeof value === "string")) as Values;
}

export function usePlans() {
  const [owner, setOwner] = useState("");
  const [plans, setPlans] = useState<Plans>({});
  const [status, setStatus] = useState<"loading" | "guest" | "account" | "error">("loading");
  useEffect(() => {
    const ctrl = new AbortController();
    async function load() {
      const res = await fetch("/api/planning", { cache: "no-store", signal: ctrl.signal });
      if (res.status === 401) {
        const drafts: Plans = {};
        for (const [tool] of entries) {
          try { drafts[tool] = { revision: 0, values: readDraft(tool) }; } catch { /* no local draft */ }
        }
        setPlans(drafts);
        setStatus("guest");
      } else {
        if (!res.ok) throw new Error();
        const data = await res.json();
        setOwner(data.owner);
        setPlans(data.plans);
        setStatus("account");
      }
    }
    void load().catch(() => { if (!ctrl.signal.aborted) setStatus("error"); });
    return () => ctrl.abort();
  }, []);
  return { plans, status, owner };
}

type Project = { id: string; accepted: number; forms: number; meals: number; drinks: number; transfer: number };

function ProjectLinks({ project }: { project: Project }) {
  const { id, accepted, forms, meals, drinks, transfer } = project;
  const hints = {
    seating: "По именам · мест: " + accepted, drinks: "Анкет с выбором: " + drinks + " из " + forms,
    menu: "Выбрали блюдо: " + meals + " из " + accepted, budget: "Гостей за столом: " + accepted,
    transfer: "Заявок: " + transfer,
  };
  return <>
    <p>{accepted ? "По ответам на это приглашение. Перед переносом вы увидите, что изменится." :
      "Пока нет подтверждений. Можно начать вручную и добавить ответы позже."}</p>
    {guestToolKeys.map(key => {
      const Icon = entries.find(([slug]) => slug === key)![2];
      return <a key={key} href={planHref(id, key)}>
        <Icon size={20} aria-hidden/><span>{guestTools[key]}{accepted > 0 && <small>{hints[key]}</small>}</span>
        <ArrowUpRight size={16} aria-hidden/>
      </a>;
    })}
  </>;
}

export function PlanningShelf({ project }: { project?: Project }) {
  const { plans, status } = usePlans();
  const started = entries.filter(([tool]) => Object.keys(plans[tool]?.values ?? {}).length);
  const visible = started.length ? started : entries.slice(0, 4);
  const general = <>
    <p>{status === "account" ? "Ваши расчёты и планы" : status === "guest" ? "Без входа доступны только на этом устройстве." :
      status === "error" ? "Не удалось загрузить результаты. Обновите страницу." : "Загружаем…"}</p>
    {visible.map(([key, title, Icon]) => {
      const values = plans[key]?.values ?? {};
      const label = planLabel(key, values);
      return <a key={key} href={"/tools/" + key}>
        <Icon size={20} aria-hidden/><span>{title}
        {label && <small>{label}{key === "palette" && swatches(values).map((color, i) => <i key={i} style={{ backgroundColor: color }}/>)}</small>}</span>
        <ArrowUpRight size={16} aria-hidden/>
      </a>;
    })}
    <Link prefetch={false} href="/tools"><LayoutGrid size={20} aria-hidden/><span>Все инструменты</span><ArrowUpRight size={16} aria-hidden/></Link>
  </>;
  return <aside className={s.shelf} id="planning">
    <h2>Подготовка к свадьбе</h2>
    {project ? <>
      <ProjectLinks project={project}/>
      <details>
        <summary>Планы без привязки к приглашению</summary>
        {general}
      </details>
    </> : general}
  </aside>;
}
