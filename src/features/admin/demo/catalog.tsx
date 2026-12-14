"use client";

import { FileType2, ImagePlus, Music2, Palette, Type } from "lucide-react";
import Image from "next/image";
import { useRef, useState, type FormEvent } from "react";

import s from "../ui/workspace.module.css";
import { recordDemoAction, useDemoState } from "./state";

const tabs = [
  { id: "texts", label: "Тексты", icon: Type },
  { id: "music", label: "Музыка", icon: Music2 },
  { id: "fonts", label: "Шрифты", icon: FileType2 },
  { id: "themes", label: "Темы", icon: Palette },
  { id: "media", label: "Медиа", icon: ImagePlus },
] as const;

type Category = typeof tabs[number]["id"];
type Entry = { id: string; category: Category; title: string; value: string; active: boolean };

// Persist only a key. Even a modified local entry cannot introduce a third-party URL.
const resources = {
  music: [
    ["folk-honey", "Медовый свет"], ["folk-silver", "Серебро на снегу"], ["folk-thread", "Льняная нить"],
    ["film", "Киноплёнка"], ["garden", "В саду"], ["letter", "Письмо"],
  ],
  fonts: [
    ["cormorant", "Cormorant"], ["marck", "Marck Script"], ["caveat", "Caveat"],
    ["bad-script", "Bad Script"], ["playfair", "Playfair Display"], ["montserrat", "Montserrat"],
    ["oranienbaum", "Oranienbaum"],
  ],
  media: [
    ["porch", "На крыльце"], ["recipe", "Семейный рецепт"], ["dress", "Платье"],
    ["jacket", "Жакет"], ["scarf", "Платок"], ["blouse", "Блуза"],
  ],
} as const;

const materials: Entry[] = [
  { id: "letter", category: "texts", title: "Тёплое письмо", value: "Скоро наша семья станет чуть больше. Проведите этот день с нами!", active: true },
  { id: "toast", category: "texts", title: "За одним столом", value: "В этот вечер соберёмся у озера, чтобы сказать друг другу самые важные слова.", active: true },
  { id: "honey", category: "music", title: "Медовый свет", value: "folk-honey", active: true },
  { id: "silver", category: "music", title: "Серебро на снегу", value: "folk-silver", active: true },
  { id: "script", category: "fonts", title: "Подпись от руки", value: "marck", active: true },
  { id: "ruby", category: "themes", title: "Рябиновый вечер", value: "#982b2c", active: true },
  { id: "spruce", category: "themes", title: "Лесное озеро", value: "#294d3b", active: false },
  { id: "porch", category: "media", title: "Семейный дом", value: "porch", active: true },
];

const field = "grid min-w-0 gap-1.5 text-sm font-medium";
const input = "admin-input";
const row = "grid min-w-0 gap-3 border-b border-stone-200 py-3 last:border-0 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-center";
const actions = "flex flex-wrap items-center gap-2";
const detail = "text-sm text-stone-600";
const title = "block text-base font-semibold [overflow-wrap:anywhere]";

function text(form: FormData, key: string) {
  return String(form.get(key) ?? "").trim();
}

function put<T extends { id: string }>(list: T[], next: T) {
  return list.some(item => item.id === next.id)
    ? list.map(item => item.id === next.id ? next : item)
    : [next, ...list];
}

function EntryPreview({ entry }: { entry: Entry }) {
  const { category, value } = entry;
  if (category === "texts") return <p className={detail + " whitespace-pre-wrap [overflow-wrap:anywhere]"}>{value}</p>;
  if (category === "themes") return /^#[0-9a-f]{6}$/i.test(value) && (
    <p className="flex items-center gap-2 text-sm"><span aria-hidden="true" className="inline-block h-5 w-10 border border-stone-200" style={{ backgroundColor: value }}/>{value.toUpperCase()}</p>
  );
  const asset = resources[category]?.find(([id]) => id === value);
  if (!asset) return null;
  const [id, label] = asset;
  if (category === "music") return (
    <audio key={id} aria-label={entry.title} controls preload="none" className="mt-2 w-full max-w-sm" src={`/vowly/audio/${id}.mp3`}/>
  );
  if (category === "media") return (
    <Image unoptimized width={112} height={72} alt={label} src={`/vowly/folk/demo/${id}.svg`} className="mt-2 h-20 w-auto max-w-full object-contain"/>
  );
  return <p className="text-2xl" style={{ fontFamily: `var(--vowly-cover-font-${id})` }}>Анна и Иван</p>;
}

export function DemoCatalog() {
  const [entries, setEntries] = useDemoState("catalog", materials);
  const [category, selectCategory] = useState<Category>("texts");
  const [editing, edit] = useState<string | null>(null);
  const [message, notify] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  const visible = entries.filter(entry => entry.category === category);
  const selected = visible.find(item => item.id === editing);
  const section = tabs.find(tab => tab.id === category)!;
  function log(description: string) {
    notify(description);
    recordDemoAction(description);
  }

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const name = text(form, "title");
    const value = text(form, "value");
    if (!name || !value) return notify("Укажи название и содержимое материала.");
    if (visible.some(item => item.id !== selected?.id && item.title.toLowerCase() === name.toLowerCase())) {
      return notify("Такое название уже есть в этом разделе.");
    }
    const next = { id: selected?.id ?? crypto.randomUUID(), category, title: name, value, active: selected?.active ?? true };
    setEntries(list => put(list, next));
    log(`${section.label}: «${name}» ${selected ? "обновлено" : "добавлено"}.`);
    edit(null);
    event.currentTarget.reset();
  }

  return (
    <section className="catalog-workspace">
      <div className="catalog-workspace-nav" role="group" aria-label="Разделы каталога">
        {tabs.map(({ id, label, icon: Icon }) => (
          <button key={id} type="button" className={category === id ? "is-active" : ""} aria-pressed={category === id}
            style={{ minWidth: 0 }} onClick={() => { selectCategory(id); edit(null); notify(""); }}>
            <Icon size={16} aria-hidden="true" /><strong>{label}</strong>
          </button>
        ))}
      </div>
      <div className={s.paper}>
        <header><h2>{section.label}</h2><span className={s.folio}>{visible.filter(item => item.active).length} из {visible.length}</span></header>
        <form className="grid min-w-0 gap-3" key={category + (selected?.id ?? "")} onSubmit={save}>
          <div className="grid min-w-0 gap-3 lg:grid-cols-2">
            <label className={field}>Название
              <input ref={inputRef} className={input} name="title" defaultValue={selected?.title} maxLength={90} required />
            </label>
            {category === "texts" ? (
              <label className={field}>Текст приглашения
                <textarea className={input} name="value" defaultValue={selected?.value} maxLength={1000} rows={3} required />
              </label>
            ) : category === "themes" ? (
              <label className={field}>Акцентный цвет
                <input className={input} type="color" name="value" defaultValue={selected?.value ?? "#982b2c"} />
              </label>
            ) : (
              <label className={field}>{category === "music" ? "Мелодия" : category === "fonts" ? "Гарнитура" : "Иллюстрация"}
                <select className={input} name="value" defaultValue={selected?.value}>
                  {resources[category].map(([key, label]) => <option key={key} value={key}>{label}</option>)}
                </select>
              </label>
            )}
          </div>
          <div className={actions}>
            <button type="submit" className="admin-primary-button">{selected ? "Сохранить изменения" : "Добавить материал"}</button>
            {selected && <button className="admin-secondary-button" type="button" onClick={() => edit(null)}>Отмена</button>}
          </div>
        </form>
        <p role="status" className={detail + " mt-2 [overflow-wrap:anywhere]"}>{message}</p>
        {visible.map(entry => (
          <article className={row} key={entry.id}>
            <div className="min-w-0">
              <strong className={title}>{entry.title}</strong>
              <span className={detail}>{entry.active ? "В каталоге" : "Скрыто"}</span>
              <EntryPreview entry={entry}/>
            </div>
            <div className={actions}>
              <button type="button" className="admin-secondary-button" onClick={() => {
                edit(entry.id);
                notify("");
                requestAnimationFrame(() => inputRef.current?.focus());
              }}>Изменить</button>
              <button type="button" className="admin-secondary-button" onClick={() => {
                setEntries(list => put(list, { ...entry, active: !entry.active }));
                log(`${section.label}: «${entry.title}» ${entry.active ? "скрыто" : "возвращено в каталог"}.`);
              }}>{entry.active ? "Отключить" : "Включить"}</button>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}

const plans = ["Бесплатно", "Премиум", "VIP"];
const promos = [
  { id: "spring", code: "MAY15", description: "Весенняя коллекция", plan: "Премиум", percent: 15, expires: "", active: true },
  { id: "winter", code: "WINTER20", description: "Зимний сезон", plan: "VIP", percent: 20, expires: "", active: false },
];
const features = [
  { id: "calendar", name: "Календарь события", plan: "Бесплатно", active: true },
  { id: "guests", name: "Именные приглашения", plan: "Премиум", active: true },
  { id: "music", name: "Своя музыка", plan: "Премиум", active: true },
  { id: "crew", name: "Расписание для команды", plan: "VIP", active: true },
];

type Promo = typeof promos[number];
type Feature = typeof features[number];

function PlanOptions() {
  return plans.map(plan => <option key={plan} value={plan}>{plan}</option>);
}

function checkDiscount(form: FormData, items: Promo[]) {
  const promo = items.find(item => item.code === text(form, "code").toUpperCase());
  if (!promo) return "Такого промокода нет.";
  if (!promo.active) return "Промокод отключён.";
  const today = new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Moscow" });
  if (promo.expires && promo.expires < today) return "Срок действия промокода истёк.";
  if (promo.plan !== text(form, "plan")) return `Этот промокод только для тарифа «${promo.plan}».`;
  const total = Number(form.get("amount"));
  const rubles = new Intl.NumberFormat("ru-RU", { style: "currency", currency: "RUB", minimumFractionDigits: 0 });
  const discount = total * promo.percent / 100;
  return `Скидка ${promo.percent}%: ${rubles.format(discount)}. Итог: ${rubles.format(total - discount)}.`;
}

export function DemoCommerce() {
  const [codes, setCodes] = useDemoState("commercePromos", promos);
  const [options, setOptions] = useDemoState("commerceFeatures", features);
  const [editing, edit] = useState<string | null>(null);
  const [notice, notify] = useState("");
  const [result, setResult] = useState("");
  const [featureNotice, notifyFeature] = useState("");
  const promoRef = useRef<HTMLInputElement>(null);
  const selected = codes.find(item => item.id === editing);

  function savePromo(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const code = text(form, "code").toUpperCase();
    if (!/^[A-Z0-9_-]{3,40}$/.test(code)) return notify("Введи от 3 до 40 символов: латинские буквы, цифры, дефис или подчёркивание.");
    if (codes.some(item => item.id !== selected?.id && item.code === code)) return notify("Такой промокод уже существует.");
    const next = { id: selected?.id ?? crypto.randomUUID(), code, percent: Number(form.get("percent")), plan: text(form, "plan"),
      expires: text(form, "expires"), description: text(form, "description"), active: selected?.active ?? true };
    setCodes(list => put(list, next));
    const message = `Промокод ${code} ${selected ? "изменён" : "создан"}.`;
    recordDemoAction(message);
    notify(message);
    edit(null);
    setResult("");
    event.currentTarget.reset();
  }

  function saveFeature(item: Feature, action: string) {
    setOptions(list => put(list, item));
    const message = `${action}: «${item.name}» · ${item.plan}.`;
    recordDemoAction(message);
    notifyFeature(message);
  }

  return (
    <>
      <section className={s.paper}>
        <header><h2>Промокоды</h2></header>
        <form key={selected?.id ?? "new"} className="grid min-w-0 gap-3 sm:grid-cols-2 xl:grid-cols-3" onSubmit={savePromo}>
          <label className={field}>Промокод
            <input ref={promoRef} className={input} name="code" autoCapitalize="characters" defaultValue={selected?.code} maxLength={40} required/>
          </label>
          <label className={field}>Скидка, %
            <input className={input} name="percent" type="number" defaultValue={selected?.percent ?? 15} min={1} max={95} required/>
          </label>
          <label className={field}>Тариф промокода
            <select className={input} name="plan" defaultValue={selected?.plan ?? "Премиум"}><PlanOptions/></select>
          </label>
          <label className={field}>Действует по (МСК)
            <input className={input} type="date" name="expires" defaultValue={selected?.expires}/>
          </label>
          <label className={field}>Описание акции
            <input className={input} name="description" defaultValue={selected?.description} maxLength={160}/>
          </label>
          <div className={actions + " self-end"}>
            <button className="admin-primary-button" type="submit">{selected ? "Сохранить промокод" : "Создать промокод"}</button>
            {selected && <button className="admin-secondary-button" type="button" onClick={() => edit(null)}>Отмена</button>}
          </div>
        </form>
        <p className={detail + " mt-2 [overflow-wrap:anywhere]"} role="status">{notice}</p>
        {codes.map(item => (
          <article className={row} key={item.id}>
            <div className="min-w-0">
              <strong className={title}>{item.code}</strong>
              <p className={detail}>{item.active ? "Включён" : "Отключён"} · {item.percent}% · {item.plan}
                {item.expires && ` · по ${item.expires.split("-").reverse().join(".")}`}</p>
              <p className={detail + " [overflow-wrap:anywhere]"}>{item.description}</p>
            </div>
            <div className={actions}>
              <button className="admin-secondary-button" type="button" onClick={() => {
                edit(item.id);
                notify("");
                requestAnimationFrame(() => promoRef.current?.focus());
              }}>Изменить</button>
              <button className="admin-secondary-button" type="button" onClick={() => {
                setCodes(list => put(list, { ...item, active: !item.active }));
                const message = `Промокод ${item.code} ${item.active ? "отключён" : "включён"}.`;
                notify(message);
                recordDemoAction(message);
                setResult("");
              }}>{item.active ? "Отключить" : "Включить"}</button>
            </div>
          </article>
        ))}
        <h3 className="mt-5 text-lg font-semibold">Проверка скидки</h3>
        <p className={detail + " mb-3"}>Тестовый расчёт. Деньги не списываются, реальная скидка не применяется.</p>
        <form className="grid min-w-0 items-end gap-3 sm:grid-cols-2 xl:grid-cols-4" onChange={() => setResult("")}
          onSubmit={event => {
            event.preventDefault();
            setResult(checkDiscount(new FormData(event.currentTarget), codes));
          }}>
          <label className={field}>Код для проверки
            <input className={input} name="code" placeholder="MAY15" autoCapitalize="characters" maxLength={40} required/>
          </label>
          <label className={field}>Тестовый тариф
            <select className={input} name="plan" defaultValue="Премиум"><PlanOptions/></select>
          </label>
          <label className={field}>Сумма, ₽
            <input className={input} name="amount" type="number" min={1} max={10000000} defaultValue={2000} required/>
          </label>
          <button className="admin-primary-button" type="submit">Проверить скидку</button>
        </form>
        <p className="mt-2 text-sm font-semibold [overflow-wrap:anywhere]" role="status">{result}</p>
      </section>
      <section className={s.paper}>
        <header><h2>Функции тарифов</h2></header>
        <p className={detail + " mb-3"}>Распредели функции между тарифами. Права реальных клиентов не изменятся.</p>
        <form className="grid min-w-0 items-end gap-3 sm:grid-cols-2 lg:grid-cols-3" onSubmit={event => {
          event.preventDefault();
          const form = new FormData(event.currentTarget);
          const name = text(form, "name");
          if (!name) return notifyFeature("Укажи название функции.");
          if (options.some(item => item.name.toLowerCase() === name.toLowerCase())) return notifyFeature("Такая функция уже есть.");
          saveFeature({ id: crypto.randomUUID(), name, plan: text(form, "plan"), active: true }, "Добавлена функция");
          event.currentTarget.reset();
        }}>
          <label className={field}>Название функции<input className={input} name="name" maxLength={90} required/></label>
          <label className={field}>Тариф функции<select className={input} name="plan"><PlanOptions/></select></label>
          <button className="admin-primary-button" type="submit">Добавить функцию</button>
        </form>
        <p className={detail + " mt-2 [overflow-wrap:anywhere]"} role="status">{featureNotice}</p>
        {options.map(item => (
          <article key={item.id} className={row}>
            <div className="min-w-0">
              <strong className={title}>{item.name}</strong>
              <span className={detail}>{item.active ? "Доступно" : "Отключено"}</span>
            </div>
            <div className={actions}>
              <select aria-label={`Тариф: ${item.name}`} className={input} style={{ width: "auto" }} value={item.plan}
                onChange={event => saveFeature({ ...item, plan: event.currentTarget.value }, "Изменён тариф")}>
                <PlanOptions/>
              </select>
              <button className="admin-secondary-button" type="button"
                onClick={() => saveFeature({ ...item, active: !item.active }, item.active ? "Функция отключена" : "Функция включена")}>
                {item.active ? "Отключить" : "Включить"}
              </button>
            </div>
          </article>
        ))}
      </section>
    </>
  );
}
