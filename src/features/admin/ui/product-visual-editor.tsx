"use client";

import { useEffect, useState } from "react";
import type { ProductVisualConfig } from "@/features/platform-visual/config";
import s from "./workspace.module.css";

const screens = {
  landing: { label: "Главная", fields: [
    ["badge", "Над заголовком", "Онлайн-конструктор", 120],
    ["title", "Главный заголовок", "Свадебные приглашения", 180],
    ["subtitle", "Описание", "Ваше фото, любимая песня и все детали свадьбы на одной странице.", 500],
    ["primaryCta", "Основная кнопка", "Создать приглашение", 80],
    ["secondaryCta", "Вторая кнопка", "Смотреть пример", 80],
  ] },
  quiz: { label: "Создание", fields: [
    ["badge", "Над заголовком", "Новое приглашение", 120],
    ["stepOneTitle", "Заголовок", "Ваша свадьба", 160],
    ["stepOneDescription", "Описание", "Введите имена, дату и время. Дальше выберете оформление и добавите фото.", 500],
    ["finalTitle", "Под формой", "Без заголовка", 160],
    ["finalDescription", "Подсказка", "Гости увидят приглашение только после публикации.", 500],
  ] },
  constructor: { label: "Конструктор", fields: [
    ["previewButtonText", "Кнопка просмотра", "Просмотр", 80],
    ["publishButtonText", "Кнопка публикации", "Опубликовать приглашение", 80],
  ] },
} as const;
type Screen = keyof typeof screens;

export function ProductVisualEditor({ initialConfig, defaults }: {
  initialConfig: ProductVisualConfig; defaults: ProductVisualConfig;
}) {
  const [active, select] = useState<Screen>("landing");
  const [saved, setSaved] = useState(initialConfig);
  const [draft, setDraft] = useState(initialConfig);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const fields = screens[active].fields;
  const values = draft[active] as Record<string, unknown>;
  const original = defaults[active] as Record<string, unknown>;
  const before = saved[active] as Record<string, unknown>;
  function effective(source:Record<string, unknown>, key:string, fallback:string) {
    const value = String(source[key] ?? "").trim();
    return !value || value === original[key] ? fallback : value;
  }
  const changed = fields.filter(([key,,fallback]) => effective(values,key,fallback) !== effective(before,key,fallback));
  const dirty = changed.length > 0;
  useEffect(() => {
    if (!dirty) return;
    function leave(event: BeforeUnloadEvent) { event.preventDefault(); event.returnValue = true; }
    function navigate(event: MouseEvent) {
      if (!(event.target instanceof Element) || event.ctrlKey || event.metaKey || event.shiftKey) return;
      const link = event.target.closest("a");
      if (link && !link.target && !window.confirm("Выйти без сохранения правок?")) {
        event.preventDefault();
        event.stopPropagation();
      }
    }
    window.addEventListener("beforeunload", leave);
    document.addEventListener("click", navigate, true);
    return () => {
      window.removeEventListener("beforeunload", leave);
      document.removeEventListener("click", navigate, true);
    };
  }, [dirty]);

  async function save() {
    setBusy(true);
    setNotice("");
    try {
      const changes = Object.fromEntries(fields.map(([key]) => [key, values[key] === original[key] ? "" : values[key]]));
      const response = await fetch("/api/admin/product-visual-config", {
        method: "PATCH", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ screen: active, changes }),
      });
      if (!response.ok) throw new Error();
      const { config } = await response.json();
      setSaved(config);
      setDraft(config);
      setNotice("Изменения опубликованы.");
    } catch { setNotice("Не удалось сохранить. Проверьте подключение и повторите попытку."); }
    finally { setBusy(false); }
  }
  return <section className={s.paper}>
    <nav className={s.screenTabs} aria-label="Экраны продукта">
      {(Object.keys(screens) as Screen[]).map(id => <button key={id} type="button" disabled={busy}
        aria-pressed={id === active} onClick={() => {
          if (id === active || (dirty && !window.confirm("Отменить несохранённые изменения?"))) return;
          select(id); setDraft(saved); setNotice("");
        }}>{screens[id].label}</button>)}
    </nav>
    <div className={s.textGrid}>
    <form className={s.loginForm} onSubmit={event => {event.preventDefault(); if (!busy && dirty) void save();}}>
      <p>Оставьте поле пустым, чтобы вернуть исходный текст.</p>
      {fields.map(([key, label, placeholder, maxLength]) => {
        const Input = maxLength > 120 ? "textarea" : "input";
        return <label key={key}>{label}
          <Input disabled={busy} maxLength={maxLength} placeholder={placeholder}
            value={values[key] === original[key] ? "" : String(values[key] ?? "")}
            onChange={event => {
              setNotice("");
              setDraft({...draft, [active]: {...draft[active], [key]:event.target.value}});
            }} />
        </label>;
      })}
      <div className={s.saveActions}>
        <button type="submit" disabled={!dirty || busy}>{busy ? "Сохраняем…" : "Применить на сайте"}</button>
        {dirty && <button type="button" disabled={busy} onClick={() => {setDraft(saved);setNotice("");}}>Отменить правки</button>}
      </div>
      {notice && <p role="status">{notice}</p>}
    </form>
    <aside className={s.proof} aria-label="Сравнение текстов">
      <h2>{dirty ? "После сохранения" : "Сейчас на сайте"}</h2>
      {(dirty ? changed : fields).map(([key,label,fallback]) => <div key={key}>
        <small>{label}</small>
        {dirty && <del>{effective(before,key,fallback)}</del>}
        <p>{effective(values,key,fallback)}</p>
      </div>)}
    </aside>
    </div>
  </section>;
}
