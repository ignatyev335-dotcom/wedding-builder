"use client";

import { usePathname } from "next/navigation";
import { useEffect, useSyncExternalStore } from "react";
import { publicView } from "@/features/analytics/metrics";
import { startCounter } from "@/features/analytics/public-counter";

const key = "parazovet-analytics-v1";
const event = "parazovet:analytics-choice";

function subscribe(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener(event, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(event, callback);
  };
}

function choice() {
  try {
    const value = localStorage.getItem(key);
    return value === "yes" || value === "no" ? value : "ask";
  } catch { return "blocked"; }
}

export function CookieBanner({ templates }: { templates: string[] }) {
  const path = usePathname();
  const view = publicView(path, templates);
  const value = useSyncExternalStore(subscribe, choice, () => "pending");
  useEffect(() => {
    if (view && value === "yes") return startCounter(view);
  }, [value, view]);

  if (!view || value !== "ask") return null;
  return <aside className="cookie-banner" aria-label="Настройки cookie">
    <p>Технические cookie сохраняют доступ к проекту. Разрешить Яндекс Метрике собирать статистику витрины? <a href="/privacy#cookies">Подробнее</a></p>
    <ChoiceButtons />
  </aside>;
}

function ChoiceButtons() {
  function choose(next: string) {
    try { localStorage.setItem(key, next); }
    catch { window.alert("Браузер блокирует сохранение настроек. Аналитика не включена."); }
    window.dispatchEvent(new Event(event));
  }
  return <div className="cookie-actions">
    <button type="button" onClick={() => choose("no")}>Только нужные</button>
    <button type="button" onClick={() => choose("yes")}>Разрешить</button>
  </div>;
}

export function AnalyticsChoice() {
  const value = useSyncExternalStore(subscribe, choice, () => "pending");
  return <>
    <p role="status">{value === "yes" ? "Статистика разрешена." : "Статистика отключена."}</p>
    <ChoiceButtons />
  </>;
}
