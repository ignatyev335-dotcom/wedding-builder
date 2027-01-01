import { useEffect, useRef } from "react";
import type { CoupleAttendanceCode, LanguageCode } from "@/entities/wedding/model";
import type { StudioPresentation } from "../contract";
import { designLayers } from "../layout-layers";
import { coupleInstructions, weddingQuestion } from "@/invitations/attendance";
import s from "./reply.module.css";

const copy = {
  RU: {
    prompt: coupleInstructions.TABLE,
    decline: "Не сможем прийти",
    reserved: "Ваше место за нашим столом уже ждёт вас.",
    missing: "Спасибо за ответ!",
  },
  EN: {
    prompt: "Select everyone who will join us",
    decline: "Neither of us can come",
    reserved: "Your place at our table is waiting for you.",
    missing: "We’ll miss you.",
  },
  ZH: {
    prompt: "请选择出席婚礼的宾客",
    decline: "我们都无法出席",
    reserved: "我们已为您在婚宴上留好了位置。",
    missing: "我们会想念您。",
  },
};

function OliveSprig() {
  return <g>
    <path d="M56 35C51 28 26 33 11 12M33 27Q25 23 23 13M21 21Q14 21 9 18" fill="none" stroke="currentColor" strokeWidth="1.15"/>
    <path d="M18 19Q8 16 4 5Q15 9 18 19M23 15Q16 10 18 2Q25 6 23 15M14 20Q8 24 1 17Q9 16 14 20M32 27Q23 31 16 25Q24 23 32 27M42 30Q34 25 33 19Q42 22 42 30M44 31Q39 37 31 34Q37 30 44 31"/>
    <ellipse cx="30" cy="18" rx="3" ry="4.3" transform="rotate(-25 30 18)"/>
    <ellipse cx="23" cy="31" rx="3.6" ry="2.6" transform="rotate(18 23 31)"/>
  </g>;
}

export function TableReply({ invitation, layout, demo, rehearsal, reply }: StudioPresentation) {
  const { part, words } = designLayers(layout);
  const title = invitation.headings?.RSVP || invitation.question;
  return <div className={s.paper}>
    <svg aria-hidden="true" viewBox="0 0 100 38" className={s.olive}>
      <OliveSprig/><g transform="translate(100 0) scale(-1 1)"><OliveSprig/></g>
    </svg>
    <h2 {...part("RSVP","title")}>{words("RSVP","title",title || weddingQuestion, !demo && !!title)}</h2>
    {rehearsal && !invitation.chapters.includes("RSVP") && <p data-rsvp-hidden="">Анкета скрыта от гостей.</p>}
    <div className={s.sheet} {...part("RSVP","copy")}>{reply}</div>
  </div>;
}

type Attendance = CoupleAttendanceCode | null;
const seats = ["PRIMARY", "PARTNER"] as const;

// A blank reply stays undecided. Only the explicit decline skips the other questions.
export function markSeat(value: Attendance, seat: typeof seats[number]): Attendance {
  if (value === "BOTH") return seat === "PRIMARY" ? "PARTNER" : "PRIMARY";
  if (value === seat) return null;
  if (!value || value === "NONE") return seat;
  return "BOTH";
}

export function TableSeats({ names, prompt, language, value, onChange }: {
  names: [string, string];
  prompt?: string;
  language: LanguageCode;
  value: Attendance;
  onChange: (choice: Attendance) => void;
}) {
  const t = copy[language];
  return <fieldset className={s.guestList}>
    <legend>{prompt || t.prompt}</legend>
    <div className={s.places} data-long={names.some(name => Array.from(name).length > 9) || undefined}>
      {seats.map((seat, i) => <label key={seat} className={s.seat}>
        <input type="checkbox" aria-label={names[i]} checked={value === "BOTH" || value === seat}
          onChange={() => onChange(markSeat(value, seat))}/>
        <span aria-hidden="true" className={s.plate}>
          <svg viewBox="0 0 64 64" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
            <path d="M20 32H44M32 20V44" strokeWidth="2"/>
            <path d="M9 34Q14 34 24 47Q42 24 56 15" strokeWidth="4.5" pathLength="1"/>
          </svg>
        </span>
        <span className={s.name}>{names[i]}</span>
      </label>)}
    </div>
    <label className={s.decline}>
      <input type="checkbox" checked={value === "NONE"} onChange={() => onChange(value === "NONE" ? null : "NONE")}/>
      {t.decline}
    </label>
  </fieldset>;
}

export function TableReceipt({ attending, language }: { attending: boolean; language: LanguageCode }) {
  const receipt = useRef<HTMLDivElement>(null);
  useEffect(() => {
    receipt.current?.scrollIntoView({ block: "nearest", behavior: "instant" });
  }, []);
  return <div ref={receipt} className={s.receipt}>
    {attending && <div aria-hidden="true" className={s.candlelight}/>}
    <p>{attending ? copy[language].reserved : copy[language].missing}</p>
  </div>;
}
