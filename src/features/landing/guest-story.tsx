"use client";

import { ArrowUpRight, Check, X } from "lucide-react";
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
  ["day", "Программа", "Поставьте на первое место расписание или адрес с картой. Добавьте палитру дресс-кода и музыку. Выберите вид календаря и обратного отсчёта, а лишние разделы скройте."],
  ["share", "Ссылка", "После публикации отправьте ссылку в чат или напечатайте QR-код на открытке. Можно сделать именные приглашения и защитить страницу PIN-кодом. Сам код отправьте отдельно."],
  ["answers", "Ответы", "Уточните, кто придёт с парой, что выбрать на ужин и кому нужен трансфер. Ответы появятся в списке гостей. Его можно скачать в формате CSV."],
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
  return (
    <>
      <span className={s.minor}>Пример анкеты</span>
      <p className={s.title}>{copy.attendingQuestion}</p>
      <div className={s.vote} role="group" aria-label={copy.attendingQuestion}>
        <button type="button" onClick={() => setAnswer(true)} aria-pressed={answer === true}>
          <Check size={16} aria-hidden />{copy.accepted}
        </button>
        <button type="button" onClick={() => setAnswer(false)} aria-pressed={answer === false}>
          <X size={16} aria-hidden />{copy.declined}
        </button>
      </div>
      <div className={s.result}>
        <p>В списке гостей</p>
        <p>Марина <span role="status">{answer === null ? "Ждём ответ" : answer ? "Придёт" : "Не придёт"}</span></p>
      </div>
      <span className={s.minor}>Это пример. Ответ никуда не отправится.</span>
    </>
  );
}

export function GuestStory({ slug, ...agenda }: Props) {
  const [selected, setSelected] = useState<(typeof steps)[number][0]>("day");
  const [origin, setOrigin] = useState("");
  const href = "/demo/" + slug;
  const step = steps.find(([id]) => id === selected) ?? steps[0];

  return (
    <section className={s.features} id="features" aria-labelledby="guest-title" data-product-section="features">
      <div className={s.spread}>
        <div className={s.words}>
          <h2 id="guest-title">От приглашения до «Я приду»</h2>
          <div className={s.steps} role="group" aria-label="Что можно сделать в Vowly">
            {steps.map(([id, title]) => (
              <button key={id} type="button" aria-pressed={selected === id} aria-controls="guest-example"
                onClick={() => {
                  if (id === "share") setOrigin(window.location.origin);
                  setSelected(id);
                }}>{title}</button>
            ))}
          </div>
          <p aria-live="polite">{step[2]}</p>
          <Link href={href} prefetch={false}>Открыть пример целиком <ArrowUpRight size={17} aria-hidden /></Link>
        </div>
        <div className={s.example} id="guest-example" role="group" aria-label={`Пример: ${step[1]}`}>
          {selected === "day" && <Agenda {...agenda} />}
          {selected === "share" && <Link href={href} prefetch={false} className={s.qr}>
            <p className={s.title}>Приглашаем вас!</p>
            <QRCodeSVG value={origin + href} marginSize={4} size={184} level="M" fgColor="#44172a" aria-hidden />
            <p>Наведите камеру или нажмите, чтобы открыть пример приглашения.</p>
          </Link>}
          {selected === "answers" && <Reply />}
        </div>
      </div>
    </section>
  );
}
