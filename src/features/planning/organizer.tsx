import { useEffect, useState } from "react";
import { ArrowDown, ArrowUp } from "lucide-react";
import { moveRow, payments, photos, schedule, shotGroups, venues } from "./calculators";
import { Copy } from "./copy";
import { rub } from "./plan";
import { GuestCount, NumberField, Result, TextField, rowActions, type Form } from "./plan-controls";
import s from "./planning.module.css";
import k from "./planner-kit.module.css";

export function Venues(form: Form) {
  const { guests, offers, ranked, best } = venues(form.values);
  return <>
    <div className={s.fields}>
      <GuestCount form={form}/>
      <p>Заполните до трёх вариантов. Минимальный заказ заменяет стоимость меню, если она ниже. Обслуживание считаем от большей суммы, аренду прибавляем отдельно.</p>
      {offers.map(({ id, title, fits, ready, total, extra, service }) => <section key={id} className={k.stack}>
        <h2>Площадка {id + 1}<small>{!fits ? "Не все поместятся" : ready ? rub(total) : ""}</small></h2>
        <div className={s.grid}>
          <TextField form={form} field={"name:" + id} label="Название зала" placeholder={title}/>
          <NumberField form={form} field={"seats:" + id} label="Мест в зале" max={10000}/>
          <NumberField form={form} field={"menu:" + id} label="Меню на человека, ₽"/>
          <NumberField form={form} field={"minimum:" + id} label="Минимальный заказ, ₽"/>
          <NumberField form={form} field={"service:" + id} label="Обслуживание, %" max={100}/>
          <NumberField form={form} field={"rent:" + id} label="Аренда и сборы, ₽"/>
        </div>
        {ready && <p>Доплата до минимума: {rub(extra)} · Обслуживание: {rub(service)}</p>}
        {ready && fits && extra > 0 && Number(form.values["menu:" + id]) > 0 && <div className={k.note}>
          В пределах минимального заказа можно добавить гостей: {Math.min(
            Math.floor(extra / Number(form.values["menu:" + id])), (offers[id].seats || 10000) - guests
          )}. Уточните у площадки, можно ли вместо этого расширить меню.
        </div>}
      </section>)}
    </div>
    <Result title="Стоимость площадки" value={best ? rub(best.total) : ""}
      hint={offers.some(o => o.ready) ? "В заполненных залах не хватит мест." : "Укажите число гостей и цену меню или минимальный заказ."}
      lines={[...ranked.map(o => o.title + ": " + rub(o.total) + " · " + rub(Math.round(o.total / guests)) +
        " на гостя" + (!o.seats ? " · уточните вместимость" : "")),
        ...(ranked.length > 1 ? ["Разница между двумя самыми доступными: " + rub(ranked[1].total - ranked[0].total)] : []),
        ...offers.filter(o => !o.fits).map(o => o.title + ": не хватает мест (" + (guests - o.seats) + ")")]}
      copy="Скопировать сравнение"/>
  </>;
}

export function Payments(form: Form) {
  const [today, setToday] = useState("");
  useEffect(() => {
    const now = new Date();
    const local = new Date(now.getTime() - now.getTimezoneOffset() * 60000);
    const timer = setTimeout(() => setToday(local.toISOString().slice(0, 10)), 0);
    return () => clearTimeout(timer);
  }, []);
  const v = form.values;
  const { bills, open, due, paid, over } = payments(v);
  const actions = rowActions(form, bills.map(({ id, date }) => ({ name: v["name:" + id] ?? "",
    date, cost: v["cost:" + id] ?? "", paid: v["paid:" + id] ?? "" })));
  const late = open.filter(b => b.date && b.date < today).reduce((sum, b) => sum + b.due, 0);
  const lines = open.map(b => (b.date && b.date < today ? "Просрочено · " : b.date && b.date === today ? "Сегодня · " : "") + (b.date ? b.date.split("-").reverse().join(".") : "Без срока") +
    " · " + b.title + ": " + rub(b.due));
  return <>
    <div className={s.fields}>
      <h2>Договоры и предоплаты</h2>
      <p>Укажите полную сумму и сколько уже внесли. Если сроков несколько, внесите каждый взнос отдельной строкой.</p>
      {bills.map(({ id, title, cost, date, paid, due }) => <section key={id} className={k.stack}>
        <div className={k.actions}>
          <h2>Платёж {id + 1}</h2>
          {bills.length > 1 && actions.remove(id, title)}
        </div>
        <div className={s.grid}>
          <TextField form={form} field={"name:" + id} label="За что" placeholder="Например, фотограф"/>
          <label className={s.amount}>Срок оплаты
            <input type="date" max="9999-12-31" value={date} onChange={e => form.update({ ["date:" + id]: e.target.value })}/>
          </label>
          <NumberField form={form} field={"cost:" + id} label="Сумма, ₽"/>
          <NumberField form={form} field={"paid:" + id} label="Внесли, ₽"/>
        </div>
        {(cost > 0 || paid > 0) && <div className={k.actions}>
          <b>{paid > cost ? "Переплата: " + rub(paid - cost) : due ? "Осталось: " + rub(due) : "Оплачено"}</b>
          {due > 0 && <button className={k.control} type="button" onClick={() => form.update({ ["paid:" + id]: String(cost) })}>
            Оплачено полностью</button>}
        </div>}
      </section>)}
      {actions.add("Добавить платёж", { name: "", date: "", cost: "", paid: "" })}
    </div>
    <Result title="Осталось оплатить" value={due || paid ? rub(due) : ""} hint="Добавьте сумму первого платежа."
      lines={[...(late ? ["Из них просрочено: " + rub(late)] : []), "Уже внесли: " + rub(paid), ...(over ? ["Переплата по отдельным строкам: " + rub(over)] : []),
        ...(lines.length ? lines : ["Нет открытых платежей"])]} copy="Скопировать график"/>
  </>;
}

export function Timeline(form: Form) {
  const { events, start, end } = schedule(form.values);
  const rows = events.map(({ name, duration, gap }) => ({ name, minutes: duration, gap }));
  const actions = rowActions(form, rows);
  function move(id: number, to: number) {
    const patch = Object.fromEntries(rows.flatMap((row, i) => Object.entries(row).map(([field, value]) => [field + ":" + i, value])));
    form.update(moveRow(patch, ["name", "minutes", "gap"], id, to));
  }
  return <>
    <div className={s.fields}>
      <label className={s.amount}>Начало дня
        <input type="time" value={start} onChange={e => form.update({ start: e.target.value })}/>
      </label>
      <p>Это пример программы. Замените события своими. Пауза после события сдвинет всё, что идёт дальше.</p>
      {events.map(({ id, name, duration, start, gap }) => <section className={k.stack} key={id}>
        <div className={k.actions}>
          <h2>{start || "Уточните время"}</h2>
          <div className={k.tools}>
            <button type="button" aria-label={"Выше: " + name} disabled={!id} className={k.icon}
              onClick={() => move(id, id - 1)}><ArrowUp size={18}/></button>
            <button type="button" aria-label={"Ниже: " + name} disabled={id === events.length - 1} className={k.icon}
              onClick={() => move(id, id + 1)}><ArrowDown size={18}/></button>
            {events.length > 1 && actions.remove(id, name)}
          </div>
        </div>
        <TextField form={form} field={"name:" + id} label={"Событие " + (id + 1)} initial={name} placeholder="Название события"/>
        <div className={s.grid}>
          <NumberField form={form} field={"minutes:" + id} label="Длительность, мин" initial={duration} max={1440}/>
          {id !== events.length - 1 && <NumberField form={form} field={"gap:" + id} label="Пауза или дорога, мин" initial={gap} max={1440}/>}
        </div>
      </section>)}
      {actions.add("Добавить событие", { name: "", minutes: "30", gap: "0" })}
    </div>
    <Result title="Конец программы" value={end} hint="Укажите время начала и длительность каждого события.">
      <span>На события: {events.reduce((sum, event) => sum + Number(event.duration), 0)} мин ·
        Паузы и дорога: {events.slice(0, -1).reduce((sum, event) => sum + Number(event.gap), 0)} мин</span>
      <div className={k.results}>
        {events.map(({ id, name, start, gap }) => <div key={id}>
          <time>{start}</time><span>{name.trim() || "Событие " + (id + 1)}</span>
          {id < events.length - 1 && Number(gap) > 0 && <small>Затем пауза {gap} мин</small>}
        </div>)}
      </div>
      <Copy label="Скопировать расписание" text={[...events.map(({ id, start, name, duration, gap }) =>
        start + " · " + (name.trim() || "Событие " + (id + 1)) + " (" + duration + " мин)" +
        (id < events.length - 1 && Number(gap) ? ", затем пауза " + gap + " мин" : "")), end + " · Завершение"].join("\n")}/>
    </Result>
  </>;
}

export function Photos(form: Form) {
  const selected = photos(form.values);
  return <>
    <div className={s.fields}>
      <p>Отметьте важные для вас кадры. В список для фотографа попадут только выбранные сюжеты и ваши пожелания.</p>
      {shotGroups.map(([title, ...shots], index) => {
        const offset = shotGroups.slice(0, index).reduce((sum, group) => sum + group.length - 1, 0);
        const all = shots.every((_, i) => form.values["shot:" + (offset + i)] === "yes");
        return <section key={title}>
          <div className={k.actions}><h2>{title}</h2>
            <button type="button" className={k.control} onClick={() => form.update(Object.fromEntries(
              shots.map((_, i) => ["shot:" + (offset + i), all ? "" : "yes"])
            ))}>{all ? "Снять выбор" : "Выбрать все"}</button>
          </div>
          {shots.map((shot, i) => <div className={s.task} key={shot}>
            <label><input type="checkbox" checked={form.values["shot:" + (offset + i)] === "yes"}
              onChange={e => form.update({ ["shot:" + (offset + i)]: e.target.checked ? "yes" : "" })}/>
              <span>{shot}</span></label>
          </div>)}
        </section>;
      })}
      <section className={k.stack}>
        <h2>Свои пожелания</h2>
        {[0, 1, 2, 3, 4].map(i => <TextField key={i} form={form} field={"own:" + i} max={140}
          label={"Сюжет " + (i + 1)} placeholder={i === 0 ? "Например, фото в том самом дворе" : ""}/>)}
      </section>
    </div>
    <Result title="Сюжеты для фотографа" value={selected.length ? String(selected.length) : ""}
      hint="Отметьте сюжеты или напишите свой." lines={selected} copy="Скопировать для фотографа"/>
  </>;
}
