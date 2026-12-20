"use client";

import { useEffect, useState } from "react";
import { Download, Plus, X } from "lucide-react";
import type { tools } from "./catalog";
import { bottles, budget, quantity } from "./math";
import { Copy } from "./copy";
import s from "./planning.module.css";

type Values = Record<string, string>;
type Form = { values: Values; update: (patch: Values) => void };
type Tool = typeof tools[number]["slug"];

export function Planner({ tool }: { tool: Tool }) {
  const key = "parazovet:planning:v1:" + tool;
  const [values, setValues] = useState<Values>({});
  const [storage, setStorage] = useState<"loading" | "ready" | "blocked">("loading");
  const [confirm, setConfirm] = useState(false);

  useEffect(() => {
    function restore() {
      try {
        const data = JSON.parse(localStorage.getItem(key) ?? "{}");
        if (data && typeof data === "object" && !Array.isArray(data)) {
          setValues(Object.fromEntries(Object.entries(data).filter(([, v]) => typeof v === "string")) as Values);
        }
        setStorage("ready");
      } catch {
        setStorage("blocked");
      }
    }
    restore();
  }, [key]);

  function save(next: Values) {
    setValues(next);
    setConfirm(false);
    try {
      if (Object.keys(next).length) localStorage.setItem(key, JSON.stringify(next));
      else localStorage.removeItem(key);
      setStorage("ready");
    } catch {
      setStorage("blocked");
    }
  }

  const Widget = { budget: Estimate, drinks: Drinks, checklist: Checklist, palette: Palette }[tool];
  return <div className={s.sheet}>
    <fieldset disabled={storage === "loading"}>
      <Widget values={values} update={patch => save({ ...values, ...patch })}/>
    </fieldset>
    <div className={s.storage}>
      <span>{storage === "blocked" ? "Сохранение недоступно. Скопируйте результат до закрытия страницы." :
        "Изменения сохраняются только в этом браузере."}</span>
      {confirm ? <div>
        <button onClick={() => save({})}>Сбросить всё</button>
        <button onClick={() => setConfirm(false)}>Отмена</button>
      </div> : <button onClick={() => setConfirm(true)}>Сбросить</button>}
    </div>
  </div>;
}

function Amount({ label, value, onChange, max = 99999999 }: {
  label: string; value: string; onChange: (value: string) => void; max?: number;
}) {
  const [warn, setWarn] = useState(false);
  return <label className={s.amount}>{label}
    <input type="text" inputMode="numeric" value={value} placeholder="0" onChange={event => {
      const input = event.target.value.replace(/\s/g, "");
      const valid = quantity(input, max) !== null;
      setWarn(!valid);
      if (valid) onChange(input);
    }} onBlur={() => setWarn(false)}/>
    {warn && <small role="alert">Введите целое число от 0 до {max}</small>}
  </label>;
}

const rub = (value: number) => value.toLocaleString("ru-RU") + " ₽";
const costs = ["Аренда площадки", "Фото и видео", "Ведущий и музыка", "Декор и цветы", "Образы пары", "Транспорт", "Прочие расходы"];

function Estimate({ values, update }: Form) {
  const fields = ["Бюджет, ₽", "Гостей за столом", "Меню на гостя, ₽", ...costs];
  const amounts = fields.map((_, i) => Number(values[i]) || 0);
  const [limit, guests, menu, ...extras] = amounts;
  const { total, balance } = budget(limit, guests, menu, extras);
  const result = limit ? (balance < 0 ? "Сверх бюджета: " : "Остаток: ") + rub(Math.abs(balance)) : "";
  const summary = ["Смета свадьбы", "Банкет: " + guests + " × " + rub(menu) + " = " + rub(guests * menu),
    ...costs.map((title, i) => title + ": " + rub(extras[i])).filter((_, i) => extras[i]),
    "Всего: " + rub(total), result].join("\n");
  return <>
    <div className={s.summary} aria-live="polite">
      <span>Всего расходов</span><strong>{rub(total)}</strong>
      <span>Банкет: {rub(guests * menu)}</span>
      {result && <b>{result}</b>}
    </div>
    <div className={s.grid}>
      {fields.map((label, i) => <Amount key={label} label={i > 2 ? label + ", ₽" : label}
        value={values[i] ?? ""} max={i === 1 ? 10000 : undefined} onChange={v => update({ [i]: v })}/>)}
    </div>
    <Copy text={summary} label="Скопировать смету"/>
  </>;
}

const drinks = [
  ["Вода", 250, 500], ["Сок или лимонад", 200, 1000], ["Игристое", 125, 750],
  ["Вино", 150, 750], ["Крепкие напитки", 50, 500],
] as const;

function Drinks({ values, update }: Form) {
  const rows = drinks.map(([name, ml, capacity], i) => {
    const amounts = ["", "", String(ml), String(capacity)].map((fallback, j) => values[i + ":" + j] ?? fallback);
    const [people, servings, size, volume] = amounts.map(Number);
    return { name, amounts, count: bottles(people, servings, size, volume), volume };
  });
  const result = rows.filter(row => row.count).map(row => row.name + ": " + row.count + " шт. по " + row.volume + " мл");
  return <>
    <p>Укажите, сколько человек выбрали каждый напиток и сколько порций на человека вы заказываете. Для алкоголя учитывайте только совершеннолетних. Объёмы можно изменить.</p>
    {rows.map(({ name, amounts, count }, i) => <section key={name}>
      <h2>{name} <small>{count === null ? "Уточните объёмы" : count + " бут."}</small></h2>
      <div className={s.grid}>
        {["Человек", "Порций на одного", "Порция, мл", "Бутылка, мл"].map((label, j) =>
          <Amount label={label} key={label} value={amounts[j]} max={j === 1 ? 100 : 10000}
            onChange={v => update({ [i + ":" + j]: v })}/>)}
      </div>
    </section>)}
    <div className={s.summary} aria-live="polite">
      <span>Список покупок</span>
      {result.length ? result.map(line => <b key={line}>{line}</b>) : "Добавьте порции для расчёта"}
    </div>
    {result.length > 0 && !rows.some(row => row.count === null) && <Copy text={result.join("\n")} label="Скопировать список"/>}
  </>;
}

const stages = [
  ["В начале", "Согласовать бюджет", "Выбрать дату", "Составить список гостей", "Забронировать площадку"],
  ["До приглашений", "Выбрать фотографа и ведущего", "Продумать программу дня", "Определиться с дресс-кодом", "Отправить приглашения"],
  ["За неделю", "Проверить ответы гостей", "Подтвердить меню и рассадку", "Отправить маршрут и время трансфера"],
  ["Накануне", "Собрать документы и кольца", "Передать контакты координатору", "Договориться, кто заберёт вещи"],
];

function Checklist({ values, update }: Form) {
  const [task, setTask] = useState("");
  const custom = Object.keys(values).filter(id => id.startsWith("item:") && values[id]);
  const groups = [...stages.map(([title, ...items]) => ({ title, items: items.map(label => ({ id: label, label })) })),
    { title: "Свои дела", items: custom.map(id => ({ id, label: values[id] })) }];
  const all = groups.flatMap(group => group.items);
  const done = (id: string) => values["done:" + id] === "yes";
  const progress = all.filter(item => done(item.id)).length;
  return <>
    <div className={s.summary}>
      <span aria-live="polite">Готово: {progress} из {all.length}</span>
      <progress aria-label="Готовность" value={progress} max={all.length}/>
    </div>
    {groups.map(({ title, items }) => <section key={title}>
      <h2>{title}</h2>
      {items.map(({ id, label }) => <div className={s.task} key={id}>
        <label><input type="checkbox" checked={done(id)} onChange={e => update({ ["done:" + id]: e.target.checked ? "yes" : "" })}/>
          <span>{label}</span></label>
        {id.startsWith("item:") && <button aria-label={"Удалить: " + label}
          onClick={() => update({ [id]: "", ["done:" + id]: "" })}><X size={18}/></button>}
      </div>)}
    </section>)}
    <form className={s.add} onSubmit={e => {
      e.preventDefault();
      if (!task.trim()) return;
      update({ ["item:" + Date.now()]: task.trim() });
      setTask("");
    }}>
      <input placeholder="Новое дело" aria-label="Новое дело" value={task} maxLength={140} onChange={e => setTask(e.target.value)}/>
      <button className={s.action} aria-label="Добавить дело" disabled={!task.trim()}><Plus size={20}/></button>
    </form>
    <Copy label="Скопировать дела" text={all.map(({ id, label }) => (done(id) ? "✓ " : "□ ") + label).join("\n")}/>
  </>;
}

const palettes = [
  { title: "Шалфей", colors: ["#eee6d4", "#d0bfab", "#b2b99d", "#738269", "#374f40"] },
  { title: "Вишня", colors: ["#f3dbd6", "#d2a4a2", "#ac555c", "#803549", "#50252d"] },
  { title: "У моря", colors: ["#e8dcc3", "#d7e1df", "#9abac1", "#58788e", "#253d57"] },
  { title: "Персик", colors: ["#fff1d2", "#ffd3aa", "#eda385", "#bc7152", "#7d493b"] },
];

function Palette({ values, update }: Form) {
  const colors = palettes[0].colors.map((fallback, i) => /^#[0-9a-f]{6}$/i.test(values[i]) ? values[i] : fallback);
  function download() {
    const canvas = document.createElement("canvas");
    canvas.width = 1200;
    canvas.height = 700;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.fillStyle = "#faf7ef";
    ctx.fillRect(0, 0, 1200, 700);
    ctx.textAlign = "center";
    ctx.fillStyle = "#233b33";
    ctx.font = "italic 68px Georgia, serif";
    ctx.fillText("Палитра нашей свадьбы", 600, 150);
    colors.forEach((color, i) => {
      ctx.fillStyle = color;
      ctx.fillRect(90 + i * 204, 220, 204, 310);
    });
    ctx.font = "34px Georgia, serif";
    ctx.fillStyle = "#233b33";
    ctx.fillText("Будем рады видеть вас в этих оттенках", 600, 620);
    const link = document.createElement("a");
    link.download = "palitra.png";
    link.href = canvas.toDataURL();
    link.click();
  }
  return <>
    <h2>Выберите сочетание</h2>
    <div className={s.presets}>
      {palettes.map(item => <button key={item.title} aria-pressed={item.colors.join() === colors.join()}
        onClick={() => update({ ...Object.fromEntries(item.colors.entries()) })}>
        <span>{item.colors.map(color => <i key={color} style={{ backgroundColor: color }}/>)}</span>
        {item.title}
      </button>)}
    </div>
    <p>Нажмите на любой оттенок ниже, чтобы заменить его.</p>
    <div className={s.colors}>
      {colors.map((color, i) => <label key={i} style={{ backgroundColor: color }}>
        <input aria-label={"Оттенок " + (i + 1)} type="color" value={color} onChange={e => update({ [i]: e.target.value })}/>
      </label>)}
    </div>
    <button className={s.action} onClick={download}><Download size={18}/> Скачать палитру PNG</button>
    <Copy text={colors.join(", ")} label="Скопировать коды цветов"/>
  </>;
}
