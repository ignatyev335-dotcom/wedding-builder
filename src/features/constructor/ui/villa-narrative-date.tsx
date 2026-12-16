"use client";

import Image from "next/image";
import { useEffect, useState } from "react";

import type { LanguageCode } from "@/entities/wedding/model";
import { weddingCopy } from "@/features/wedding/lib/wedding-copy";
import { ceremonyStart, invitationDay } from "./theme/invitation-time";
import { VillaCalendar, VillaCountdown } from "./theme/villa-chapters";
import { VillaOliveBranch } from "./villa-narrative-rsvp";
import s from "./villa-narrative-date.module.css";

const dayTitles = { RU: "День нашей свадьбы", EN: "Our wedding day", ZH: "我们的婚礼日" };
const timerTitles = { RU: "До свадьбы осталось", EN: "Until our wedding", ZH: "距离婚礼还有" };

type Scene = { language: LanguageCode; id?: string };

export function VillaNarrativeGreeting({ heading, text, id, language }: Scene & {
  heading: string; text: string;
}) {
  const title = heading?.trim() || weddingCopy[language].dearGuests;
  return (
    <section id={id} tabIndex={-1} data-vowly-block="WELCOME" className={s.welcome}>
      <div className={s.letter}>
        <VillaOliveBranch className={s.letterBranch}/>
        <h2 dir="auto" className={s.hand} data-long={title.length > 32 || undefined}>{title}</h2>
        <p dir="auto">{text?.trim() || weddingCopy[language].welcome}</p>
        <Image alt="" width={1152} height={384} unoptimized loading="lazy"
          src="/vowly/villa/narrative-etching.webp" className={s.etching}/>
      </div>
    </section>
  );
}

// Keep the clock local to the four numbers. Opening the letter or changing the
// ceremony in the builder must not restart the rest of the invitation.
function TimeLeft({ target, language }: { target: number; language: LanguageCode }) {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    let timer: number;
    const tick = () => {
      window.clearTimeout(timer);
      if (document.hidden) return;
      const timestamp = Date.now();
      setNow(timestamp);
      if (timestamp < target) timer = window.setTimeout(tick, 1000 - timestamp % 1000);
    };
    document.addEventListener("visibilitychange", tick);
    tick();
    return () => {
      document.removeEventListener("visibilitychange", tick);
      window.clearTimeout(timer);
    };
  }, [target]);

  const seconds = Math.max(0, Math.ceil((target - now) / 1000));
  return <VillaCountdown language={language} values={[
    Math.floor(seconds / 86400), Math.floor(seconds / 3600) % 24, Math.floor(seconds / 60) % 60, seconds % 60,
  ]}/>;
}

function Laurel() {
  return (
    <svg className={s.laurel} viewBox="0 0 114 28" aria-hidden="true" fill="none" stroke="currentColor">
      {["", "translate(114 0) scale(-1 1)"].map(transform => (
        <g key={transform} transform={transform}>
          <path d="M56 18C38 11 22 17 4 9m50 7Q41 17 30 22"/>
          <path fill="currentColor" stroke="none" d="M18 13Q6 13 1 5Q15 7 18 13Zm11 1Q21 13 16 4Q26 6 29 14Zm11 0Q31 12 28 3Q36 6 40 14Zm10 2Q43 10 42 5Q50 9 50 16ZM27 15Q19 22 12 20Q16 16 27 15Zm12 0Q31 22 24 22Q27 18 39 15Zm12 2Q44 23 37 25Q41 18 51 17Z"/>
        </g>
      ))}
      <path d="m57 13 3 6-3 6-3-6ZM57 3v6"/>
    </svg>
  );
}

// A movable countdown can share the calendar spread only when it is next in
// the couple's actual order. Neither piece reserves space when it is hidden.
export function VillaNarrativeDate({ language, id, weddingDate, ceremonyTime, countdownTitle,
  showCalendar, showCountdown }: Scene & {
  weddingDate: string; ceremonyTime: string; countdownTitle: string; showCalendar: boolean; showCountdown: boolean;
}) {
  const date = showCalendar ? invitationDay(weddingDate) : null;
  const target = showCountdown ? ceremonyStart(weddingDate, ceremonyTime) : 0;
  if (!date && !target) return null;
  const customTitle = countdownTitle?.trim();
  const title = !customTitle || customTitle === timerTitles.RU ? timerTitles[language] : customTitle;
  return (
    <div className={s.dates} data-villa-date-spread={date && target ? "paired" : date ? "calendar" : "timer"}>
      <div className={s.spread}>
        {date && (
          <section className={s.calendar}>
            <VillaOliveBranch className={s.calendarBranch}/>
            <h2 className={s.hand}>{dayTitles[language]}</h2>
            <VillaCalendar date={date} language={language}/>
          </section>
        )}
        {target !== 0 && (
          <section className={s.arch} data-vowly-block="COUNTDOWN" id={id} tabIndex={-1}>
            <svg className={s.star} viewBox="0 0 32 32" stroke="currentColor" fill="none" aria-hidden="true">
              <path d="M1 16h30M16 3v26M9 9l14 14m0-14L9 23"/>
              <path d="M16 9l3 7-3 7-3-7Z" fill="currentColor"/>
            </svg>
            <h2 dir="auto" data-long={title.length > 32 || undefined}>{title}</h2>
            <TimeLeft key={target} target={target} language={language}/>
            <Laurel/>
          </section>
        )}
      </div>
    </div>
  );
}
