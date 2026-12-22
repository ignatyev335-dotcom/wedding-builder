"use client";

import { useEffect, useState } from "react";
import { ArrowUpRight, Calculator, ListChecks, Palette, Wine } from "lucide-react";
import { localKey, planLabel, swatches, type Plans, type Tool, type Values } from "./plan";
import s from "./shelf.module.css";

const entries = [
  ["budget", "Бюджет свадьбы", Calculator], ["drinks", "Напитки", Wine],
  ["checklist", "Чек-лист", ListChecks], ["palette", "Палитра", Palette],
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

export function PlanningShelf() {
  const { plans, status } = usePlans();
  return <aside className={s.shelf} id="planning">
    <h2>Подготовка к свадьбе</h2>
    <p>{status === "account" ? "Ваши расчёты и планы" : status === "guest" ? "Без входа доступны только на этом устройстве." :
      status === "error" ? "Не удалось загрузить результаты. Обновите страницу." : "Загружаем…"}</p>
    {entries.map(([key, title, Icon]) => {
      const values = plans[key]?.values ?? {};
      const label = planLabel(key, values);
      return <a key={key} href={"/tools/" + key}>
        <Icon size={20} aria-hidden/><span>{title}
        {label && <small>{label}{key === "palette" && swatches(values).map((color, i) => <i key={i} style={{ backgroundColor: color }}/>)}</small>}</span>
        <ArrowUpRight size={16} aria-hidden/>
      </a>;
    })}
  </aside>;
}
