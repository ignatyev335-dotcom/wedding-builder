import { cake, catering, seating, shuttles } from "./calculators";
import { Copy } from "./copy";
import { rub } from "./plan";
import { GuestCount, NumberField, Result, TextField, rowActions, type Form } from "./plan-controls";
import s from "./planning.module.css";
import k from "./planner-kit.module.css";

const kg = (weight: number) => (weight / 1000).toLocaleString("ru-RU") + " кг";

export function Cake(form: Form) {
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
      copy="Скопировать заказ"/>
  </>;
}

export function Menu(form: Form) {
  const { guests, items, invalid, weight } = catering(form.values);
  const included = items.filter(item => item.count);
  return <>
    <div className={s.fields}>
      <h2>Заказ для ресторана</h2>
      <div className={s.grid}>
        <GuestCount form={form}/>
        <NumberField form={form} field="reserve" max={100} label="Запас, %"/>
      </div>
      <p>Здесь примерные порции. Подставьте выход блюда из меню ресторана. Для индивидуальной подачи укажите одинаковый вес в обоих полях. Чтобы убрать блюдо, поставьте 0 в первом поле.</p>
      {items.map(({ id, name, portion, dish, count }) => <section key={id}>
        <h2>{name}<small>{!portion ? "Без заказа" : !dish ? "Нужен вес блюда" : count ? count + " шт." : ""}</small></h2>
        <div className={s.grid}>
          <NumberField form={form} field={"portion:" + id} label="На человека, г" initial={portion} max={10000}/>
          <NumberField form={form} field={"dish:" + id} label="Одно блюдо, г" initial={dish} max={10000}/>
        </div>
      </section>)}
    </div>
    <Result title="Общий вес заказа" value={weight && !invalid ? kg(weight) : ""}
      hint={invalid ? "Проверьте вес блюд в меню." : "Укажите число гостей и выберите хотя бы одно блюдо."}
      lines={["Гостей: " + guests, ...included.map(i => i.name + ": " + i.count + " × " + i.dish + " г = " + kg(i.weight)),
        "На человека с округлением: " + Math.round(weight / (guests || 1)) + " г"]} copy="Скопировать меню"/>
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
      <p>Один рейс везёт одну группу в одну сторону. При одновременном выезде каждой группе нужна отдельная машина. Ожидание и подача в стоимость не входят.</p>
    </div>
    <Result title="Всего рейсов" value={trips ? String(trips) : ""} hint="Укажите число пассажиров и вместимость машины."
      lines={["Мест в машине: " + seats, ...legs.map((leg, i) => (i ? "Обратно" : "На площадку") + ": " +
        (leg.trips ? leg.count + " чел., рейсов: " + leg.trips + ", свободно мест: " + leg.spare : "не нужно")),
        ...(cost ? ["Итого: " + rub(cost)] : [])]} copy="Скопировать для перевозчика"/>
  </>;
}

export function Seating(form: Form) {
  const v = form.values;
  const { guests, seats, tables, groups, warning, spare } = seating(v);
  const actions = rowActions(form, groups.map(({ id }) => ({ name: v["name:" + id] ?? "", size: v["size:" + id] ?? "" })));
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
      <section className={k.stack}>
        <h2>Кого посадить вместе</h2>
        <p>Укажите компании из общего числа гостей, без имён и контактов. Остальных распределим по свободным местам.</p>
        {groups.map(({ id, title }) => <div key={id} className={s.expense}>
          <div className={s.grid}>
            <TextField form={form} field={"name:" + id} label={"Компания " + (id + 1)} placeholder="Друзья"/>
            <NumberField form={form} field={"size:" + id} label="Человек" max={100}/>
          </div>
          {actions.remove(id, title)}
        </div>)}
        {actions.add("Добавить компанию", { name: "", size: "2" })}
      </section>
    </div>
    <Result title="Столов в зале" value={warning ? "" : String(tables.length)} hint={warning}>
      <b>{guests} чел. · свободных мест: {spare}</b>
      <div className={k.tables}>
        {tables.slice(0, 12).map((table, i) => <div key={i} className={k.table}>
          <b>Стол {i + 1}</b>
          <small>{table.count} из {seats} мест</small>
          {seats <= 24 && <div aria-hidden>{Array.from({ length: seats }, (_, n) =>
            <i key={n} data-filled={n < table.count}/>)}</div>}
          {table.groups.map(id => <small key={id}>{groups[id].title} · {groups[id].size}</small>)}
        </div>)}
      </div>
      {tables.length > 12 && <details><summary>Остальные столы ({tables.length - 12})</summary>
        {lines.slice(12).map(line => <p key={line}>{line}</p>)}</details>}
      <Copy label="Скопировать рассадку" text={["План рассадки · " + guests + " чел.", ...lines].join("\n")}/>
    </Result>
  </>;
}
