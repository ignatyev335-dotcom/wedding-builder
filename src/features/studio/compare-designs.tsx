"use client";

import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { WeddingBuilderData } from "@/entities/wedding/model";
import { InvitationPreview } from "@/features/constructor/ui/invitation-preview";
import type { EditorialTheme } from "@/features/onboarding/lib/editorial-themes";
import { comparisonDraft, galleryProof } from "./design-proof";
import d from "./studio-design.module.css";

export type Comparison = {item: EditorialTheme; demo: boolean};

type Props = {
  showDemo: boolean;
  data: WeddingBuilderData;
  designs: EditorialTheme[];
  first: EditorialTheme;
  selected?: string;
  dismiss: () => void;
  apply: (item: EditorialTheme) => boolean;
};

function Sample({ item }: {item: EditorialTheme}) {
  const frame = useRef<HTMLIFrameElement>(null);
  const [status, setStatus] = useState<"opening" | "ready" | "failed">("opening");

  function checkFrame() {
    // An iframe can fire load for a server error, or never fire it when offline.
    const invitation = frame.current?.contentDocument?.querySelector("[data-invitation-ready]");
    setStatus(invitation ? "ready" : "failed");
  }
  useEffect(() => {
    if (status !== "opening") return;
    const timeout = window.setTimeout(checkFrame, 12000);
    return () => window.clearTimeout(timeout);
  }, [status]);

  if (status === "failed") {
    return <div className={d.unavailable}>
      <p role="status">Не удалось открыть пример</p>
      <button type="button" className={d.edit} onClick={() => setStatus("opening")}>Попробовать ещё раз</button>
    </div>;
  }
  return <iframe ref={frame} title={"Пример: "+item.name}
    data-loading={status === "opening" || undefined} onLoad={checkFrame}
    src={"/demo/"+item.slug+"/preview"} allow="autoplay 'none'"/>;
}

export function CompareDesigns({ data, designs, first, showDemo, selected, dismiss, apply }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const start = useRef<{ clientX: number; clientY: number } | null>(null);
  const [index, setIndex] = useState(() => designs.findIndex(item => item.slug === first.slug));
  const [demo, setDemo] = useState(showDemo);
  const candidate = designs[index];
  const chosen = selected === candidate.slug;
  const proof = galleryProof(data, candidate);
  useLayoutEffect(() => {
    const node = dialog.current;
    node?.showModal();
    return () => node?.close();
  }, []);
  function step(direction: number) {
    if (designs.length < 2) return;
    setIndex(i => (i + direction + designs.length) % designs.length);
  }
  function choose() {
    if (chosen) return dismiss();
    if (!apply(candidate)) return;
    if (demo) setDemo(false);
    else dismiss();
  }

  return <dialog ref={dialog} className={d.dialog} aria-labelledby="sample-title" onCancel={dismiss}
    onKeyDown={event => {
      if (event.defaultPrevented || !(event.target instanceof HTMLElement) ||
        event.target.closest("article,input,textarea,select")) return;
      if (event.key === "ArrowLeft") step(-1);
      if (event.key === "ArrowRight") step(1);
    }}>
    <header>
      <button type="button" aria-label="Предыдущий шаблон" onClick={()=>step(-1)}><ChevronLeft/></button>
      <h2 id="sample-title" aria-live="polite" aria-atomic="true">
        <small>{demo ? "Пример" : chosen ? "Выбрано" : "Ваши данные"} · {index+1} из {designs.length}</small>
        {candidate.name}
      </h2>
      <button type="button" aria-label="Следующий шаблон" onClick={()=>step(1)}><ChevronRight/></button>
      <button type="button" aria-label="Закрыть пример" onClick={dismiss}><X/></button>
    </header>
    {demo ? <Sample key={candidate.slug} item={candidate}/> :
      <div key={candidate.slug} className={d.fitting} role="region" tabIndex={0} aria-label="Ваше приглашение"
        onTouchStart={event => {
          const target = event.target;
          start.current = event.touches.length === 1 && target instanceof Element &&
            target.closest('[data-vowly-block="HERO"]') && !target.closest("button,a") ? event.touches[0] : null;
        }}
        onTouchCancel={() => { start.current = null; }}
        onTouchEnd={event => {
          const from = start.current;
          start.current = null;
          if (!from || event.touches.length) return;
          const end = event.changedTouches[0];
          const dx = end.clientX - from.clientX;
          if (Math.abs(dx) > Math.max(50, Math.abs(end.clientY - from.clientY) * 2)) step(dx < 0 ? 1 : -1);
        }}>
        {proof.sample && <span className={d.sample}>Демо-фото</span>}
        <InvitationPreview initial={comparisonDraft(data, proof)} guestPreview/>
      </div>}
    <footer>
      <button type="button" className={d.action} onClick={() => setDemo(!demo)}>
        {demo ? "Мои данные" : "Полный пример"}
      </button>
      <button type="button" className={d.edit} onClick={choose}>{chosen ? "К шаблонам" : "Выбрать дизайн"}</button>
    </footer>
  </dialog>;
}
