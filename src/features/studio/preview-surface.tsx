import {useState} from "react";
import size from "./preview-scale.module.css";
import {ArrowLeft, Monitor, Pencil, Smartphone} from "lucide-react";
import {InvitationPreview} from "@/features/constructor/ui/invitation-preview";
import {type PreviewChapter, chapterTitles, usePreviewChapters} from "./use-preview-chapters";
import {type StudioCoverDevice, useStudioCoverDevice} from "./studio-cover-device";
import {book} from "@/invitations/russian-book/settings";
import type {Target} from "./workflow";
import s from "./studio.module.css";

type Props={
  view:ReturnType<typeof usePreviewChapters>;
  expanded:boolean; quick?:Target["block"]; interactive:boolean; picking:boolean;
  bookMode:boolean; after:boolean; intro:boolean; free:boolean;
  closePreview:()=>void; editSection:(block:Target["block"])=>void; openCover:()=>void;
};

export function PreviewSurface({view,expanded,quick,interactive,picking,bookMode,after,intro,free,closePreview,editSection,openCover}:Props) {
  const {canvas,unavailable,sections,aim}=view;
  const {device:coverDevice,setDevice,feed}=useStudioCoverDevice();
  const labelsForChapters=bookMode?{...chapterTitles,...book.chapters}:chapterTitles;
  const [fitAll,setFitAll]=useState(false);
  function focusSpread() {
    requestAnimationFrame(()=>{
      const area=canvas.current;
      if(!area || area.scrollWidth<=area.clientWidth) return;
      const title=area.querySelector<HTMLElement>('[data-vowly-block="HERO"] h1');
      if(!title) return;
      const rect=title.getBoundingClientRect();
      area.scrollBy({left:rect.left-area.getBoundingClientRect().left+(rect.width-area.clientWidth)/2,behavior:"instant"});
    });
  }
  function switchDevice(device:StudioCoverDevice) {
    setFitAll(false);
    canvas.current?.scrollTo({left:0,behavior:"instant"});
    setDevice(device);
    if(device==="desktop") focusSpread();
    aim();
  }
  return (
          <section id="studio-preview" className={s.canvas} data-wide={coverDevice === "desktop"}
            data-reading={coverDevice==="desktop" && !fitAll || undefined}
            data-preview-device={coverDevice} aria-label="Предпросмотр приглашения">
            <div className={s.viewbar} inert={!!quick} data-preview-toolbar>
              {coverDevice==="desktop" && <div className={size.scale}>
                <span>{fitAll ? "Весь разворот" : "100% · Листайте в стороны"}</span>
                <button type="button" data-proof-fit onClick={()=>{
                  setFitAll(!fitAll);
                  canvas.current?.scrollTo({left:0,behavior:"instant"});
                  if(fitAll) focusSpread();
                  aim();
                }}>{fitAll?"Увеличить":"Вместить"}</button>
              </div>}
              <div className={s.previewDevices} role="group" aria-label="Устройство предпросмотра">
                {([["mobile", "Телефон", Smartphone], ["desktop", "Компьютер", Monitor]] as const).map(([device, label, Icon]) =>
                  <button type="button" key={device} aria-pressed={coverDevice === device} onClick={()=>switchDevice(device)}><Icon size={15} aria-hidden="true"/>{label}</button>)}
      </div>
      {expanded && <button type="button" className={s.resumeEditing} data-preview-toggle
        aria-expanded="true" aria-controls="studio-preview" onClick={closePreview}>
        <ArrowLeft size={17} aria-hidden="true"/> К правкам
      </button>}
    </div>
    {unavailable && <p className={s.missing} role="status">
      Раздел «{labelsForChapters[unavailable]}» пока не виден гостям.
    </p>}
    <div ref={canvas} className={s.paper+" "+size.viewport} data-interactive={interactive || undefined}
      onClick={interactive ? event => {
        const node = event.target;
        if (!(node instanceof Element) || node.closest("a,button,input,label,textarea,select,summary,[role=button]") ||
            !window.getSelection()?.isCollapsed) return;
        const code = node.closest<HTMLElement>("[data-vowly-block]")?.dataset.vowlyBlock as PreviewChapter | undefined;
        if (!code || code === "POST_WEDDING" || !sections.includes(code)) return;
        if (bookMode && node.closest("[data-book-signature]")) editSection("HERO");
        else if (bookMode && node.closest("[data-letter]")) editSection("WELCOME");
        else if (bookMode && code === "HERO" && node.closest("[data-cover-portrait]") && picking) editSection("HERO");
        else if (code === "HERO" && !node.closest("[data-photo-content]")) openCover();
        else editSection(code);
      } : undefined} tabIndex={0} role="region" aria-label="Прокрутить приглашение">
      <InvitationPreview previewMode={coverDevice} guestPreview={expanded && !(bookMode && picking)} coverPreviewFeed={feed} previewAfterWedding={after} allowVillaIntro={expanded && intro}
        sectionControl={interactive ? code => <button type="button" className={s.chapterEdit}
          data-edit-chapter={code} onClick={() => editSection(code)}
          aria-label={"Изменить: " + (code === "HERO" ? "имена и дату" : labelsForChapters[code])}>
          <Pencil size={15} strokeWidth={1.7} aria-hidden/>
        </button> : undefined}
        onChooseCover={(!expanded || interactive) && free && !after ? () => openCover() : undefined}/>
    </div>
  </section>
  );
}
