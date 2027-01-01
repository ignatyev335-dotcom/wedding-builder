"use client";

import { ChevronRight, Printer, X } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

import { guestVenue } from "@/entities/wedding/guest-sections";
import { useWeddingStore } from "@/features/constructor/model/wedding-store";
import { invitationDay } from "@/features/constructor/ui/theme/invitation-time";
import { CollectionCard } from "@/invitations/collection-card";
import { fixedSlug } from "@/invitations/registry";
import s from "./print-invitation.module.css";

type Props = { url: string; privateLink: boolean };

export function PrintInvitation(props: Props) {
  const [open, setOpen] = useState(false);
  return <>
    <button className={s.launch} type="button" aria-haspopup="dialog" data-testid="publication-print" onClick={() => setOpen(true)}>
      <Printer size={21} aria-hidden />
      <span>Печатное приглашение<small>Открытка А5 с QR-кодом</small></span>
      <ChevronRight size={17} aria-hidden />
    </button>
    {open && createPortal(<Preview {...props} dismiss={() => setOpen(false)} />, document.body)}
  </>;
}

function Preview({ url, privateLink, dismiss }: Props & { dismiss: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const paper = useRef<HTMLElement>(null);
  const [preparing, setPreparing] = useState(false);
  const state = useWeddingStore();
  const { weddingDate, ceremonyTime, partnerOneName: first, partnerTwoName: second } = state;
  const slug = fixedSlug(state.photoComposer?.edition) ?? "in-frame";
  const {name, address} = guestVenue(state);
  const place = state.moduleVisibility.MAP && state.platformContent.mapEnabled
    ? [name, address].filter(Boolean).join(", ") : "";
  const day = invitationDay(weddingDate)?.toLocaleDateString("ru-RU", {
    timeZone: "UTC", day: "numeric", month: "long", year: "numeric",
  }).replace(/ г\.$/, "");
  useLayoutEffect(() => {
    const node = dialog.current;
    const page = paper.current;
    const frame = page?.parentElement;
    if (!node || !page || !frame) return;
    node.showModal();
    // Fit a single A5 layout to the dialog. Names are sized on the final sheet.
    const fit = () => {
      page.style.setProperty("--fit", String(frame.clientWidth / page.offsetWidth));
    };
    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(frame);
    return () => { observer.disconnect(); node.close(); };
  }, []);

  async function print() {
    const node = dialog.current;
    if (!node) return;
    setPreparing(true);
    try {
      const images = Array.from(node.querySelectorAll("img"));
      for (const image of images) image.loading = "eager";
      await Promise.allSettled([document.fonts.ready, ...images.map(image => image.decode())]);
      if (node.open) window.print();
    } finally { setPreparing(false); }
  }

  return <dialog ref={dialog} className={s.dialog} aria-labelledby="paper-title" onCancel={dismiss}>
    <header>
      <h2 id="paper-title">Печатное приглашение</h2>
      <button type="button" onClick={dismiss} aria-label="Закрыть"><X size={20} aria-hidden /></button>
    </header>
    <div className={s.frame}>
      <div className={s.fit}>
        <article ref={paper} className={s.paper} data-testid="print-card" aria-label={first + " и " + second}>
          <div className={s.art}>
            <CollectionCard slug={slug} cover={{ first, second, date: "" }} />
          </div>
          <div className={s.details}>
            <div>
              <time dateTime={weddingDate}>{day}{ceremonyTime && " · " + ceremonyTime.slice(0,5)}</time>
              {place && <p className={place.length > 130 ? s.long : undefined}>{place}</p>}
              <small>Откройте приглашение по QR-коду</small>
            </div>
            <a href={url} target="_blank" rel="noopener noreferrer" aria-label="Открыть приглашение">
              <QRCodeSVG value={url} size={160} level="Q" marginSize={4} fgColor="#20241e" />
            </a>
          </div>
        </article>
      </div>
    </div>
    <footer>
      <p>Формат А5. В меню печати можно выбрать принтер или сохранить PDF.
        {privateLink && " PIN на открытке не указан. Сообщите его отдельно."}</p>
      <button type="button" onClick={() => void print()} disabled={preparing}>
        <Printer size={18} aria-hidden />{preparing ? "Готовим открытку…" : "Печать или PDF"}
      </button>
    </footer>
  </dialog>;
}
