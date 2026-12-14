"use client";

import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import type { ThemeCode } from "@/entities/wedding/model";
import { defaultPhotoComposer } from "@/features/constructor/lib/photo-composer";
import { isCoverPhoto } from "@/features/constructor/lib/cover-photo";
import { useWeddingStore } from "@/features/constructor/model/wedding-store";
import { InvitationCover } from "@/features/constructor/ui/theme/invitation-cover";
import { designCues } from "@/features/onboarding/lib/design-cues";
import { isPhotoTheme, type EditorialTheme } from "@/features/onboarding/lib/editorial-themes";
import { designPortrait, designProof } from "./design-proof";
import d from "./studio-design.module.css";
import s from "./studio.module.css";

type Props = {
  selected: EditorialTheme;
  candidate: ThemeCode;
  choices: EditorialTheme[];
  change: (code: ThemeCode) => void;
  dismiss: () => void;
  apply: () => void;
};

// Candidate, source and device are local only. Browsing or cancelling a
// comparison must not mutate the wedding, including its autosave revision.
export function CompareDesigns({ selected, candidate, choices, change, dismiss, apply }: Props) {
  const v = useWeddingStore();
  const dialog = useRef<HTMLDialogElement>(null);
  const [device, setDevice] = useState<"mobile" | "desktop">("mobile");
  const [samples, setSamples] = useState(true);
  const index = choices.findIndex((item) => item.code === candidate);
  const other = choices[index];
  const mobile = designPortrait(v, "mobile").photo;
  const desktop = designPortrait(v, "desktop").photo;
  const portraits = isPhotoTheme(selected.code) || isPhotoTheme(candidate);
  const canBrowse = choices.length > 1;

  useEffect(() => {
    const node = dialog.current;
    node?.showModal();
    return () => node?.close();
  }, []);

  function step(direction: number) {
    change(choices[(index + direction + choices.length) % choices.length].code);
  }

  return <dialog ref={dialog} className={d.dialog} aria-labelledby="compare-designs-title"
    onCancel={dismiss} onKeyDown={(event) => {
      if (!canBrowse || event.target instanceof HTMLInputElement) return;
      if (event.key === "ArrowLeft") step(-1);
      if (event.key === "ArrowRight") step(1);
    }}>
    <div className={d.dialogHeader}>
      <h2 className={s.heading} id="compare-designs-title">Сравнить обложки</h2>
      <button type="button" className={d.action} aria-label="Закрыть сравнение" onClick={dismiss}><X size={20}/></button>
    </div>
    <div className={d.pair}>
      {[selected, other].map((item, position) => {
        const proof = designProof(v, item.code, samples ? "catalog" : "draft", device);
        const legacy = position === 0 && item.code === "EDITORIAL" && !v.photoComposer;
        if (item.code === "EDITORIAL") {
          proof.photoComposer = legacy ? undefined : v.photoComposer ?? defaultPhotoComposer;
        }
        return <figure key={item.code}>
          <div className={d.thumb} aria-hidden="true"><InvitationCover compact {...proof}/></div>
          <figcaption>
            <small>{position === 0 ? "Сейчас" : "Вариант"}</small>
            <strong>{legacy ? "В кадре" : item.name}</strong>
            <span>{legacy ? "Титры как в кино" : designCues[item.code]}</span>
            {isPhotoTheme(item.code) && !isCoverPhoto(proof.photo) &&
              <span>{proof.photo ? "Фото для примера" : "Пока без фото"}</span>}
          </figcaption>
        </figure>;
      })}
    </div>
    {portraits && !mobile && <label className={d.samples}>
      <input type="checkbox" checked={samples} onChange={(event) => setSamples(event.target.checked)}/>
      <span>Показать фото из каталога<small>Они не попадут в приглашение</small></span>
    </label>}
    {portraits && mobile !== desktop && <div role="group" aria-label="Снимок для сравнения" className={s.filters}>
      <button type="button" aria-pressed={device === "mobile"} onClick={() => setDevice("mobile")}>Фото для телефона</button>
      <button type="button" aria-pressed={device === "desktop"} onClick={() => setDevice("desktop")}>Для компьютера</button>
    </div>}
    {canBrowse && <div className={d.steps}>
      <button type="button" className={d.action} aria-label="Предыдущий вариант" onClick={() => step(-1)}><ChevronLeft size={18}/></button>
      <span role="status" aria-atomic="true">{other.name} · {index + 1} из {choices.length}</span>
      <button type="button" className={d.action} aria-label="Следующий вариант" onClick={() => step(1)}><ChevronRight size={18}/></button>
    </div>}
    <button className={s.next} type="button" onClick={apply}>Выбрать «{other.name}»</button>
  </dialog>;
}
