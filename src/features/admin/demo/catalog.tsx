"use client";

import { Pencil, Plus } from "lucide-react";
import { useRef, useState, type FormEvent } from "react";

import { CatalogCollection, CatalogDesigns, CatalogLayout, type CatalogSection } from "../ui/catalog-layout";
import s from "../ui/catalog.module.css";
import { recordDemoAction, useDemoState } from "./state";

// Keep the catalog storage key and existing text format. Other saved kinds are
// left untouched; the simplified catalog displays only text entries.
type Entry = { id: string; category: string; title: string; value: string; active: boolean };

const materials: Entry[] = [
  { id: "letter", category: "texts", title: "Тёплое письмо", value: "Скоро наша семья станет чуть больше. Проведите этот день с нами!", active: true },
  { id: "toast", category: "texts", title: "За одним столом", value: "В этот вечер соберёмся у озера, чтобы сказать друг другу самые важные слова.", active: true },
];

function put(list: Entry[], next: Entry) {
  return list.some(item => item.id === next.id)
    ? list.map(item => item.id === next.id ? next : item)
    : [next, ...list];
}

export function DemoCatalog() {
  const [entries, setEntries] = useDemoState("catalog", materials);
  const [active, setActive] = useState<CatalogSection>("texts");
  const [editing, edit] = useState<string | null>(null);
  const [message, notify] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  const texts = entries.filter(entry => entry.category === "texts");
  const selected = texts.find(item => item.id === editing);

  function log(description: string) {
    notify(description);
    recordDemoAction(description);
  }

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const title = String(form.get("title") ?? "").trim();
    const value = String(form.get("value") ?? "").trim();
    if (!title || !value) return notify("Укажи название и текст приглашения.");
    if (texts.some(item => item.id !== selected?.id && item.title.toLowerCase() === title.toLowerCase())) {
      return notify("Текст с таким названием уже есть.");
    }
    const next = { id: selected?.id ?? crypto.randomUUID(), category: "texts", title, value, active: selected?.active ?? true };
    setEntries(list => put(list, next));
    log(`Тексты: «${title}» ${selected ? "обновлено" : "добавлено"}.`);
    edit(null);
    event.currentTarget.reset();
  }

  return <CatalogLayout active={active} onChange={setActive}>
    <div hidden={active !== "texts"}>
      <CatalogCollection id="texts" title="Тексты приглашений" description="Здесь можно попробовать добавить текст, отредактировать его и скрыть из учебного каталога.">
        <p role="status" className={s.notice}>{message}</p>
        <div className={s.columns}>
          <form key={selected?.id ?? "new"} className={s.editor} onSubmit={save}>
            <h3>{selected ? "Правка текста" : "Новый текст"}</h3>
            <label>Название
              <input ref={inputRef} name="title" defaultValue={selected?.title} maxLength={90} required />
            </label>
            <label>Текст приглашения
              <textarea name="value" defaultValue={selected?.value} maxLength={1000} rows={5} required />
            </label>
            <div className={s.actions}>
              <button type="submit" className={s.primary}>
                {selected ? <Pencil size={16} aria-hidden="true"/> : <Plus size={16} aria-hidden="true"/>}
                {selected ? "Сохранить изменения" : "Добавить материал"}
              </button>
              {selected && <button className={s.secondary} type="button" onClick={() => edit(null)}>Отмена</button>}
            </div>
          </form>
          <section className={s.library} aria-label="Список готовых текстов">
            <h3>В каталоге <span>{texts.filter(item => item.active).length} из {texts.length}</span></h3>
            {texts.length === 0 && <p className={s.empty}>Готовых текстов пока нет.</p>}
            {texts.map(entry => <article className={s.entry} key={entry.id}>
              <div className={s.entryHead}>
                <div><h4>{entry.title}</h4>
                  <span className={s.badge} data-active={entry.active}>{entry.active ? "В каталоге" : "Скрыто"}</span>
                </div>
              </div>
              <p className={s.entryText}>{entry.value}</p>
              <div className={s.actions}>
                <button type="button" className={s.secondary} onClick={() => {
                  edit(entry.id);
                  notify("");
                  requestAnimationFrame(() => inputRef.current?.focus());
                }}>Изменить</button>
                <button type="button" className={s.secondary} onClick={() => {
                  setEntries(list => put(list, { ...entry, active: !entry.active }));
                  log(`Тексты: «${entry.title}» ${entry.active ? "скрыто" : "возвращено в каталог"}.`);
                }}>{entry.active ? "Отключить" : "Включить"}</button>
              </div>
            </article>)}
          </section>
        </div>
      </CatalogCollection>
    </div>
    {active === "designs" ? <CatalogDesigns mode="demo"/> : <div id="catalog-designs" hidden/>}
  </CatalogLayout>;
}
