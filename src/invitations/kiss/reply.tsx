"use client";

import { useEffect, useRef } from "react";
import type { CoupleAttendanceCode, LanguageCode } from "@/entities/wedding/model";
import type { StudioPresentation } from "../contract";
import { designLayers } from "../layout-layers";
import s from "./reply.module.css";

const copy = {
  RU: {
    prompt: "Отметьте всех, кто придёт",
    decline: "Мы оба не сможем",
    welcome: "До встречи!",
    miss: "Обнимем в другой раз!",
  },
  EN: {
    prompt: "Select everyone who’s coming",
    decline: "Neither of us can come",
    welcome: "See you there!",
    miss: "We’ll save you a hug!",
  },
  ZH: {
    prompt: "请勾选所有出席的宾客",
    decline: "我们都无法出席",
    welcome: "婚礼上见！",
    miss: "下次见面再拥抱！",
  },
};

export function KissReply({ invitation, layout, demo, rehearsal, reply }: StudioPresentation) {
  const { part, words } = designLayers(layout);
  const title = invitation.headings?.RSVP || invitation.question || "RSVP";
  return <div className={s.press}>
    <div className={s.ticket}>
      <div className={s.sheet}>
        <h2 {...part("RSVP", "title")} data-long={title.length > 22 || undefined}>
          {words("RSVP", "title", title, !demo && !!(invitation.headings?.RSVP || invitation.question))}
        </h2>
        {rehearsal && !invitation.chapters.includes("RSVP") && <p data-rsvp-hidden="">Анкета скрыта от гостей.</p>}
        <div className={s.form} {...part("RSVP", "copy")}>{reply}</div>
      </div>
      <div className={s.stub} aria-hidden="true">
        <b>R·S·V·P</b>
        <svg viewBox="0 0 42 38" fill="currentColor">
          <path d="M22 37C18 33 0 21 1 11 2 0 15-2 21 10 27-4 42 0 41 12 40 22 28 30 22 37Z"/>
        </svg>
      </div>
    </div>
  </div>;
}

type Attendance = CoupleAttendanceCode | null;
const guests = ["PRIMARY", "PARTNER"] as const;

// Removing the final tick clears the answer. Only an explicit refusal means NONE.
export function punch(value: Attendance, choice: typeof guests[number] | "NONE"): Attendance {
  if (value === choice) return null;
  if (choice === "NONE" || !value || value === "NONE") return choice;
  if (value === "BOTH") return choice === "PRIMARY" ? "PARTNER" : "PRIMARY";
  return "BOTH";
}

export function KissSeats({ names, prompt, language, value, onChange }: {
  names: [string, string];
  prompt?: string;
  language: LanguageCode;
  value: Attendance;
  onChange: (choice: Attendance) => void;
}) {
  const t = copy[language];
  return <fieldset className={s.guests}>
    <legend>{prompt || t.prompt}</legend>
    {guests.map((choice, index) => <button key={choice} type="button" aria-label={names[index]}
      aria-pressed={value === "BOTH" || value === choice}
      onClick={() => onChange(punch(value, choice))}>{names[index]}</button>)}
    <button type="button" aria-pressed={value === "NONE"} onClick={() => onChange(punch(value, "NONE"))}>
      {t.decline}
    </button>
  </fieldset>;
}

export function KissReceipt({ attending, language }: { attending: boolean; language: LanguageCode }) {
  const receipt = useRef<HTMLDivElement>(null);
  useEffect(() => {
    receipt.current?.scrollIntoView({ block: "nearest", behavior: "instant" });
  }, []);
  return <div ref={receipt} className={s.receipt}>
    {attending ? <div className={s.stamp}>
      <svg viewBox="0 0 152 67" aria-hidden="true" fill="currentColor">
        <path d="M3 32C21 31 44 2 62 3 71 3 71 10 77 9 84 7 87 0 98 3 118 9 131 26 150 28 126 36 113 31 88 30 73 30 77 34 57 31 38 29 30 38 3 32Z"/>
        <path d="M8 36C25 38 44 31 61 36 86 41 91 29 118 35L143 33C126 39 111 64 79 65 41 66 29 43 8 36Z"/>
        <path fill="var(--paper)" d="m35 18 9 8-7-10 5 4-2-4 7 8-7-11-6 4m15-9 10 12-6-12m9-7 8 12-4-10m23 2-6 15 9-16m17 5-10 14 13-13m8 5-5 9 10-7M30 36l10 9-7-10 5 4-2-5m10-2 9 22-4-17 8 12-5-16m11 1 5 9-2-10m8 27-1-12 3 15m5-24 2 10 1-15m4 0 1 13 3-14m5 3-4 16 8-17m5 4 8-7-7 13m-4 11 16-14-14 17"/>
      </svg>
      {copy[language].welcome}
    </div> : <p>{copy[language].miss}</p>}
  </div>;
}
