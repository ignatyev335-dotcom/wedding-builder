"use client";

import { useState, type FormEvent } from "react";

import s from "../ui/workspace.module.css";
import { recordDemoAction, useDemoState } from "./state";

type Copy = { title: string; text: string; button: string };
type Example = { name: string; copy: Copy };

const screens: Example[] = [
  { name: "Главная", copy: {
    title: "Приглашение на вашу свадьбу",
    text: "Выберите оформление, добавьте любимые фотографии и соберите ответы гостей по одной ссылке.",
    button: "Создать приглашение",
  } },
  { name: "Создание", copy: {
    title: "С чего начнём?",
    text: "Укажите ваши имена и дату свадьбы. Остальное можно заполнить позже.",
    button: "Выбрать стиль",
  } },
  { name: "Конструктор", copy: {
    title: "Проверьте приглашение",
    text: "Посмотрите, как гости увидят страницу на телефоне и компьютере.",
    button: "Открыть предпросмотр",
  } },
];

// Use only the sandbox store; the preview cannot execute HTML or change production.
export function DemoProduct() {
  const [stored, save] = useDemoState<Record<string, Copy>>("demoProduct", {});
  const [drafts, setDrafts] = useState<Record<string, Copy>>({});
  const [index, setIndex] = useState(0);
  const [message, setMessage] = useState("");
  const { name, copy } = screens[index];
  const saved = stored[name] ?? copy;
  const draft = drafts[name] ?? saved;
  const dirty = saved.title !== draft.title || saved.text !== draft.text || saved.button !== draft.button;

  function edit(changes: Partial<Copy>) {
    setDrafts(current => ({ ...current, [name]: { ...draft, ...changes } }));
    setMessage("");
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!draft.title.trim() || !draft.text.trim() || !draft.button.trim()) {
      setMessage("Заполните все поля, чтобы сохранить изменения.");
      return;
    }
    if (dirty) {
      save(previous => ({ ...previous, [name]: draft }));
      recordDemoAction(`Изменён экран «${name}»`);
    }
    setMessage("Экран сохранён в демо. Сайт не изменился.");
  }

  return (
    <div className={s.bottomGrid}>
      <section className={s.paper}>
        <header><h2>Выбор экрана</h2></header>
        <form className="grid min-w-0 gap-4" onSubmit={submit}>
          <label className="visual-field min-w-0">
            <span>Экран</span>
            <select className="min-w-0" aria-label="Экран" value={index} onChange={event => {
              setIndex(Number(event.currentTarget.value));
              setMessage("");
            }}>
              {screens.map((item, i) => <option key={item.name} value={i}>{item.name}</option>)}
            </select>
          </label>
          <label className="visual-field min-w-0">
            <span>Главный заголовок</span>
            <input className="min-w-0" value={draft.title} required maxLength={150}
              onChange={event => edit({ title: event.currentTarget.value })}/>
          </label>
          <label className="visual-field min-w-0">
            <span>Подзаголовок</span>
            <textarea className="min-w-0" aria-label="Подзаголовок" value={draft.text} required rows={4} maxLength={500}
              onChange={event => edit({ text: event.currentTarget.value })}/>
          </label>
          <label className="visual-field min-w-0">
            <span>Текст кнопки</span>
            <input className="min-w-0" value={draft.button} required maxLength={60}
              onChange={event => edit({ button: event.currentTarget.value })}/>
          </label>
          <div className="flex flex-wrap gap-2">
            <button type="submit" className="admin-primary-button">Сохранить экран</button>
            {dirty && <button className="admin-secondary-button" type="button" onClick={() => edit(saved)}>Отменить правки</button>}
          </div>
          <p role="status" className="text-sm text-stone-600">{message || (dirty ? "Есть несохранённые изменения." : "")}</p>
        </form>
      </section>
      <section className={s.paper} aria-label="Предпросмотр" style={{ overflowWrap: "anywhere" }}>
        <header><span className={s.folio}>Пример экрана</span></header>
        <h2>{draft.title}</h2>
        <p className="mt-4 whitespace-pre-wrap text-sm leading-6">{draft.text}</p>
        <p className="mt-4 text-sm"><b>Кнопка:</b> {draft.button}</p>
        <p className={s.empty}>Изменения видны только в этом примере.</p>
      </section>
    </div>
  );
}
