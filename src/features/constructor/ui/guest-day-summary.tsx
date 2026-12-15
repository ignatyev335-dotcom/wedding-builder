"use client";

import { ChevronRight, Clock3, Phone, UserRound } from "lucide-react";
import { useEffect, useId, useState, type ReactNode } from "react";
import { useShallow } from "zustand/react/shallow";

import { coordinatorNumber } from "@/entities/wedding/coordinator";
import { useWeddingStore } from "@/features/constructor/model/wedding-store";

import { afterWedding } from "./theme/invitation-time";
import s from "./guest-day-summary.module.css";

type GuestDayBlock = "TIMELINE" | "COORDINATOR";
const agendaLimit = 4;
const plural = new Intl.PluralRules("ru");
const clock = /^(?:[01]\d|2[0-3]):[0-5]\d(?::[0-5]\d)?$/;

function moreEvents(count: number) {
  const category = plural.select(count);
  return `Ещё ${count} ${category === "one" ? "событие" : category === "few" ? "события" : "событий"}`;
}

function Sheet({ block, title, action, open, children }: {
  block: GuestDayBlock; title: string; action: string; open: () => void; children: ReactNode;
}) {
  const heading = useId();
  return <section className={s.sheet} data-guest-day-block={block} aria-labelledby={heading}>
    <header className={s.heading}>
      {block === "TIMELINE" ? <Clock3 size={18} aria-hidden="true" /> : <UserRound size={18} aria-hidden="true" />}
      <h2 id={heading}>{title}</h2>
    </header>
    <div className={s.body}>{children}</div>
    <footer className={s.footer}>
      <button type="button" className={s.action} data-guest-day-open={block} onClick={open}>
        {action} <ChevronRight size={17} aria-hidden="true" />
      </button>
    </footer>
  </section>;
}

/** Owner-only summary. Editing, saving and publishing are still handled by Studio. */
export function GuestDaySummary({ onOpen }: { onOpen: (block: GuestDayBlock) => void }) {
  const day = useWeddingStore(useShallow(state => ({
    events: state.timelineEvents,
    timelineEnabled: state.moduleVisibility.TIMELINE,
    platformTimelineEnabled: state.platformContent.timelineEnabled,
    contactHidden: state.hiddenBlocks?.includes("COORDINATOR"),
    name: state.coordinatorName.trim(),
    role: state.coordinatorRole.trim(),
    phone: state.coordinatorPhone.trim(),
    date: state.weddingDate,
    after: state.postWeddingMode,
    autoAfter: state.postWeddingAutoEnabled,
  })));
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!day.autoAfter || day.after) return;
    const timer = window.setInterval(() => setNow(Date.now()), 60_000);
    return () => window.clearInterval(timer);
  }, [day.after, day.autoAfter]);

  const after = day.after || (day.autoAfter && afterWedding(day.date, now));
  const agendaNote = !day.platformTimelineEnabled ? "Программа отключена для этого сайта."
    : !day.timelineEnabled ? "Программа скрыта гостям. Видимость можно изменить в настройках."
    : after ? "Программа скрыта в режиме «После свадьбы»." : null;
  const contactNote = day.contactHidden ? "Контакт скрыт гостям. Видимость можно изменить в настройках."
    : after ? "Контакт скрыт в режиме «После свадьбы»."
    : !day.name ? "Добавьте имя координатора, чтобы контакт появился в приглашении." : null;
  const events = day.events.filter(event => event.title.trim() || event.time.trim());

  return <div className={s.summary} data-guest-day-summary="">
    <div className={s.layout}>
      <Sheet block="TIMELINE" title="Программа для гостей" action="Настроить программу" open={() => onOpen("TIMELINE")}>
        {agendaNote ? <p className={s.note}>{agendaNote}</p> : events.length ? <>
          <ol className={s.agenda} role="list">
            {events.slice(0, agendaLimit).map(event => {
              const time = event.time.trim();
              return <li key={event.id}>
                {clock.test(time) ? <time dateTime={time}>{time}</time>
                  : time ? <span className={s.clock}>{time}</span>
                  : <span className={s.noTime} aria-label="Время не указано" title="Время не указано">—</span>}
                <span className={s.event}>{event.title.trim() || "Без названия"}</span>
              </li>;
            })}
          </ol>
          {events.length > agendaLimit && <p className={s.more}>{moreEvents(events.length - agendaLimit)}</p>}
        </> : <p className={s.note}>Событий пока нет. Добавьте, например, сбор гостей или церемонию.</p>}
      </Sheet>

      <Sheet block="COORDINATOR" title="Контакт для гостей" action="Настроить контакт" open={() => onOpen("COORDINATOR")}>
        {contactNote ? <p className={s.note}>{contactNote}</p> : <div className={s.contact}>
          <div className={s.letter} aria-hidden="true">
            {day.name.split(/\s+/).slice(0, 2).map(part => Array.from(part)[0]).join("").toUpperCase()}
          </div>
          <div className={s.identity}>
            <strong>{day.name}</strong>
            <p>{day.role || "Координатор свадьбы"}</p>
          </div>
          <div className={s.phone}>
            <Phone size={15} aria-hidden="true" />
            <span>{coordinatorNumber(day.phone) ? day.phone : day.phone
              ? "Проверьте номер в настройках" : "Телефон не указан"}</span>
          </div>
        </div>}
      </Sheet>
    </div>
  </div>;
}
