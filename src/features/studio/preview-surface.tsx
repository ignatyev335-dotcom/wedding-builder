import {useContext, useState} from "react";
import { useWeddingStore } from "@/features/constructor/model/wedding-store";
import { themesFor } from "@/features/onboarding/lib/editorial-themes";
import { fixedSlug } from "@/invitations/registry";
import { CollectionContext } from "./collection-context";
import { galleryProof } from "./design-proof";
import { DesignThumbnail } from "./design-thumbnail";
import size from "./preview-scale.module.css";
import {ArrowLeft, Eye, Monitor, Pencil, Smartphone, ZoomIn, ZoomOut} from "lucide-react";
import {InvitationPreview} from "@/features/constructor/ui/invitation-preview";
import {type PreviewChapter, chapterTitles, usePreviewChapters} from "./use-preview-chapters";
import {type StudioCoverDevice, useStudioCoverDevice} from "./studio-cover-device";
import {book} from "@/invitations/russian-book/settings";
import type {Target} from "./workflow";
import s from "./studio.module.css";

type Props={
  collection:boolean;
  view:ReturnType<typeof usePreviewChapters>;
  togglePicking?:()=>void;
  expanded:boolean; quick?:Target["block"]; interactive:boolean; picking:boolean;
  bookMode:boolean; after:boolean; intro:boolean; free:boolean;
  closePreview:()=>void; editSection:(block:Target["block"])=>void; openCover:()=>void;
};

function PrintedCover({openCover}:{openCover:()=>void}) {
  const data = useWeddingStore();
  const designs = themesFor(useContext(CollectionContext));
  const slug = data.currentTheme === "EDITORIAL" && fixedSlug(data.photoComposer?.edition);
  const selected = designs.find(item => item.slug === slug);
  if (!selected) return null;
  const proof = galleryProof(data, selected);
  return <div className={s.print}>
    <button type="button" onClick={openCover} aria-label={"Настроить обложку «" + selected.name + "»"}>
      <DesignThumbnail proof={proof} print/>
    </button>
    {proof.sample && <span>Фото для примера</span>}
  </div>;
}

export function PreviewSurface({collection,view,togglePicking,expanded,quick,interactive,picking,bookMode,after,intro,free,closePreview,editSection,openCover}:Props) {
  const {canvas,unavailable,sections,aim}=view;
  const {device:coverDevice,setDevice,feed}=useStudioCoverDevice();
  const labelsForChapters=bookMode?{...chapterTitles,...book.chapters}:chapterTitles;
  const [magnified,setMagnified]=useState(false);
  const reading = expanded && magnified && coverDevice === "desktop";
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
    setMagnified(false);
    canvas.current?.scrollTo({left:0,behavior:"instant"});
    setDevice(device);
    aim();
  }
  return (
          <section id="studio-preview" className={s.canvas} data-wide={coverDevice === "desktop"}
            data-reading={reading || undefined}
            data-preview-device={coverDevice} aria-label="Предпросмотр приглашения">
            <div className={s.viewbar} inert={!!quick} data-preview-toolbar>
              <div className={s.previewDevices} role="group" aria-label="Устройство предпросмотра">
                {([["mobile", "Телефон", Smartphone], ["desktop", "Компьютер", Monitor]] as const).map(([device, label, Icon]) =>
                  <button type="button" key={device} aria-pressed={coverDevice === device} onClick={()=>switchDevice(device)}><Icon size={15} aria-hidden="true"/>{label}</button>)}
      </div>
      {expanded && <div className={size.shortcuts}>
        {coverDevice === "desktop" && <button type="button" data-proof-fit
          aria-label={reading ? "Вместить по ширине" : "Увеличить до 100%"}
          onClick={() => {
            setMagnified(!reading);
            canvas.current?.scrollTo({left:0,behavior:"instant"});
            if (!reading) focusSpread();
            aim();
          }}>{reading ? <ZoomOut size={18}/> : <ZoomIn size={18}/>}</button>}
        {togglePicking && <button type="button" aria-pressed={picking}
          aria-label="Выбрать раздел для правки" onClick={togglePicking}>
          {picking ? <Eye size={17}/> : <Pencil size={17}/>}
        </button>}
      </div>}
      {expanded && <button type="button" className={s.resumeEditing} data-preview-toggle
        aria-expanded="true" aria-controls="studio-preview" onClick={() => { setMagnified(false); closePreview(); }}>
        <ArrowLeft size={17} aria-hidden="true"/> К правкам
      </button>}
    </div>
    {unavailable && <p className={s.missing} role="status">
      Раздел «{labelsForChapters[unavailable]}» пока не виден гостям.
    </p>}
    {collection && coverDevice === "mobile" && <PrintedCover openCover={openCover}/>}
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
