import type { ReactNode } from "react";
import { coupleCopy, coupleOptions } from "./attendance";
import type { CoupleAttendanceCode, LanguageCode } from "@/entities/wedding/model";

export type CoupleChoiceProps = {
  names: [string, string];
  prompt?: string;
  language: LanguageCode;
  value: CoupleAttendanceCode | null;
  onChange: (choice: CoupleAttendanceCode | null) => void;
};

export function CoupleChoice({ names, prompt, language, value, onChange, className, children }:
  CoupleChoiceProps & { className: string; children?: ReactNode }) {
  const t = coupleCopy[language];
  const options = coupleOptions(names, language);
  return <fieldset className={className} aria-label={prompt ? undefined : t.group}>
    {prompt && <legend>{prompt}</legend>}
    <div>
      {options.map(([code, label]) => <button key={code} type="button" aria-pressed={value === code}
        onClick={() => onChange(code)}>{label}</button>)}
      {children}
    </div>
  </fieldset>;
}
