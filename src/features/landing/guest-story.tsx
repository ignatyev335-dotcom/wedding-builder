"use client";

import { ArrowUpRight, Bus, Check, X } from "lucide-react";
import Link from "next/link";
import { QRCodeSVG } from "qrcode.react";
import { useState } from "react";

import type { TimelineEvent } from "@/entities/wedding/model";
import { weekStrip } from "@/features/constructor/ui/theme/guest-flow";
import { invitationDay } from "@/features/constructor/ui/theme/invitation-time";
import { weddingCopy } from "@/features/wedding/lib/wedding-copy";
import { displayDate } from "./try-on";
import s from "./guest-story.module.css";

type Props = { slug: string; date: string; events: TimelineEvent[]; venue: string; palette: string[] };
const steps = [
  ["answers", "Ответы", "Кто будет на ужине?", "Попробуйте ответить за Марину. Её выбор сразу появится в списке пары. Перед банкетом вы будете знать и количество гостей, и их предпочтения."],
  ["day", "Программа", "Во сколько церемония?", "Программа, адрес, дресс-код и контакты координатора остаются под рукой. Если время изменится, просто обновите приглашение по прежней ссылке."],
  ["share", "QR-код", "Как отправить?", "Поделитесь ссылкой в чате или напечатайте QR-код на бумажной открытке. Гость откроет ваш сайт в браузере, без приложения и регистрации."],
] as const;
const days = ["пн", "вт", "ср", "чт", "пт", "сб", "вс"];
const copy = weddingCopy.RU;

function Agenda({ date, events, venue, palette }: Omit<Props, "slug">) {
  const day = invitationDay(date);
  return (
    <>
      <p className={s.title}>{displayDate(date, "День свадьбы")}</p>
      {day && <div className={s.calendar} aria-hidden="true">
        {weekStrip(day).map((part, i) => <span key={days[i]}>
          {days[i]}<b data-wedding={part.getTime() === day.getTime()}>{part.getUTCDate()}</b>
        </span>)}
      </div>}
      <p>{venue}</p>
      <ol className={s.events}>
        {events.map(({ id, time, title }) => <li key={id}><time>{time}</time><span>{title}</span></li>)}
      </ol>
      <div className={s.palette}>Дресс-код
        {palette.map((color) => <span key={color} style={{ backgroundColor: color }} />)}
      </div>
    </>
  );
}

// The sample never submits data or touches the real invitation store.
function Reply() {
  const [answer, setAnswer] = useState<boolean | null>(null);
  const [ride, setRide] = useState(false);
  const [meal, setMeal] = useState("");
  return (
    <>
      <span className={s.minor}>Марина, приглашение для вас</span>
      <p className={s.title}>{copy.attendingQuestion}</p>
      <div className={s.vote} role="group" aria-label={copy.attendingQuestion}>
        <button type="button" onClick={() => setAnswer(true)} aria-pressed={answer === true}>
          <Check size={16} aria-hidden />{copy.accepted}
        </button>
        <button type="button" onClick={() => { setAnswer(false); setMeal(""); setRide(false); }} aria-pressed={answer === false}>
          <X size={16} aria-hidden />{copy.declined}
        </button>
      </div>
      {answer === true && <><label className={s.sampleMeal}>Выбор блюда
        <select value={meal} onChange={(event) => setMeal(event.currentTarget.value)}>
          <option value="">Не выбрано</option>
          <option>Ризотто</option>
          <option>Рыба</option>
          <option>Овощи</option>
        </select>
      </label>
      <label className={s.ride}><Bus size={17} aria-hidden/>Нужен трансфер<input type="checkbox" checked={ride} onChange={event => setRide(event.currentTarget.checked)}/></label></>}
      <div className={s.result}>
        <p>В кабинете пары</p>
        <p>Марина <span role="status">{answer === null ? "Ждём ответ" : answer ? ["Придёт", meal, ride && "Трансфер"].filter(Boolean).join(" · ") : "Не придёт"}</span></p>
      </div>
      <span className={s.minor}>Демо. Ваш ответ не сохраняется.</span>
    </>
  );
}

export function GuestStory({ slug, ...agenda }: Props) {
  const [selected, setSelected] = useState<(typeof steps)[number][0]>("answers");
  const [origin, setOrigin] = useState("");
  const href = "/demo/" + slug;
  const step = steps.find(([id]) => id === selected) ?? steps[0];

  return (
    <section className={s.features} id="how" aria-labelledby="guest-title" data-product-section="features">
      <div className={s.spread} id="features">
        <div className={s.words}>
          <p className={s.eyebrow}>Как это работает</p>
          <h2 id="guest-title" aria-live="polite">{step[2]}</h2>
          <div className={s.steps} role="group" aria-label="Что можно сделать в «Пара зовёт»">
            {steps.map(([id, title]) => (
              <button key={id} type="button" aria-pressed={selected === id} aria-controls="guest-example"
                onClick={() => {
                  if (id === "share") setOrigin(window.location.origin);
                  setSelected(id);
                }}>{title}</button>
            ))}
          </div>
          <p aria-live="polite">{step[3]}</p>
          <a href={href} target="_blank" rel="noopener">
            Открыть пример целиком <ArrowUpRight size={17} aria-hidden />
          </a>
        </div>
        <div className={s.example} id="guest-example" role="group" aria-label={`Пример: ${step[1]}`}>
          {selected === "day" && <Agenda {...agenda} />}
          {selected === "share" && <Link href={href} prefetch={false} className={s.qr}>
            <p className={s.title}>Приглашаем вас!</p>
            <QRCodeSVG value={origin + href} marginSize={4} size={184} level="M" fgColor="#44172a" aria-hidden />
            <p>Наведите камеру или нажмите, чтобы открыть пример приглашения.</p>
          </Link>}
          <div className={s.reply} hidden={selected !== "answers"}><Reply /></div>
        </div>
      </div>
    </section>
  );
}
