"use client";

import { useState, type FormEvent } from "react";

import s from "../ui/workspace.module.css";
import { recordDemoAction, useDemoState } from "./state";

type Copy = { title: string; text: string; button?: string };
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

const emails: Example[] = [
  { name: "Сайт создан", copy: {
    title: "{{coupleNames}}, ваше приглашение готово",
    text: "Откройте черновик и проверьте дату и адрес. Когда всё будет готово, опубликуйте приглашение и поделитесь ссылкой с гостями.",
  } },
  { name: "Ответы гостей", copy: {
    title: "Новые ответы на приглашение",
    text: "{{coupleNames}}, вот сводка за сегодня.\n\nПодтвердили участие: {{accepted}}\nНе смогут прийти: {{declined}}",
  } },
  { name: "Напоминание", copy: {
    title: "Скоро свадьба!",
    text: "Пожалуйста, подтвердите участие до 10 августа. Так мы сможем подготовиться к встрече с каждым из вас.\n\n{{coupleNames}}",
  } },
];

function sample(text: string) {
  return text.replaceAll("{{coupleNames}}", "Варвара и Степан")
    .replaceAll("{{accepted}}", "12").replaceAll("{{declined}}", "2");
}

// Use only the sandbox store; a preview is plain text, never an iframe or executable HTML.
function CopyEditor({ kind }: { kind: "product" | "email" }) {
  const mail = kind === "email";
  const examples = mail ? emails : screens;
  const [stored, save] = useDemoState<Record<string, Copy>>(mail ? "demoEmail" : "demoProduct", {});
  const [drafts, setDrafts] = useState<Record<string, Copy>>({});
  const [index, setIndex] = useState(0);
  const [message, setMessage] = useState("");
  const { name, copy } = examples[index];
  const saved = stored[name] ?? copy;
  const draft = drafts[name] ?? saved;
  const dirty = saved.title !== draft.title || saved.text !== draft.text || saved.button !== draft.button;

  function edit(changes: Partial<Copy>) {
    setDrafts(current => ({ ...current, [name]: { ...draft, ...changes } }));
    setMessage("");
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!draft.title.trim() || !draft.text.trim() || (!mail && !draft.button?.trim())) {
      setMessage("Заполните все поля, чтобы сохранить изменения.");
      return;
    }
    if (dirty) {
      save(previous => ({ ...previous, [name]: draft }));
      recordDemoAction(mail ? `Изменён шаблон письма «${name}»` : `Изменён экран «${name}»`);
    }
    setMessage(mail ? "Шаблон сохранён в демо. Письмо не отправлено." : "Экран сохранён в демо. Сайт не изменился.");
  }

  return (
    <div className={s.bottomGrid}>
      <section className={s.paper}>
        <header><h2>{mail ? "Шаблоны писем" : "Тексты продукта"}</h2></header>
        <form className="grid min-w-0 gap-4" onSubmit={submit}>
          <label className="visual-field min-w-0">
            <span>{mail ? "Шаблон письма" : "Экран"}</span>
            <select className="min-w-0" aria-label={mail ? "Шаблон письма" : "Экран"} value={index} onChange={event => {
              setIndex(Number(event.currentTarget.value));
              setMessage("");
            }}>
              {examples.map((item, i) => <option key={item.name} value={i}>{item.name}</option>)}
            </select>
          </label>
          <label className="visual-field min-w-0">
            <span>{mail ? "Тема письма" : "Главный заголовок"}</span>
            <input className="min-w-0" value={draft.title} required maxLength={150}
              onChange={event => edit({ title: event.currentTarget.value })}/>
          </label>
          <label className="visual-field min-w-0">
            <span>{mail ? "Текст письма" : "Подзаголовок"}</span>
            <textarea className="min-w-0" aria-label={mail ? "Текст письма" : "Подзаголовок"} value={draft.text} required rows={mail ? 6 : 4} maxLength={mail ? 3000 : 500}
              onChange={event => edit({ text: event.currentTarget.value })}/>
          </label>
          {mail ? (
            <p className="text-sm text-stone-600">Для подстановки в примере: {"{{coupleNames}}"} (имена), {"{{accepted}}"} (придут), {"{{declined}}"} (отказались).</p>
          ) : (
            <label className="visual-field min-w-0">
              <span>Текст кнопки</span>
              <input className="min-w-0" value={draft.button ?? ""} required maxLength={60}
                onChange={event => edit({ button: event.currentTarget.value })}/>
            </label>
          )}
          <div className="flex flex-wrap gap-2">
            <button type="submit" className="admin-primary-button">{mail ? "Сохранить шаблон" : "Сохранить экран"}</button>
            {dirty && <button className="admin-secondary-button" type="button" onClick={() => edit(saved)}>Отменить правки</button>}
          </div>
          <p role="status" className="text-sm text-stone-600">{message || (dirty ? "Есть несохранённые изменения." : "")}</p>
        </form>
      </section>
      <section className={s.paper} aria-label="Предпросмотр" style={{ overflowWrap: "anywhere" }}>
        <header><span className={s.folio}>{mail ? "Пример письма" : "Пример экрана"}</span></header>
        <h2>{mail ? sample(draft.title) : draft.title}</h2>
        <p className="mt-4 whitespace-pre-wrap text-sm leading-6">{mail ? sample(draft.text) : draft.text}</p>
        {!mail && <p className="mt-4 text-sm"><b>Кнопка:</b> {draft.button}</p>}
        <p className={s.empty}>{mail ? "Демо без отправки писем." : "Изменения видны только в этом примере."}</p>
      </section>
    </div>
  );
}

export function DemoProduct() {
  return <CopyEditor kind="product" />;
}

export function DemoEmail() {
  return <CopyEditor kind="email" />;
}

const services = [
  { key: "telegram", name: "Telegram", hint: "Уведомления организатору", example: "В чате организатора: «Дарья придёт с гостем. Всего два места»." },
  { key: "mail", name: "Почта", hint: "Подтверждение гостю", example: "В письме Дарье: «Спасибо! Ждём вас вдвоём 4 сентября в 18:00»." },
  { key: "maps", name: "Карты", hint: "Место встречи", example: "В приглашении: «Измайловское шоссе, 73Ж». Дарья сможет построить маршрут." },
  { key: "analytics", name: "Метрика", hint: "Учёт ответов", example: "В статистике: одна отправленная анкета, два подтверждённых места." },
] as const;

export function DemoSettings() {
  const [enabled, setEnabled] = useDemoState("demoSettings", {
    telegram: false, mail: true, maps: true, analytics: false,
  });
  const [showExample, setShowExample] = useState(false);
  const selected = services.filter(service => enabled[service.key]);
  return (
    <div className={s.bottomGrid}>
      <section className={s.paper}>
        <header><h2>Сервисы</h2></header>
        <p className={s.empty}>Переключатели сохраняются в демо. Подключать аккаунты или вводить ключи не нужно.</p>
        {services.map(({ key, name, hint }) => (
          <label className="flex min-h-14 cursor-pointer items-center justify-between gap-3 border-b border-stone-200 py-2" key={key}>
            <span className={s.ledgerLabel}><strong className="text-sm">{name}</strong><small>{hint}</small></span>
            <input className="h-5 w-5 shrink-0 accent-stone-900" type="checkbox" aria-label={name}
              checked={enabled[key]} onChange={event => {
                const checked = event.currentTarget.checked;
                setEnabled(current => ({ ...current, [key]: checked }));
                recordDemoAction(`${name}: ${checked ? "включено" : "выключено"} в демо`);
              }}/>
          </label>
        ))}
        <p className={s.empty} role="status">Включено в демо: {selected.length} из {services.length}</p>
      </section>
      <section className={s.paper}>
        <header><h2>Пример ответа гостя</h2></header>
        <p className="mb-4 text-sm leading-6">Дарья ответила, что придёт вдвоём. Вот как могут отреагировать выбранные сервисы.</p>
        <button type="button" className="admin-primary-button" aria-expanded={showExample} onClick={() => setShowExample(!showExample)}>
          {showExample ? "Скрыть пример" : "Показать пример"}
        </button>
        <div aria-live="polite">
          {showExample && (selected.length ? selected.map(({ key, example }) => (
            <p key={key} className="mt-3 text-sm leading-6">{example}</p>
          )) : <p className={s.empty}>Все сервисы выключены. Выберите хотя бы один, чтобы посмотреть пример.</p>)}
        </div>
        <p className={s.empty}>Это имитация. Данные не отправляются.</p>
      </section>
    </div>
  );
}
