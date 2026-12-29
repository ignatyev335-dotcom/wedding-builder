"use client";

import { RotateCcw } from "lucide-react";
import { closingLineLimit, headingLimit, type ContentBlockCode } from "@/entities/wedding/model";
import { rsvpText } from "@/entities/wedding/questionnaire";
import { kissQuestion } from "@/invitations/presets";
import { useWeddingStore } from "@/features/constructor/model/wedding-store";
import s from "./studio.module.css";
import c from "./studio-content.module.css";

const defaults = {
  FOOTER: "До встречи!", WELCOME: "Дорогие гости!", GALLERY: "Наша история", COUNTDOWN: "До свадьбы осталось",
  TIMELINE: "Программа дня", MAP: "Место встречи", TRANSFER: "Трансфер",
  DRESS_CODE: "Дресс-код", WISHLIST: "Наши пожелания", COORDINATOR: "Координатор свадьбы",
  FAQ: "Вопросы и ответы", RSVP: "Вы будете с нами?", POST_WEDDING: "Спасибо, что были рядом",
};

const tableDefaults = { ...defaults, TIMELINE: "Меню дня", POST_WEDDING: "Спасибо!" };
const kissDefaults = { ...defaults, WISHLIST: "Пожелания", RSVP: kissQuestion, POST_WEDDING: "Спасибо!" };
const windowsDefaults = { ...defaults, TIMELINE: "Наш вечер", WISHLIST: "Пожелания", POST_WEDDING: "Спасибо!" };

export function ChapterHeading({code}: {code: ContentBlockCode | "POST_WEDDING" | "FOOTER"}) {
  const v = useWeddingStore();
  if (code === "CALENDAR") return null;
  if (v.currentTheme !== "EDITORIAL" && code !== "COUNTDOWN") return null;
  const duet = !!v.photoComposer?.edition;
  const edition = v.photoComposer?.edition;
  const headings = edition === "KISS" ? kissDefaults : edition === "WINDOWS" ? windowsDefaults : edition === "TABLE" ? tableDefaults : defaults;
  const fallback = code === "FOOTER" && edition === "GARDEN" ? "До встречи в саду!"
    : code === "FOOTER" && edition && ["UZOR", "UZOR7", "AMALFI", "OPERA", "FIELDS"].includes(edition) ? "С любовью"
    : code === "RSVP" ? rsvpText(v.rsvpQuestionSettings, "attendance", headings.RSVP)
    : code === "COORDINATOR" ? v.coordinatorRole.trim() || defaults.COORDINATOR
    : duet || code === "COUNTDOWN" ? headings[code] : "По умолчанию";
  const value = code === "COUNTDOWN" ? (v.countdownTitle === fallback ? "" : v.countdownTitle) : v.blockHeadings?.[code] ?? "";
  const change = (text: string) => {
    if (code === "COUNTDOWN") v.setCountdownTitle(text || fallback);
    else v.setBlockHeading(code, text);
  };
  return <div className={c.headingField}>
    <label className={s.field}>
      <span>{code === "FOOTER" ? "Финальная фраза" : code === "WELCOME" ? "Заголовок для общей ссылки" : "Заголовок"}</span>
      <input type="text" name={"heading-" + code} value={value}
        maxLength={code === "FOOTER" ? closingLineLimit : headingLimit} placeholder={fallback} onChange={event => change(event.currentTarget.value)}
        onBlur={() => { if (value !== value.trim()) change(value.trim()); }}/>
    </label>
    {value && <button type="button" className={s.icon}
      title="Вернуть исходный заголовок" aria-label="Вернуть исходный заголовок"
      onClick={() => change("")}><RotateCcw size={17}/></button>}
    {code === "FOOTER" && <small className={s.caption}>Очистите поле, чтобы вернуть «{fallback}».</small>}
    {code === "WELCOME" && <small className={s.caption}>По личной ссылке гость увидит своё обращение.</small>}
  </div>;
}
