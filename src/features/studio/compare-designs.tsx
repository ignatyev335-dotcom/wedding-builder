"use client";

import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { useEffect, useRef } from "react";
import type { EditorialTheme } from "@/features/onboarding/lib/editorial-themes";
import d from "./studio-design.module.css";

type Props = {
  designs:EditorialTheme[];
  candidate: EditorialTheme;
  change: (item: EditorialTheme) => void;
  dismiss: () => void;
  apply: () => void;
};

// An isolated demo has its own wedding store. Browsing never initializes the live draft.
export function CompareDesigns({ designs, candidate, change, dismiss, apply }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const index = designs.findIndex(item=>item.slug===candidate.slug);
  useEffect(() => {
    const node = dialog.current;
    node?.showModal();
    return () => node?.close();
  }, []);
  const step = (direction:number) => change(designs[(index + direction + designs.length) % designs.length]);

  return <dialog ref={dialog} className={d.dialog} aria-labelledby="sample-title" onCancel={dismiss}>
    <header>
      <button type="button" aria-label="Предыдущий шаблон" onClick={()=>step(-1)}><ChevronLeft/></button>
      <h2 id="sample-title"><small>Пример · {index+1} из {designs.length}</small>{candidate.name}</h2>
      <button type="button" aria-label="Следующий шаблон" onClick={()=>step(1)}><ChevronRight/></button>
      <button type="button" aria-label="Закрыть пример" onClick={dismiss}><X/></button>
    </header>
    <iframe key={candidate.slug} title={"Пример: "+candidate.name} src={"/demo/"+candidate.slug+"/preview"} allow="autoplay 'none'"/>
    <footer><button type="button" className={d.edit} onClick={apply}>Выбрать этот дизайн</button></footer>
  </dialog>;
}
