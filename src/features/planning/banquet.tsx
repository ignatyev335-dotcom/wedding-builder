import { useState } from "react";
import { cake, catering, seating, shuttles } from "./calculators";
import { Copy } from "./copy";
import { mealFields, menuLines, type LinkedGroup } from "./guest-plan";
import { rub } from "./plan";
import { GuestCount, NumberField, Result, TextField, rowActions, type Form } from "./plan-controls";
import s from "./planning.module.css";
import k from "./planner-kit.module.css";

const kg = (weight: number) => (weight / 1000).toLocaleString("ru-RU") + " кг";

export function Cake(form: Form) {
  const alternative = cake({ ...form.values, step: "100" });
  const { guests, grams, weight, portions, cost } = cake(form.values);
  return <>
    <div className={s.fields}>
      <h2>Порции</h2>
      <p>Считайте только тех, кто будет есть торт. Вес одной порции можно уточнить у кондитера.</p>
      <div className={s.grid}>
        <GuestCount form={form} label="Сколько человек попробуют торт"/>
        <NumberField form={form} field="grams" max={10000} label="Порция, г" initial={150}/>
        <NumberField form={form} field="reserve" max={100} label="Запас, %"/>
      </div>
      <div className={k.tools}>
        {[100, 150, 200].map(size => <button key={size} className={k.control} aria-pressed={grams === size}
          onClick={() => form.update({ grams: String(size) })}>{size} г</button>)}
      </div>
      <section>
        <h2>Условия кондитера</h2>
        <div className={s.grid}>
          <NumberField form={form} field="price" max={999999} label="Цена за килограмм, ₽"/>
          <NumberField form={form} field="minimum" max={100000} label="Минимальный заказ, г"/>
          <NumberField form={form} field="step" max={10000} label="Шаг заказа, г" initial={500}/>
        </div>
      </section>
      <p>Округляем вверх с учётом минимума. Если вес можно выбрать точно, укажите шаг 1 г.</p>
    </div>
    <Result title="Торт на заказ" value={weight ? kg(weight) : ""} hint="Укажите число гостей, вес порции и шаг заказа."
      lines={["Без запаса: " + guests + " × " + grams + " г = " + kg(guests * grams),
        "Целых порций: " + portions, ...(cost ? ["За торт без доставки и декора: " + rub(cost)] : [])]}
      copy="Скопировать заказ">
      {weight > alternative.weight && <span>Если кондитер принимает заказ с шагом 100 г, хватит {kg(alternative.weight)}{cost > 0 && " (на " + rub(cost - alternative.cost) + " меньше)"}.</span>}
    </Result>
  </>;
}

export function Menu(form: Form) {
  const { guests, items, invalid, weight } = catering(form.values);
  const included = items.filter(item => item.count);
  const meals = mealFields(form.values);
  const allotted = meals.reduce((sum, meal) => sum + meal.count, 0);
  const mismatch = meals.length > 0 && allotted !== guests;
  return <>
    <div className={s.fields}>
      <h2>Заказ для ресторана</h2>
      <div className={s.grid}>
        <GuestCount form={form}/>
        <NumberField form={form} field="reserve" max={100} label="Запас, %"/>
      </div>
      {meals.length > 0 && <section>
        <h2>Выбор гостей <small>{allotted} из {guests}</small></h2>
        <p>Это разбивка по людям, а не дополнительные порции. Вес заказа ниже считается по общему числу гостей.</p>
        <div className={s.grid}>{meals.map(meal =>
          <NumberField key={meal.key} form={form} field={meal.key} label={meal.label} max={10000}/>)}</div>
        {mismatch && <p role="status">Сумма по вариантам не совпадает с числом гостей. Проверьте разбивку перед отправкой.</p>}
      </section>}
      <p>Здесь примерные порции. Подставьте выход блюда из меню ресторана. Для индивидуальной подачи укажите одинаковый вес в обоих полях. Чтобы убрать блюдо, поставьте 0 в первом поле.</p>
      {items.map(({ id, category, portion, dish, count }) => <section key={id}>
        <h2>{category}<small>{!portion ? "Без заказа" : !dish ? "Нужен вес блюда" : count ? count + " шт." : ""}</small></h2>
        <div className={s.grid}>
          <div className={k.full}><TextField form={form} field={"dishName:" + id} label="Название блюда" placeholder="Из меню ресторана"/></div>
          <NumberField form={form} field={"portion:" + id} label="На человека, г" initial={portion} max={10000}/>
          <NumberField form={form} field={"dish:" + id} label="Одно блюдо, г" initial={dish} max={10000}/>
        </div>
      </section>)}
    </div>
    <Result title="Общий вес заказа" value={weight && !invalid ? kg(weight) : ""}
      hint={invalid ? "Проверьте вес блюд в меню." : "Укажите число гостей и выберите хотя бы одно блюдо."}
      lines={["Гостей: " + guests, "Сверх порций с учётом запаса и округления: " +
        kg(weight - guests * items.reduce((sum, item) => sum + item.portion, 0)), ...included.map(i => i.name + ": " + i.count + " × " + i.dish + " г = " + kg(i.weight)),
        "На человека с округлением: " + Math.round(weight / (guests || 1)) + " г",
        ...(meals.length ? [mismatch ? "Уточните число порций по вариантам" : "Выбор гостей", ...menuLines(form.values)] : [])]}
      copy={mismatch ? undefined : "Скопировать меню"}/>
  </>;
}

export function Transfer(form: Form) {
  const { legs, trips, seats, cost } = shuttles(form.values);
  return <>
    <div className={s.fields}>
      <h2>Кому нужен транспорт</h2>
      <div className={s.grid}>
        <GuestCount form={form} label="На площадку"/>
        <NumberField form={form} field="back" label="Обратно" max={10000}/>
      </div>
      <button className={k.control} type="button" disabled={!legs[0].count}
        onClick={() => form.update({ back: String(legs[0].count) })}>Обратно поедут все, кто приехал</button>
      <section>
        <h2>Машина на один рейс</h2>
        <div className={s.grid}>
          <NumberField form={form} field="seats" label="Пассажирских мест" initial={16} max={10000}/>
          <NumberField form={form} field="rate" label="Цена рейса, ₽"/>
        </div>
      </section>
      {!!trips && <div className={k.stack}>
        <h2>Сравнить машины</h2>
        <p>Выберите вместимость, чтобы пересчитать рейсы. Для новой машины проверьте тариф.</p>
        <div className={k.tools}>{[4, 7, 16, 20, 50].map(n => <button key={n} className={k.control}
          aria-pressed={seats === n} onClick={() => form.update({ seats: String(n), ...(n !== seats ? { rate: "" } : {}) })}>
          {n} мест · рейсов: {shuttles({ ...form.values, seats: String(n) }).trips}</button>)}</div>
      </div>}
      <p>Один рейс везёт одну группу в одну сторону. При одновременном выезде каждой группе нужна отдельная машина. Ожидание и подача в стоимость не входят.</p>
    </div>
    <Result title="Всего рейсов" value={trips ? String(trips) : ""} hint="Укажите число пассажиров и вместимость машины."
      lines={["Мест в машине: " + seats, ...legs.map((leg, i) => (i ? "Обратно" : "На площадку") + ": " +
        (leg.trips ? leg.count + " чел., рейсов: " + leg.trips + ", свободно мест: " + leg.spare : "не нужно")),
        ...(cost ? ["Итого: " + rub(cost)] : [])]} copy="Скопировать для перевозчика"/>
  </>;
}

export function Seating(form: Form & { linked?: LinkedGroup[] }) {
  const [picked, setPicked] = useState("");
  const [query, setQuery] = useState("");
  const [limit, setLimit] = useState(40);
  const v = form.values;
  const linked = form.linked ?? [];
  const { guests, seats, tables, groups, manual, warning, spare } = seating(v, linked);
  const actions = rowActions(form, manual.map(({ id }) => ({ name: v["name:" + id] ?? "", size: v["size:" + id] ?? "", table: v["table:" + id] ?? "" })));
  const active = groups.find(group => group.field === picked) ?? groups[0];
  const search = linked.length > 6 ? query.trim().toLowerCase() : "";
  const visible = linked.map((group, i) => ({ group, index: manual.length + i }))
    .filter(({ group }) => group.title.toLowerCase().includes(search));
  const assigned = new Map(tables.flatMap((table, i) => table.groups.map(id => [id, i + 1] as const)));
  const options = Array.from({ length: Math.min(100, Math.max(1, tables.length, ...groups.map(g => g.table)) + 1) },
    (_, n) => <option key={n} value={n + 1}>Стол {n + 1}{!warning && n === tables.length ? " · новый" : ""}</option>);
  function tableChoice(id: number, label: string) {
    const group = groups[id];
    return <select className={k.select} value={group.table || ""} aria-label={"Стол для " + label}
      onChange={e => form.update({ [group.field]: e.target.value })}>
      <option value="">Авто{assigned.has(id) && " · стол " + assigned.get(id)}</option>
      {options}
    </select>;
  }
  const lines = tables.map((table, i) => {
    const rest = table.count - table.groups.reduce((n, id) => n + groups[id].size, 0);
    const names = table.groups.map(id => groups[id].title + " (" + groups[id].size + ")");
    if (names.length && rest) names.push("ещё " + rest + " чел.");
    return "Стол " + (i + 1) + ": " + table.count + " чел." + (names.length ? " · " + names.join(", ") : "");
  });
  return <>
    <div className={s.fields}>
      <h2>План зала</h2>
      <div className={s.grid}>
        <GuestCount form={form}/>
        <NumberField form={form} field="seats" label="Мест за столом" max={100} initial={8}/>
      </div>
      {linked.length > 0 && <section className={k.stack}>
        <h2>По приглашениям <small>Групп: {linked.length}</small></h2>
        <p>Пары и спутники сидят вместе. Если убрать имена из плана, места останутся в общем числе гостей.</p>
        {linked.length > 6 && <label className={s.amount}>Найти гостя
          <input type="search" value={query} onChange={e => { setQuery(e.target.value); setLimit(40); }}/>
        </label>}
        {!visible.length && <p>По этому имени никого нет.</p>}
        <div className={k.guestList}>
          {visible.slice(0, limit).map(({ group, index }) => <div key={group.key}>
            <label>{group.title} · {group.size} чел.
              {tableChoice(index, group.title)}
            </label>
            <button type="button" className={k.icon} aria-label={"Убрать из рассадки: " + group.title}
              onClick={() => form.update({ [group.key]: "", [group.field]: "" })}>×</button>
          </div>)}
          {visible.length > limit && <button className={k.control} type="button" onClick={() => setLimit(limit + 40)}>
            Показать ещё · осталось {visible.length - limit}
          </button>}
        </div>
      </section>}
      <section className={k.stack}>
        <h2>Кого посадить вместе</h2>
        <p>{linked.length ? "Добавляйте только тех, кого нет в списке выше. Учитывайте их в общем числе гостей." :
          "Укажите компании из общего числа гостей, без имён и контактов. Остальных распределим по свободным местам."}</p>
        {manual.map(({ id, title }) => <div key={id} className={s.expense}>
          <div className={s.grid}>
            <TextField form={form} field={"name:" + id} label={"Компания " + (id + 1)} placeholder="Друзья"/>
            <NumberField form={form} field={"size:" + id} label="Человек" max={100}/>
            <label className={k.full}>Куда посадить
              {tableChoice(id, "компании " + (id + 1))}
            </label>
          </div>
          {actions.remove(id, title)}
        </div>)}
        {actions.add("Добавить компанию", { name: "", size: "2", table: "" })}
        {groups.some(g => g.table) && <button className={k.control}
          onClick={() => form.update(Object.fromEntries(groups.map(g => [g.field, ""])))}>Вернуть автоматическую рассадку</button>}
        {warning && <p role="status">{warning}</p>}
      </section>
    </div>
    <Result title="Столов в зале" value={warning ? "" : String(tables.length)} hint={warning}>
      <b>{guests} чел. · свободных мест: {spare}</b>
      {active && <label>Выберите компанию, затем нажмите на стол
        <select className={k.select} value={active.field} onChange={e => setPicked(e.target.value)}>
          {groups.map(g => <option key={g.field} value={g.field}>{g.title} · {g.size} чел.</option>)}
        </select>
      </label>}
      <div className={k.tables}>
        {tables.slice(0, 12).map((table, i) => <div key={i} className={k.table}>
          {active && <button className={k.assign} type="button" aria-label={"Посадить за стол " + (i + 1)}
            aria-pressed={table.groups.includes(active.id)}
            onClick={() => form.update({ [active.field]: String(i + 1) })}/>}
          <b>Стол {i + 1}</b>
          <small>{table.count} из {seats} мест</small>
          {seats <= 24 && <div aria-hidden>{Array.from({ length: seats }, (_, n) =>
            <i key={n} data-filled={n < table.count}/>)}</div>}
          {table.groups.map(id => <small key={id}>{groups[id].title} · {groups[id].size}</small>)}
        </div>)}
      </div>
      {tables.length > 12 && <details><summary>Остальные столы ({tables.length - 12})</summary>
        {lines.slice(12).map(line => <p key={line}>{line}</p>)}</details>}
      {linked.some(group => group.stale) ? <p role="status">Состав гостей изменился. Обновите список перед копированием.</p> :
        <Copy label="Скопировать рассадку" text={["План рассадки · " + guests + " чел.", ...lines].join("\n")}/>}
    </Result>
  </>;
}
