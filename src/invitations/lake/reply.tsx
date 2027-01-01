"use client";

import { useEffect, useRef, useState } from "react";
import type { CoupleAttendanceCode, LanguageCode } from "@/entities/wedding/model";
import type { StudioPresentation } from "../contract";
import { designLayers } from "../layout-layers";
import { coupleInstructions, weddingQuestion } from "@/invitations/attendance";
import s from "./reply.module.css";

const lines = {
  RU: {
    prompt: coupleInstructions.LAKE,
    yes: "Буду", no: "Не смогу",
    accepted: "Как мы рады!", declined: "Спасибо за ответ!",
  },
  EN: {
    prompt: "Please reply for each guest",
    yes: "Coming", no: "Can’t come",
    accepted: "We’re so happy!", declined: "We’ll miss you!",
  },
  ZH: {
    prompt: "请分别为每位宾客回复",
    yes: "我会出席", no: "无法出席",
    accepted: "真高兴你能来！", declined: "我们会想念你！",
  },
};

export function LakeReply({ invitation, layout, demo, rehearsal, reply }: StudioPresentation) {
  const { part, words } = designLayers(layout);
  const title = invitation.headings?.RSVP || invitation.question;
  return <div className={s.shore}>
    <div className={s.plume} aria-hidden="true">
      <span />
      <svg viewBox="0 0 270 42" fill="none" stroke="currentColor">
        <ellipse cx="135" cy="21" rx="76" ry="7" />
        <path d="M92 9C-47 15 32 41 181 33M171 8C258 11 280 26 205 31M27 13 9 15M204 36l30-4M81 36l-27-3" />
      </svg>
    </div>
    <h2 {...part("RSVP","title")} data-long={title.length > 23 || undefined}>
      {words("RSVP","title",title || weddingQuestion,!demo && !!title)}
    </h2>
    {rehearsal && !invitation.chapters.includes("RSVP") && <p data-rsvp-hidden="">Анкета скрыта от гостей.</p>}
    <div className={s.form} {...part("RSVP", "copy")}>{reply}</div>
  </div>;
}

type Choice = CoupleAttendanceCode | null;
type Pair = [boolean | null, boolean | null];
const saved: Record<CoupleAttendanceCode, Pair> = {
  PRIMARY: [true, false], PARTNER: [false, true], BOTH: [true, true], NONE: [false, false],
};

// An unanswered line must never be treated as a decline by the shared questionnaire.
export function attendance([first, second]: Pair): Choice {
  if (first === null || second === null) return null;
  return first ? (second ? "BOTH" : "PRIMARY") : (second ? "PARTNER" : "NONE");
}

export function LakeGuests({ names, prompt, language, value, onChange }: {
  names: [string, string];
  prompt?: string;
  language: LanguageCode;
  value: Choice;
  onChange: (choice: Choice) => void;
}) {
  const [pending, setPending] = useState<Pair>([null, null]);
  const answers = value ? saved[value] : pending;
  const t = lines[language];
  function choose(index: number, coming: boolean) {
    const next: Pair = [...answers];
    next[index] = coming;
    const complete = attendance(next);
    setPending(complete ? [null, null] : next);
    onChange(complete);
  }
  return <div className={s.guests} lang={language === "ZH" ? "zh" : language.toLowerCase()}>
    <p>{prompt || t.prompt}</p>
    {names.map((name, i) => <fieldset key={i}>
      <legend>{name}</legend>
      <div>
        {[t.yes, t.no].map((text, option) => <button key={text} type="button"
          aria-label={name + " — " + text} aria-pressed={answers[i] === (option === 0)}
          onClick={() => choose(i, option === 0)}>{text}</button>)}
      </div>
    </fieldset>)}
  </div>;
}

export function LakeReceipt({ attending, language }: { attending: boolean; language: LanguageCode }) {
  const mark = useRef<HTMLDivElement>(null);
  useEffect(() => {
    mark.current?.scrollIntoView({ block: "nearest", behavior: "instant" });
  }, []);
  const t = lines[language];
  return <div ref={mark} className={s.receipt}>
    <p>{attending ? t.accepted : t.declined}</p>
    <svg viewBox="0 0 240 39" fill="none" stroke="currentColor" strokeLinecap="round" aria-hidden="true">
      <path pathLength="1" d="M4 28C39 20 57 23 98 21C155 18 143-9 118 11S76 43 118 30C139 23 152 14 150 18S134 27 147 25C177 19 200 17 236 22" />
    </svg>
  </div>;
}
