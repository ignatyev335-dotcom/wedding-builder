import { useEffect, useRef } from "react";
import type { CoupleAttendanceCode, LanguageCode } from "@/entities/wedding/model";
import { coupleInstructions } from "@/invitations/attendance";
import s from "./reply.module.css";

type Attendance = CoupleAttendanceCode | null;
type Choice = Exclude<CoupleAttendanceCode, "BOTH">;

const copy = {
  RU: { prompt: coupleInstructions.VOW, pick: "Выбрать", coming: "Буду!", absent: "Не сможем прийти" },
  EN: { prompt: "Choose the names of those who will join us.", pick: "Select", coming: "I’ll be there!", absent: "Neither of us" },
  ZH: { prompt: "请选择出席的宾客。", pick: "选择", coming: "会出席", absent: "都无法出席" },
};

// Unchecking the last name does not mean a refusal. Only the explicit
// decline option should skip the remaining questions and submit NONE.
export function togglePlace(current: Attendance, place: Choice): Attendance {
  if (place === current) return null;
  if (place === "NONE" || !current || current === "NONE") return place;
  if (current === "BOTH") return place === "PRIMARY" ? "PARTNER" : "PRIMARY";
  return "BOTH";
}

export function VowPlaces({ names, prompt, language, value, onChange }: {
  names: [string, string];
  prompt?: string;
  language: LanguageCode;
  value: Attendance;
  onChange: (choice: Attendance) => void;
}) {
  const t = copy[language];
  const longest = Math.max(...names.map(name => Array.from(name).length));
  return (
    <fieldset className={s.attendance}>
      <legend>{prompt || t.prompt}</legend>
      <div className={s.places} data-stacked={longest > 10 || undefined}>
        {(["PRIMARY", "PARTNER"] as const).map((place, i) => (
          <label key={place} className={s.place}>
            <input type="checkbox" aria-label={names[i]}
              checked={value === place || value === "BOTH"}
              onChange={() => onChange(togglePlace(value, place))} />
            <span className={s.card} aria-hidden="true" data-long={longest > 6 || undefined}>
              <span><b>{names[i]}</b><i>{t.pick}</i></span>
              <span className={s.back}><b>{names[i]}</b><i>{t.coming}</i></span>
            </span>
          </label>
        ))}
      </div>
      <label className={s.absent}>
        <input type="checkbox" checked={value === "NONE"} onChange={() => onChange(togglePlace(value, "NONE"))} />
        {t.absent}
      </label>
    </fieldset>
  );
}

export function VowEnvelope({ names }: { names: [string, string] }) {
  const initials = names.map(name => Array.from(name.trim())[0]).filter(Boolean).join(" ");
  const envelope = useRef<HTMLDivElement>(null);
  useEffect(() => {
    // When the last step was long, the shorter receipt can be above the viewport.
    envelope.current?.scrollIntoView({ block: "nearest", behavior: "instant" });
  }, []);
  return <div ref={envelope} className={s.envelope} aria-hidden="true">
    <span>{initials || "♡"}</span>
  </div>;
}
