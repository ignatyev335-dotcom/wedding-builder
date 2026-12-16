"use client";

import { useRef, useState } from "react";
import dynamic from "next/dynamic";
import { ArrowUpRight, X } from "lucide-react";
import s from "./cinema.module.css";

const CoverTrial = dynamic(() => import("./cover-trial").then(m => m.CoverTrial), { loading: () => <p role="status">Загружаем примерку…</p> });
const GuestStory = dynamic(() => import("./guest-story").then(m => m.GuestStory), { loading: () => <p role="status">Открываем пример…</p> });

type Props = { label: string } & (
  { kind: "cover"; data: React.ComponentProps<typeof CoverTrial> } |
  { kind: "guest"; data: React.ComponentProps<typeof GuestStory> }
);

export function CinemaDialog(props: Props) {
  const panel = useRef<HTMLDialogElement>(null);
  const [present, setPresent] = useState(false);
  return <>
    <button className={s.lineLink} type="button" onClick={() => {
      if (!panel.current?.open) {
        panel.current?.showModal();
        setPresent(true);
      }
    }}>{props.label}<ArrowUpRight size={17} aria-hidden /></button>
    <dialog className={s.dialog} ref={panel} aria-label={props.label} onClose={() => setPresent(false)}>
      <button className={s.close} type="button" autoFocus aria-label="Закрыть" onClick={() => panel.current?.close()}><X size={21} aria-hidden /></button>
      {present && (props.kind === "cover" ? <CoverTrial {...props.data} embedded /> : <GuestStory {...props.data} embedded />)}
    </dialog>
  </>;
}
