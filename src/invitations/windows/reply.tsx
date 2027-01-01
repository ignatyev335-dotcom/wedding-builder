"use client";

import { useEffect, useRef } from "react";
import type { CoupleAttendanceCode, LanguageCode } from "@/entities/wedding/model";
import type { StudioPresentation } from "../contract";
import { designLayers } from "../layout-layers";
import { coupleInstructions, weddingQuestion } from "@/invitations/attendance";
import s from "./reply.module.css";

const copy = {
  RU: {
    light: coupleInstructions.WINDOWS,
    decline: "Не сможем прийти",
    welcome: "До встречи на свадьбе!",
    miss: "Спасибо за ответ!",
  },
  EN: {
    light: "Light a window for each person coming",
    decline: "Neither of us can come",
    welcome: "See you at the wedding!",
    miss: "We’ll miss you.",
  },
  ZH: {
    light: "为每位出席的宾客点亮一扇窗",
    decline: "我们都无法出席",
    welcome: "婚礼上见！",
    miss: "我们会想念您。",
  },
};

export function WindowsReply({ invitation, layout, demo, rehearsal, reply }: StudioPresentation) {
  const { part, words } = designLayers(layout);
  const title = invitation.headings?.RSVP || invitation.question;
  return <div className={s.courtyard}>
    <h2 {...part("RSVP","title")}>{words("RSVP","title",title || weddingQuestion, !demo && !!title)}</h2>
    {rehearsal && !invitation.chapters.includes("RSVP") && <p data-rsvp-hidden="">Анкета скрыта от гостей.</p>}
    <div className={s.form} {...part("RSVP","copy")}>{reply}</div>
  </div>;
}

function Curtain() {
  return <g>
    <path d="M0 16H42Q41 81 13 113Q25 123 26 152H0Z" fill="currentColor"/>
    <path d="M34 28Q33 74 9 112Q21 129 19 152H11Q13 129 5 113Q19 81 22 28Z" fill="#341633" opacity=".34"/>
    <path d="M41 28Q40 82 12 113Q25 126 25 152M0 114L16 111" stroke="#ffe0a2" strokeWidth="1.8" fill="none" opacity=".55"/>
  </g>;
}

// The same window lives inside the existing yes button and each named toggle.
// Only the pressed state switches the light. The next step still submits the RSVP.
export function WindowsLight() {
  return <span className={s.balcony} aria-hidden="true">
    <span className={s.room}>
      <span className={s.lamplight}/>
      <svg viewBox="0 0 144 152" preserveAspectRatio="none" fill="none">
        <Curtain/><g transform="translate(144) scale(-1 1)"><Curtain/></g>
        <g stroke="#352439" strokeWidth="3" strokeLinecap="round">
          <path d="M0 53H144M72 52V0M72 52L22 11M72 52L122 11M26 53V152M118 53V152"/>
          <path d="M1 51H143M24 53V152M116 53V152" stroke="#ffda88" strokeWidth="1" opacity=".7"/>
        </g>
        <g stroke="#493045" strokeWidth="2">
          <path d="M72 54V76"/>
          <path d="M68 79Q72 67 76 79" fill="#d29557"/>
          <ellipse cx="72" cy="93" rx="20" ry="3" fill="#e69f56"/>
          <circle className={s.bulb} cx="72" cy="94" r="6" strokeWidth="1"/>
          <path className={s.shade} d="M52 93Q58 92 61 80Q72 76 83 80Q86 92 92 93Z" strokeLinejoin="round"/>
          <path d="M60 90Q62 89 64 82L78 81" stroke="#fff1ce" strokeWidth="1.8" opacity=".68"/>
        </g>
      </svg>
    </span>
  </span>;
}

type Attendance = CoupleAttendanceCode | null;
const guests = ["PRIMARY","PARTNER"] as const;

export function toggleWindow(value: Attendance, guest: typeof guests[number]): Attendance {
  if (value === "BOTH") return guest === "PRIMARY" ? "PARTNER" : "PRIMARY";
  if (value === guest) return null;
  if (value === "NONE" || value === null) return guest;
  return "BOTH";
}

export function WindowsSeats({ names, prompt, language, value, onChange }: {
  names: [string, string];
  prompt?: string;
  language: LanguageCode;
  value: Attendance;
  onChange: (choice: Attendance) => void;
}) {
  const t = copy[language];
  return <fieldset className={s.pair}>
    <legend>{prompt || t.light}</legend>
    <div className={s.neighbours}>
      {guests.map((guest, index) => <button key={guest} type="button" aria-label={names[index]}
        aria-pressed={value === "BOTH" || value === guest} onClick={() => onChange(toggleWindow(value,guest))}>
        <WindowsLight/><span>{names[index]}</span>
      </button>)}
    </div>
    <button type="button" aria-pressed={value === "NONE"} onClick={() => onChange(value === "NONE" ? null : "NONE")}>
      {t.decline}
    </button>
  </fieldset>;
}

export function WindowsReceipt({ attending, language }: { attending: boolean; language: LanguageCode }) {
  const receipt = useRef<HTMLDivElement>(null);
  useEffect(() => {
    receipt.current?.scrollIntoView({ block: "nearest", behavior: "instant" });
  }, []);
  return <div className={s.receipt} ref={receipt}>
    {attending && <div className={s.dinner} aria-hidden="true"/>}
    <p>{attending ? copy[language].welcome : copy[language].miss}</p>
  </div>;
}
