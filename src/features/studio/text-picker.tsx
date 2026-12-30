"use client";

import { BookOpen, RotateCcw, X } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import type { InvitationTemplateOption } from "@/entities/wedding/model";
import { fieldTexts } from "./field-texts";
import { invitationChoices, invitationMoods, letterAudiences, letterChoices, type LetterAudience } from "./invitation-copy";
import { originalText, replaceText, type Replacement } from "./text-picker-state";
import s from "./studio.module.css";
import p from "./text-picker.module.css";

type Mood = typeof invitationMoods[number]["value"];
type Props = { value: string; change: (text: string) => void } & (
  | { field: "invitation"; one: string; two: string }
  | { field: "letter"; pair: boolean }
  | { field: keyof typeof fieldTexts }
);

const labels = {
  invitation: "Общий текст приглашения",
  letter: "Личное письмо",
  dressTitle: "Заголовок дресс-кода",
  dressAnswer: "Ответ о дресс-коде",
  wishes: "Пожелания",
  flowers: "Просьба о цветах",
  transfer: "Как добраться",
  coordinator: "Связь с координатором",
  thanks: "Благодарность после свадьбы",
};

function options(props: Props, mood: Mood, catalog: InvitationTemplateOption[], audience: LetterAudience): { text: string; title?: string }[] {
  if (props.field === "invitation") {
    return invitationChoices(catalog, mood, props).map(item => ({ title: item.title, text: item.content }));
  }
  if (props.field === "letter") return letterChoices(mood, audience);
  const collection = fieldTexts[props.field];
  const texts = mood === "all" ? Object.values(collection).flat() : collection[mood];
  return texts.map(text => ({ text }));
}

export function TextPicker(props: Props) {
  const id = useId();
  const trigger = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const [mood, setMood] = useState<Mood>("warm");
  const [last, setLast] = useState<Replacement>();
  const before = originalText(last, props.value);

  function close(text?: string) {
    if (text !== undefined) {
      setLast(replaceText(last, props.value, text));
      props.change(text);
    }
    setOpen(false);
    trigger.current?.focus({ preventScroll: true });
  }

  return <div className={p.tools}>
    <button type="button" ref={trigger} aria-haspopup="dialog" aria-describedby={id} onClick={() => setOpen(true)}>
      <BookOpen size={16} aria-hidden/>Подобрать текст
    </button>
    <span id={id} className={s.visuallyHidden}>{labels[props.field]}</span>
    {before !== undefined && <button type="button" onClick={() => {
      props.change(before);
      setLast(undefined);
      trigger.current?.focus({ preventScroll: true });
    }}>
      <RotateCcw size={15} aria-hidden/>{before ? "Вернуть свой текст" : "Отменить вставку"}
    </button>}
    <span className={s.visuallyHidden} role="status">{before !== undefined && "Текст вставлен. Можно отменить."}</span>
    {open && <TextDialog source={props} mood={mood} setMood={setMood} onDone={close}/>}
  </div>;
}

function TextDialog({ source, mood, setMood, onDone }: {
  source: Props; mood: Mood; setMood: (mood: Mood) => void; onDone: (text?: string) => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const id = useId();
  const [catalog, setCatalog] = useState<InvitationTemplateOption[]>([]);
  const [audience, setAudience] = useState<LetterAudience>(source.field === "letter" && source.pair ? "Для пары" : "На ты");
  const [choice, setChoice] = useState("");
  useEffect(() => {
    const node = dialog.current!;
    node.showModal();
    return () => node.close();
  }, []);

  useEffect(() => {
    if (source.field !== "invitation") return;
    const controller = new AbortController();
    void fetch("/api/catalog", { cache: "no-store", signal: controller.signal })
      .then(async response => {
        if (!response.ok) return;
        const data = await response.json() as { templates: InvitationTemplateOption[] };
        if (!controller.signal.aborted && Array.isArray(data.templates)) setCatalog(data.templates);
      }).catch(() => { /* The built-in texts also work offline. */ });
    return () => controller.abort();
  }, [source.field]);

  function finish(text?: string) {
    // The trigger is inert until the native dialog closes.
    dialog.current?.close();
    onDone(text);
  }

  const items = options(source, mood, catalog, audience);
  const ready = choice && choice !== source.value && items.some(item => item.text === choice);
  return <dialog ref={dialog} className={p.dialog} aria-labelledby={id} onCancel={event => {
    event.preventDefault();
    finish();
  }}>
    <div className={p.top}>
      <h2 id={id}>Подобрать текст<small>{source.field === "letter" && source.pair ? "Письмо для пары" : labels[source.field]}</small></h2>
      <button type="button" aria-label="Закрыть без изменений" onClick={() => finish()}><X size={21} aria-hidden/></button>
      {source.field === "letter" && !source.pair && <label>Обращение
        <select value={audience} onChange={event => {
          setAudience(event.currentTarget.value as LetterAudience);
          setChoice("");
        }}>
          {letterAudiences.slice(0, 2).map(item => <option key={item}>{item}</option>)}
        </select>
      </label>}
      <label>Тон
        <select value={mood} onChange={event => {
          setMood(event.currentTarget.value as Mood);
          setChoice("");
        }}>
          {invitationMoods.map(item => <option key={item.value} value={item.value}>{item.label}</option>)}
        </select>
      </label>
    </div>
    <div className={p.list} key={mood+audience} role="radiogroup" aria-label="Варианты текста">
      {source.field === "dressTitle" && <p className={p.hint}>
        Здесь меняется только заголовок. Для подробностей подберите ответ на вопрос «Что надеть на свадьбу?» в разделе «Частые вопросы».
      </p>}
      {items.map(({ text, title }) => {
        const current = source.value === text;
        const tooLong = source.field === "invitation" && text.length > 1000;
        return <label className={p.option} key={text}>
          <input type="radio" name={id} checked={choice === text} disabled={current || tooLong || !text.trim()}
            onChange={() => setChoice(text)}/>
          <span>
            {title && <strong>{title}</strong>}
            <span data-ready-text>{text}</span>
            {current && <small>Сейчас в поле</small>}
            {tooLong && <small>Длиннее 1 000 знаков. Выберите другой вариант.</small>}
          </span>
        </label>;
      })}
    </div>
    <div className={p.bottom}>
      <button type="button" disabled={!ready} onClick={() => finish(choice)}>
        {source.value ? "Заменить текст" : "Вставить текст"}
      </button>
    </div>
  </dialog>;
}
