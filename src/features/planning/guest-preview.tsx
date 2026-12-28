import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Copy } from "./copy";
import { linkedGroups, menuLines, propose, type Source } from "./guest-plan";
import type { Values } from "./plan";
import s from "./planning.module.css";
import k from "./planner-kit.module.css";
import p from "./project.module.css";

type Props = { source: Source; values: Values; apply: (next: Values) => void };

export function GuestPreview({ source, values, apply }: Props) {
  const [replace, setReplace] = useState(false);
  const [pending, transition] = useTransition();
  const router = useRouter();
  const manual = source.tool === "seating" && Number(values.rows) > 0;
  const next = propose(source, values, manual && replace);
  const changed = Object.keys({ ...next, ...values }).some(key => next[key] !== values[key]);
  const current = linkedGroups(source, values);
  const stale = current.filter(g => g.stale).length;
  const count = source.tool === "transfer" ? source.passengers : source.accepted;
  const tooMany = count > 10000;
  const fields = source.tool === "drinks" ? [
    ["0:0", "Вода для всех"], ["2:0", "Игристое"], ["3:0", "Вино"], ["4:0", "Крепкое"],
  ].slice(0, values.softOnly === "yes" ? 1 : 4) : [
    [source.tool === "budget" ? "1" : "guests", source.tool === "transfer" ? "На площадку" : "Число гостей"],
  ];
  return <section className={p.preview} aria-label="Перенос ответов">
    <div className={p.heading}>
      <h2>Подтверждено мест: {source.accepted}</h2>
      <button className={k.control} disabled={pending} onClick={() => transition(() => router.refresh())}>
        {pending ? "Проверяем…" : "Обновить ответы"}
      </button>
    </div>
    <p>Анкет с подтверждением: {source.forms}. Перенос только по вашему выбору.</p>
    <dl>{fields.map(([id, label]) => <div key={id}>
      <dt>{label}</dt>
      <dd>{values[id] !== next[id] && (values[id] || "Не указано") + " → "}<strong>{next[id]}</strong></dd>
    </div>)}</dl>
    {source.tool === "budget" && changed && <p>Изменится только число гостей. Цену меню и другие расходы укажите ниже.</p>}
    {source.tool === "drinks" && <>
      <p>Анкеты без алкоголя: {source.drinks.NONE}. Без ответа: {source.noDrink}.</p>
      <p>{values.softOnly === "yes" ? "Включён режим без алкоголя. Перенесём только воду." :
        "Каждый вид считаем по числу анкет, где его выбрали. Ответ пары не удваиваем. Уточните число людей ниже."} Сок и цены не меняются.</p>
    </>}
    {source.tool === "menu" && <>
      {changed && <p>Сейчас: {menuLines(values).join(" · ") || "нет разбивки"}</p>}
      <p>По ответам: {menuLines(next).join(" · ") || "нет порций"}</p>
      {changed && <p>Разбивка заменится. Названия блюд, вес и запас останутся прежними.</p>}
    </>}
    {source.tool === "transfer" && <>
      <p>Заявок: {source.requests.length}. Анкет без ответа о транспорте: {source.noTransport}.</p>
      {source.requests.length > 0 && <details>
        <summary>Кому нужен трансфер</summary>
        <ol>{source.requests.map((name, i) => <li key={i}>{name}</li>)}</ol>
        <Copy label="Скопировать заявки" text={source.requests.join("\n")}/>
      </details>}
      <p>Считаем места на площадку для всех, кто придёт по этим заявкам. Направление и состав группы уточните у гостей. Обратный рейс не меняется.</p>
    </>}
    {source.tool === "seating" && <>
      <details>
        <summary>Кто придёт · групп: {source.parties.length}</summary>
        <ol>{source.parties.map(party => <li key={party.id}>{party.title}</li>)}</ol>
      </details>
      {stale > 0 && <p role="status">Изменились или выбыли группы: {stale}. Проверьте прежние назначения.</p>}
      {manual && <div className={s.task}><label>
        <input type="checkbox" checked={replace} onChange={e => setReplace(e.target.checked)}/>
        Заменить ручные компании ({values.rows}) и их назначения списком по именам
      </label></div>}
      {changed && <p>{manual && !replace ? "Обновится только число гостей. Состав компаний и столы останутся прежними." :
        current.length ? "Именной список заменится. Сохраним столы для тех же приглашений. Убранные вручную гости вернутся." :
          "Рассадим по именам. Пары и спутники останутся вместе."}</p>}
    </>}
    {tooMany ? <p role="alert">В расчёте доступно до 10 000 мест. Проверьте количество вручную.</p> :
      !source.forms && !Object.keys(values).length ? <p>Подтверждений пока нет. Можно заполнить расчёт вручную.</p> :
      changed ? <button className={s.action} disabled={pending} onClick={() => { apply(next); setReplace(false); }}>
        {manual && !replace ? "Применить только число гостей" : !source.forms ? "Применить нулевые значения" : "Применить к расчёту"}
      </button> : <strong role="status">{manual && !replace ? "Число гостей совпадает" : "Значения совпадают с ответами"}</strong>}
  </section>;
}
