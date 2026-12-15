"use client";

import { ChevronDown, RotateCcw, X } from "lucide-react";
import { useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

import type { LanguageCode, PersonalizedGuest } from "@/entities/wedding/model";
import { useWeddingStore } from "@/features/constructor/model/wedding-store";
import { InvitationPreview } from "./invitation-preview";
import s from "./rsvp-rehearsal.module.css";

const examples = {
  general: "Общая ссылка",
  personal: "Для гостя",
  couple: "Для пары",
} as const;
type Example = keyof typeof examples;

const sampleGuest: PersonalizedGuest = {
  id: "guest-preview", name: "Анна", partnerName: "", status: "PENDING", isCouple: false, magicToken: "",
};
const samples: Record<Example, PersonalizedGuest | null> = {
  general: null,
  personal: sampleGuest,
  couple: { ...sampleGuest, isCouple: true, partnerName: "Михаил" },
};

type Props = { open: boolean; onClose: () => void };

// Keep the invitation out of the editor's form styles. Each opening gets
// a fresh isolated session, never a guest record or a real link.
export function RsvpRehearsal({ open, onClose }: Props) {
  return open && typeof document !== "undefined"
    ? createPortal(<RehearsalDialog onClose={onClose} />, document.body)
    : null;
}

function RehearsalDialog({ onClose }: Pick<Props, "onClose">) {
  const initialLanguage = useWeddingStore(state => state.language);
  const [language, setLanguage] = useState(initialLanguage);
  const [example, setExample] = useState<Example>("general");
  const [attempt, setAttempt] = useState(0);
  const dialog = useRef<HTMLDialogElement>(null);
  const stage = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const node = dialog.current;
    const opener = document.activeElement;
    node?.showModal();
    return () => {
      node?.close();
      if (opener instanceof HTMLElement && opener.isConnected) opener.focus({ preventScroll: true });
    };
  }, []);

  useLayoutEffect(() => {
    stage.current?.scrollTo(0, 0);
  }, [example, attempt]);

  return (
    <dialog
      id="guest-questionnaire-preview"
      ref={dialog}
      className={s.dialog}
      aria-labelledby="guest-rehearsal-title"
      aria-describedby="guest-rehearsal-note"
      onCancel={event => { event.preventDefault(); onClose(); }}
      onClick={event => { if (event.target === event.currentTarget) onClose(); }}
    >
      <header className={s.header}>
        <div className={s.bar}>
          <h2 id="guest-rehearsal-title">Анкета гостя</h2>
          <label className={s.language}>
            <select aria-label="Язык анкеты" value={language}
              onChange={event => setLanguage(event.currentTarget.value as LanguageCode)}>
              <option value="RU" lang="ru">RU</option>
              <option value="EN" lang="en">EN</option>
              <option value="ZH" lang="zh">中文</option>
            </select>
            <ChevronDown size={15} aria-hidden />
          </label>
          <button type="button" className={s.close} aria-label="Закрыть пример" onClick={onClose}><X size={21} aria-hidden /></button>
        </div>
        <div className={s.examples} role="group" aria-label="Вид тестового приглашения">
          {(Object.keys(examples) as Example[]).map(key => (
            <button type="button" key={key} aria-pressed={example === key}
              onClick={() => setExample(key)}>{examples[key]}</button>
          ))}
        </div>
      </header>
      <div className={s.stage} ref={stage}
        onFocusCapture={event => {
          // A modal can clip the current step while the full viewport would not.
          if (!event.target.matches('[role="group"][tabindex="-1"]')) return;
          const box = event.target.getBoundingClientRect();
          const frame = event.currentTarget.getBoundingClientRect();
          if (box.top < frame.top || box.bottom > frame.bottom) {
            event.target.scrollIntoView({ block: "start", behavior: "instant" });
          }
        }}>
        <InvitationPreview key={example + attempt} rehearsalLanguage={language} personalizedGuest={samples[example]} />
      </div>
      <footer className={s.footer}>
        <p id="guest-rehearsal-note">Пробные ответы не сохраняются</p>
        <button type="button" onClick={() => setAttempt(n => n + 1)}>
          <RotateCcw size={15} aria-hidden /> Начать заново
        </button>
      </footer>
    </dialog>
  );
}
