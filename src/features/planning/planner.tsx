"use client";

import { useEffect, useState, useRef, useMemo } from "react";
import { Download, Plus, X, Lock, LockOpen, ArrowDown, ArrowRight, Check, ChevronDown, Save } from "lucide-react";
import { harmonies } from "./calculators";
import k from "./planner-kit.module.css";
import { Amount, type Form } from "./plan-controls";
import { Cake, Menu, Seating, Transfer } from "./banquet";
import { Payments, Photos, Timeline, Venues } from "./organizer";
import { settlement, deadline } from "./math";
import { localKey, estimate, rub, shopping, tasks, palettes, swatches, planLabel, type Tool, type Values, type Saved } from "./plan";
import { readDraft, usePlans } from "./planning-shelf";
import { PlanConflict, PlanExit, useSaveFeedback } from "./plan-exit";
import { Copy } from "./copy";
import { linkedGroups, type Source } from "./guest-plan";
import s from "./planning.module.css";

const widgets = {
  budget: Estimate, drinks: Drinks, checklist: Checklist, palette: Palette,
  venues: Venues, payments: Payments, seating: Seating, menu: Menu,
  cake: Cake, transfer: Transfer, timeline: Timeline, photos: Photos,
};

export function Planner({ tool }: { tool: Tool }) {
  const { status, plans, owner } = usePlans();
  if (status === "loading" || status === "error") return <PublicTool tool={tool} loading={status === "loading"}/>;
  return <Editor tool={tool} owner={owner} saved={plans[tool] ?? { revision: 0, values: {} }}
    guests={plans.budget?.values[1]}/>;
}

export function ProjectFields({ source, values, update }: Form & { source: Source }) {
  const linked = linkedGroups(source, values);
  const Widget = widgets[source.tool];
  return <>
    <ResultLink tool={source.tool} values={values} linked={linked}/>
    <div className={s.workspace}>
      {source.tool === "seating" ? <Seating values={values} update={update} linked={linked}/> :
        <Widget values={values} update={update}/>}
    </div>
  </>;
}

function ResultLink({ tool, values, linked }: { tool: Tool; values: Values; linked?: ReturnType<typeof linkedGroups> }) {
  if (tool === "palette") return null;
  return <a className={s.live} href="#plan-result" aria-live="polite">
    {planLabel(tool, values, true, linked)}
    <ArrowDown size={18} aria-hidden/>
  </a>;
}

// Until the session is known, never load or replace a local or account draft.
function PublicTool({ tool, loading }: { tool: Tool; loading: boolean }) {
  const [values, setValues] = useState<Values>({});
  const Widget = widgets[tool];
  return <div className={s.sheet} data-tool={tool}>
    <PlanExit dirty={!loading && Object.values(values).some(Boolean)}/>
    <div className={s.sync} data-nosnippet="">
      {loading ? <span role="status">Проверяем сохранённые данные…</span> : <>
        <span role="status">Работа без сохранения. При обновлении страницы изменения исчезнут.</span>
        <a href={"/tools/" + tool} target="_blank" rel="noopener">Повторить загрузку в новой вкладке</a>
      </>}
      <noscript>Чтобы вводить данные, включите JavaScript.</noscript>
    </div>
    <ResultLink tool={tool} values={values}/>
    <fieldset disabled={loading}>
      <div className={s.workspace}>
        <Widget values={values} update={patch => setValues(prev => ({ ...prev, ...patch }))}/>
      </div>
    </fieldset>
  </div>;
}

function Editor({ tool, owner, saved, guests }: {tool: Tool; owner: string; saved: Saved; guests?: string}) {
  const [initial] = useState(() => {
    try { return { draft: readDraft(tool), guests: readDraft("budget")[1], blocked: false }; }
    catch { return { draft: {}, guests: "", blocked: true }; }
  });
  const [base, setBase] = useState(saved);
  const [values, setValues] = useState<Values>(owner ? saved.values : initial.draft);
  const [blocked, setBlocked] = useState(initial.blocked);
  const [confirm, setConfirm] = useState(false);
  const [imported, setImported] = useState(false);
  const [offer, setOffer] = useState(Boolean(owner && Object.keys(initial.draft).length));
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [conflict, setConflict] = useState<Saved | null>(null);
  const { sheet: sheetRef, failed } = useSaveFeedback();
  const dirty = Boolean(owner && JSON.stringify(values) !== JSON.stringify(base.values));
  const [unwritten, setUnwritten] = useState(false);

  function change(next: Values) {
    setValues(next);
    setConfirm(false);
    setNotice("");
    if (owner) return;
    try {
      if (Object.keys(next).length) localStorage.setItem(localKey(tool), JSON.stringify(next));
      else localStorage.removeItem(localKey(tool));
      setBlocked(false);
      setUnwritten(false);
    } catch {
      setBlocked(true);
      setUnwritten(true);
    }
  }

  async function persist() {
    if (!owner || busy || conflict) return false;
    setConfirm(false);
    setBusy(true);
    setNotice("");
    try {
      const result = await fetch("/api/planning", { method: "PUT", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tool, values, owner, revision: base.revision }) });
      if (result.status === 409) {
        const response = await fetch("/api/planning", { cache: "no-store" });
        if (!response.ok) throw new Error();
        const latest = await response.json();
        if (latest.owner !== owner || !latest.plans[tool]) throw new Error();
        setConflict(latest.plans[tool]);
      } else if (result.ok) {
        const next: Saved = await result.json();
        setBase(next);
        setValues(next.values);
        if (imported) {
          try {
            if (JSON.stringify(readDraft(tool)) === JSON.stringify(initial.draft)) localStorage.removeItem(localKey(tool));
          } catch { /* the account copy was saved */ }
          setImported(false);
        }
        setNotice("Сохранено в кабинете");
        return true;
      } else if ([401,403].includes(result.status)) {
        setNotice("Сеанс изменился. Войдите в исходный аккаунт в другой вкладке.");
      } else if ([400,413,422].includes(result.status)) {
        setNotice("Проверьте значения и длину записей. Изменения не сохранены.");
      } else throw new Error();
    } catch { setNotice("Не удалось сохранить. Проверьте соединение и повторите."); }
    finally { setBusy(false); }
    return failed();
  }

  const Widget = widgets[tool];
  const count = owner ? guests : initial.guests;
  return <div ref={sheetRef} className={s.sheet} data-tool={tool}>
    <PlanExit dirty={dirty || unwritten} saving={busy} conflict={!!conflict} save={owner ? persist : undefined}/>
    <div className={s.sync}>
      <span role="status" tabIndex={-1} data-save-feedback={!conflict || undefined}>{notice || (owner ? dirty ? "Есть несохранённые изменения" : base.revision ? "В личном кабинете" : "Можно сохранить в кабинете" :
        blocked ? "Браузер не сохраняет изменения" : "Сохранение на этом устройстве")}</span>
      {owner ? <button className={s.action} disabled={busy || !!conflict || (!dirty && !!base.revision)}
        onClick={persist}>{!dirty && base.revision ? <Check size={16}/> : <Save size={16}/>}{busy ? "Сохраняем…" : !dirty && base.revision ? "Сохранено" : "Сохранить"}</button> :
        <a href={"/login?next=" + encodeURIComponent("/tools/" + tool)}>Войти и сохранить <ArrowRight size={15}/></a>}
    </div>
    {offer && !dirty && <div className={s.prompt}>
      <p>На устройстве есть отдельный черновик: {planLabel(tool, initial.draft)}. Загрузить его в форму?</p>
      <button disabled={busy} onClick={() => { change(initial.draft); setImported(true); setOffer(false); }}>Открыть черновик</button>
      <button onClick={() => setOffer(false)}>Пропустить</button>
    </div>}
    {conflict && <PlanConflict tool={tool} values={values} saved={conflict.values}>
      <button onClick={() => { setBase(conflict); setImported(false); change(conflict.values); setConflict(null); }}>Открыть из кабинета</button>
      <button onClick={() => { setBase(conflict); setConflict(null); }}>Оставить мою</button>
    </PlanConflict>}
    <ResultLink tool={tool} values={values}/>
    <fieldset disabled={busy || !!conflict}>
      <div className={s.workspace}>
        {tool === "drinks" && Number(count) > 0 && <button className={s.quick}
          onClick={() => change({ ...values, "0:0": count!, "1:0": count! })}>Вода и сок для всех из сметы ({count})</button>}
        {["venues", "seating", "menu", "cake", "transfer"].includes(tool) && count && Number(count) > 0 &&
          values.guests !== count && <button className={s.quick}
            onClick={() => change({ ...values, guests: count })}>Взять число гостей из сметы ({count})</button>}
        <Widget values={values} update={patch => change({ ...values, ...patch })}/>
      </div>
    </fieldset>
    {dirty && <button className={s.action} disabled={busy || !!conflict} onClick={persist}>Сохранить в кабинете</button>}
    <div className={s.storage}>
      <a href="/dashboard#planning">В личный кабинет <ArrowRight size={16}/></a>
      {confirm ? <div>
        <button disabled={busy || !!conflict} onClick={() => change({})}>Сбросить всё</button>
        <button onClick={() => setConfirm(false)}>Отмена</button>
      </div> : <button disabled={busy || !!conflict} onClick={() => setConfirm(true)}>Сбросить</button>}
    </div>
  </div>;
}

function Estimate({ values, update }: Form) {
  const [custom, setCustom] = useState("");
  const fields = ["Бюджет, ₽", "Гостей за столом", "Меню на гостя, ₽"];
  const { guests, menu, service, limit, rows, total, balance, banquet, expenses, reserve } = estimate(values);
  const result = limit ? (balance < 0 ? "Сверх бюджета: " : "Остаток: ") + rub(Math.abs(balance)) : "";
  const summary = ["Смета свадьбы", "Банкет: " + guests + " × " + rub(menu) + " = " + rub(banquet),
    "Обслуживание: " + rub(service), ...rows.filter(r => Number(values[r.id])).map(r => r.name + ": " + rub(Number(values[r.id]))),
    ...(reserve ? ["Резерв: " + rub(reserve)] : []), "Всего: " + rub(total), result].join("\n");
  const paid = Number(values.paid) || 0;
  const { due, over } = settlement(expenses, paid);
  const payment = over ? "Переплата: " + rub(over) : "К оплате: " + rub(due);
  const perGuest = guests ? "На человека: " + rub(Math.round(total / guests)) : "";
  return <>
    <div className={s.fields}>
      <h2>Бюджет и банкет</h2>
      <div className={s.grid}>
        {fields.map((label, i) => <Amount key={label} label={label}
          value={values[i] ?? ""} max={i === 1 ? 10000 : undefined} onChange={v => update({ [i]: v })}/>)}
        <Amount label="Уже оплачено, ₽" value={values.paid ?? ""} onChange={paid => update({ paid })}/>
        <Amount label="Обслуживание, %" max={100} value={values.service ?? ""} onChange={service => update({ service })}/>
        <Amount label="Резерв сметы, %" max={100} value={values.reserve ?? ""} onChange={reserve => update({ reserve })}/>
        <div className={s.figure}>Банкет с обслуживанием<strong>{rub(banquet + service)}</strong></div>
      </div>
      <section>
        <h2>Кроме банкета</h2>
        <div className={s.grid}>
          {rows.map(({name,id}) => <div key={id} className={s.expense}>
            <Amount label={name + ", ₽"} value={values[id] ?? ""} onChange={v => update({ [id]: v })}/>
            {id.startsWith("cost:") && <button aria-label={"Удалить: " + name} onClick={() => update({[id]:"", [id.replace("cost:","expense:")]:""})}><X size={16}/></button>}
          </div>)}
        </div>
        <form className={s.add} onSubmit={e => {
          e.preventDefault();
          if (!custom.trim()) return;
          update({ ["expense:" + Date.now()]: custom.trim() });
          setCustom("");
        }}>
          <input aria-label="Новая статья расходов" placeholder="Например, торт" maxLength={60} value={custom} onChange={e => setCustom(e.target.value)}/>
          <button className={s.action} aria-label="Добавить расход" disabled={!custom.trim()}><Plus size={20}/></button>
        </form>
      </section>
    </div>
    <aside id="plan-result" className={s.summary} aria-label="Смета" data-over={balance < 0 && limit > 0}>
      <div aria-live="polite">
        <h2>{reserve ? "Сумма с резервом" : "Всего расходов"}</h2>
        <strong>{rub(total)}</strong>
        {limit > 0 && <progress aria-label="Расходы от бюджета" max={limit} value={Math.min(total,limit)}/>}
        {result && <b>{result}</b>}
        <span>Банкет: {rub(banquet)}{service > 0 && " + " + rub(service) + " за обслуживание"}</span>
        {reserve > 0 && <span>Резерв: {rub(reserve)}. Не входит в сумму к оплате.</span>}
        {perGuest && <span>{perGuest}</span>}
        <b>{payment}</b>
        {menu > 0 && guests > 0 && <details>
          <summary>Если гостей будет больше или меньше</summary>
          {[guests - 5, guests + 5].filter(n => n > 0 && n <= 10000).map(n => {
            const next = estimate({ ...values, 1: String(n) });
            return <p key={n}>{n} чел.: {rub(next.total)}{limit > 0 && next.balance < 0 && " · сверх бюджета " + rub(-next.balance)}</p>;
          })}
        </details>}
      </div>
      <Copy text={[summary.trim(), perGuest, "Оплачено: " + rub(paid), payment].filter(Boolean).join("\n")} label="Скопировать смету"/>
    </aside>
  </>;
}

function Drinks({ values, update }: Form) {
  const { rows, incomplete, units, liters, cost } = shopping(values);
  const softOnly = values.softOnly === "yes";
  const partial = rows.some(r => r.count && !r.amounts[4]);
  const result = rows.filter(r => r.count).map(r => r.name + ": " + r.count + " шт. по " + r.volume + " мл" +
    (r.price ? " · " + rub(r.count! * r.price) : ""));
  const price = (partial ? "По указанным ценам: " : "К покупке: ") + rub(cost);
  return <>
    <div className={s.fields}>
      <Amount label="Запас на все напитки, %" max={100} value={values.reserve ?? ""} onChange={reserve => update({ reserve })}/>
      <p>Для алкоголя учитывайте только взрослых. Введите цену за бутылку, чтобы посчитать расходы.</p>
      <div className={s.task}>
        <label><input type="checkbox" checked={softOnly} onChange={e => update({ softOnly: e.target.checked ? "yes" : "" })}/>Только безалкогольные напитки</label>
      </div>
      {softOnly && <p>Алкоголь исключён из списка и стоимости. Снимите отметку, чтобы вернуть введённые порции.</p>}
      {rows.map(({ name, amounts, count }, i) => <section key={name}>
        <h2>{name} <small>{count === null ? "Проверьте поля" : count ? count + " бут." : ""}</small></h2>
        <div className={s.portions}>
          {["Человек", "Порций на одного"].map((label, j) =>
            <Amount label={label} key={label} value={amounts[j]} max={j ? 100 : 10000}
              onChange={v => update({ [i + ":" + j]: v })}/>)}
          <Amount label="Цена за бутылку, ₽" value={amounts[4]} max={999999} onChange={v => update({[i + ":4"]:v})}/>
        </div>
        <div className={k.tools}>
          {[500, 750, 1000, 1500].map(ml => <button key={ml} className={k.control} aria-pressed={amounts[3] === String(ml)}
            onClick={() => update({ [i + ":3"]: String(ml) })}>{ml} мл</button>)}
        </div>
        <details>
          <summary>Порция {amounts[2] || 0} мл · бутылка {amounts[3] || 0} мл <ChevronDown size={16} aria-hidden/></summary>
          <div className={s.grid}>
            {["Порция, мл", "Бутылка, мл"].map((label, j) =>
              <Amount label={label} key={label} value={amounts[j + 2]} max={10000}
                onChange={v => update({ [i + ":" + (j + 2)]: v })}/>)}
          </div>
        </details>
      </section>)}
    </div>
    <aside id="plan-result" className={s.summary} aria-label="Покупки">
      <div aria-live="polite">
        <h2>Список покупок</h2>
        {incomplete.length ? <b>Проверьте порции и объёмы: {incomplete.map(r => r.name).join(", ")}</b> :
          units ? <><strong>{units} шт. · {liters.toLocaleString("ru-RU")} л</strong>
          {!softOnly && <span>Из них без алкоголя: {(rows.slice(0, 2).reduce((sum, r) => sum + (r.count ?? 0) * r.volume, 0) / 1000).toLocaleString("ru-RU")} л</span>}
          {result.map(line => <span key={line}>{line}</span>)}{cost > 0 && <b>{price}</b>}</> : "Укажите число гостей хотя бы для одного напитка"}
      </div>
      {result.length > 0 && !incomplete.length && <Copy text={[...result, cost ? price : ""].join("\n").trim()} label="Скопировать список"/>}
    </aside>
  </>;
}

function Checklist({ values, update }: Form) {
  const [task, setTask] = useState("");
  const { groups, all, done, progress } = tasks(values);
  const [editDates, setEditDates] = useState(false);
  const [pending, setPending] = useState(false);
  const date = values.wedding ?? "";
  const schedule = [180, 90, 7, 1];
  function heading(title: string, index: number) {
    if (!date || index >= schedule.length) return title;
    const due = deadline(date, schedule[index]);
    return due ? title + " · до " + due.split("-").reverse().join(".") : title;
  }
  const visible = groups.map(({ title, items }, index) => ({
    title: heading(title, index),
    items: items.filter(item => !pending || !done(item.id)),
  })).filter(group => group.items.length);
  const upcoming = groups.flatMap((group, i) => group.items.filter(item => !done(item.id)).map(item => ({
    ...item, due: values["date:" + item.id] || (date && i < schedule.length ? deadline(date, schedule[i]) : ""),
  }))).filter(item => item.due).sort((a, b) => a.due.localeCompare(b.due)).slice(0, 3);
  const own = visible.findIndex(group => group.title === "Свои дела");
  if (own > 0) visible.unshift(...visible.splice(own, 1));
  const list = visible.map(group => [group.title, ...group.items.map(({ id, label }) =>
    (done(id) ? "✓ " : "□ ") + label + (values["date:" + id] ? " · до " + values["date:" + id].split("-").reverse().join(".") : ""))].join("\n")).join("\n\n");
  return <>
    <div className={s.fields}>
      <label className={s.amount}>Дата свадьбы
        <input type="date" value={date} max="9999-12-31" onChange={e => update({ wedding: e.target.value })}/>
      </label>
      {date && <p>Примерные сроки для этапов рассчитаны от даты свадьбы.</p>}
      <div className={s.task}>
        <label><input type="checkbox" checked={pending} onChange={e => setPending(e.target.checked)}/>Только оставшиеся дела</label>
      </div>
      <div className={s.task}>
        <label><input type="checkbox" checked={editDates} onChange={e => setEditDates(e.target.checked)}/>Задать сроки для отдельных дел</label>
      </div>
      <form className={s.add} onSubmit={e => {
        e.preventDefault();
        if (!task.trim()) return;
        update({ ["item:" + Date.now()]: task.trim() });
        setTask("");
      }}>
        <input placeholder="Новое дело" aria-label="Новое дело" value={task} maxLength={140} onChange={e => setTask(e.target.value)}/>
        <button className={s.action} aria-label="Добавить дело" disabled={!task.trim()}><Plus size={20}/></button>
      </form>
      {!visible.length && <p>Все дела выполнены. Снимите фильтр, чтобы увидеть весь список.</p>}
      {visible.map(({ title, items }) => <section key={title}>
        <h2>{title}</h2>
        {items.map(({ id, label }) => <div className={s.task} key={id}>
          <label><input type="checkbox" checked={done(id)} onChange={e => update({ ["done:" + id]: e.target.checked ? "yes" : "" })}/>
            <span>{label}</span></label>
          {(editDates || id.startsWith("item:") || values["date:" + id]) && <input aria-label={"Срок: " + label} type="date" max="9999-12-31"
            value={values["date:" + id] ?? ""} onChange={e => update({ ["date:" + id]: e.target.value })}/>}
          {id.startsWith("item:") && <button aria-label={"Удалить: " + label}
            onClick={() => update({ [id]: "", ["done:" + id]: "", ["date:" + id]: "" })}><X size={18}/></button>}
        </div>)}
      </section>)}
    </div>
    <aside id="plan-result" className={s.summary} aria-label="Готовность">
      <div aria-live="polite">
        <h2>Выполнено дел</h2>
        <strong>{progress} из {all.length}</strong>
        {upcoming.length > 0 && <b>Сначала по сроку</b>}
        {upcoming.map(item => <span key={item.id}>{item.due.split("-").reverse().join(".")} · {item.label}</span>)}
        <progress aria-label="Готовность" value={progress} max={all.length}/>
      </div>
      {list && <Copy label={pending ? "Скопировать оставшиеся дела" : "Скопировать дела"} text={list}/>}
    </aside>
  </>;
}

function ColorCode({ index, color, change }: { index: number; color: string; change: (hex: string) => void }) {
  const [draft, setDraft] = useState<string | null>(null);
  const valid = draft === null || /^#?[a-f0-9]{6}$/i.test(draft);
  return <label className={s.amount}>{index < 0 ? "Основной цвет" : "Цвет " + (index + 1)}
    <input type="text" value={draft ?? color.toUpperCase()} maxLength={7} spellCheck={false} aria-invalid={!valid}
      onChange={e => {
        const code = e.target.value.trim();
        setDraft(code);
        if (/^#?[a-f0-9]{6}$/i.test(code)) change("#" + code.replace("#", "").toLowerCase());
      }} onBlur={() => setDraft(null)}/>
    {!valid && <small>Пример: #704456</small>}
  </label>;
}

function Palette({ values, update }: Form) {
  const colors = useMemo(() => swatches(values), [values]);
  const anchor = values.anchor || colors[2];
  const options = harmonies(anchor);
  function paint(set: string[]) {
    return set.map((color, i) => values["locked:" + i] ? colors[i] : color);
  }
  function choose(color: string) {
    update({ anchor: color, 2: color, "locked:2": "" });
  }
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const caption = values.caption ?? "Будем рады видеть вас в этих оттенках";
  useEffect(() => {
    const ctx = canvasRef.current?.getContext("2d");
    if (!ctx) return;
    ctx.fillStyle = "#faf7ef";
    ctx.fillRect(0, 0, 1200, 760);
    ctx.textAlign = "center";
    ctx.fillStyle = "#233b33";
    ctx.font = "64px Georgia, serif";
    ctx.fillText("Палитра нашей свадьбы", 600, 134);
    colors.forEach((color, i) => {
      ctx.fillStyle = color;
      ctx.fillRect(90 + i * 204, 206, 204, 340);
    });
    ctx.font = "38px Arial, sans-serif";
    ctx.fillStyle = "#233b33";
    ctx.fillText(caption, 600, 666, 1030);
  }, [colors, caption]);

  function download() {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const link = document.createElement("a");
    link.download = "palitra.png";
    link.href = canvas.toDataURL();
    link.click();
  }
  return <>
    <div className={s.fields}>
      <h2>Сочетания оттенков</h2>
      <div className={k.anchor}>
        <input aria-label="Выбрать основной цвет" type="color" value={anchor} onChange={e => choose(e.target.value)}/>
        <ColorCode index={-1} color={anchor} change={choose}/>
      </div>
      <p>Выберите цвет или вставьте его код. Он останется в центре. Нажмите на сочетание, чтобы примерить его на открытке.</p>
      <div className={s.presets}>
        {options.map(item => {
          const set = paint(item.colors);
          return <button key={item.title} aria-pressed={set.join() === colors.join()}
            onClick={() => update(Object.fromEntries(set.entries()))}>
            <span>{set.map((color, i) => <i key={i} style={{ backgroundColor: color }}/>)}</span>{item.title}
          </button>;
        })}
      </div>
      <a className={k.sample} href="#postcard">Посмотреть открытку
        <span>{colors.map((color, i) => <i key={i} style={{ backgroundColor: color }}/>)}</span>
      </a>
      <h2>Готовые палитры</h2>
      <div className={s.presets}>
        {palettes.map(item => <button key={item.title} aria-pressed={item.colors.join() === colors.join()}
          disabled={colors.every((_, i) => values["locked:" + i])}
          onClick={() => update({ ...Object.fromEntries(paint(item.colors).entries()), anchor: paint(item.colors)[2] })}>
          <span>{item.colors.map(color => <i key={color} style={{ backgroundColor: color }}/>)}</span>
          {item.title}
        </button>)}
      </div>
      <p>Нажмите на цвет, чтобы изменить его. Замок закрепит оттенок при смене палитры.</p>
      <div className={s.colors}>
        {colors.map((color, i) => <label key={i} style={{ backgroundColor: color }}>
          <input aria-label={"Оттенок " + (i + 1)} type="color" value={color} onChange={e => i === 2 ? choose(e.target.value) : update({ [i]: e.target.value })}/>
        </label>)}
      </div>
      <div className={s.codes}>{colors.map((color, i) => <button key={i} aria-pressed={!!values["locked:" + i]} aria-label={"Закрепить оттенок " + (i + 1)}
        onClick={() => update({ ["locked:" + i]: values["locked:" + i] ? "" : "yes" })}>
          {values["locked:" + i] ? <Lock size={16}/> : <LockOpen size={16}/>}{color.toUpperCase()}</button>)}</div>
      <details>
        <summary>Ввести коды цветов <ChevronDown size={16} aria-hidden/></summary>
        <div className={s.grid}>{colors.map((color, i) => <ColorCode key={i} index={i} color={color}
          change={code => i === 2 ? choose(code) : update({ [i]: code })}/>)}</div>
      </details>
      <label className={s.amount}>Подпись для гостей
        <input type="text" maxLength={54} value={caption} onChange={e => update({ caption: e.target.value })}/>
      </label>
    </div>
    <aside id="postcard" className={s.preview} aria-label="Открытка для гостей">
      <canvas ref={canvasRef} width={1200} height={760} aria-label="Предпросмотр палитры для гостей"/>
      <button className={s.action} onClick={download}><Download size={18}/> Скачать палитру PNG</button>
      <Copy text={colors.join(", ")} label="Скопировать коды цветов"/>
    </aside>
  </>;
}
