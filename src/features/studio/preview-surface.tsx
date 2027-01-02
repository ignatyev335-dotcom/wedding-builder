import {useLayoutEffect, useRef, useState} from "react";
import type { EditorialTheme } from "@/features/onboarding/lib/editorial-themes";
import type { Comparison } from "./compare-designs";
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
  print?:EditorialTheme;
  desktopMinimum?:number;
  setCompare:(comparison:Comparison)=>void;
  view:ReturnType<typeof usePreviewChapters>;
  togglePicking?:()=>void;
  expanded:boolean; quick?:Target["block"]; interactive:boolean; picking:boolean;
  bookMode:boolean; after:boolean; intro:boolean; free:boolean;
  closePreview:()=>void; editSection:(block:Target["block"])=>void; openCover:()=>void;
};

function PrintedCover({selected,setCompare}:{selected:EditorialTheme; setCompare:Props["setCompare"]}) {
  const [covers, setCovers] = useState([selected.slug]);
  if (covers.at(-1) !== selected.slug) {
    const animate = window.matchMedia("(min-width:880px) and (prefers-reduced-motion:no-preference)").matches;
    setCovers(animate ? [covers[covers.length - 1], selected.slug] : [selected.slug]);
  }
  return <div className={s.print}>
    <button type="button" onAnimationEnd={event => {
      if (event.target === event.currentTarget.lastElementChild) setCovers([selected.slug]);
    }} onClick={() => setCompare({item: selected, demo: true})} aria-haspopup="dialog" aria-label={"Открыть пример «" + selected.name + "»"}>
      {covers.map(slug => <DesignThumbnail key={slug} slug={slug}/>)}
    </button>
    <span>Нажмите, чтобы открыть пример</span>
  </div>;
}

export function PreviewSurface({desktopMinimum,print,setCompare,view,togglePicking,expanded,quick,interactive,picking,bookMode,after,intro,free,closePreview,editSection,openCover}:Props) {
  const {canvas,unavailable,sections,aim}=view;
  const {device:coverDevice,setDevice,feed}=useStudioCoverDevice();
  const labelsForChapters=bookMode?{...chapterTitles,...book.chapters}:chapterTitles;
  const [magnified,setMagnified]=useState(false);
  const reading = expanded && magnified && coverDevice === "desktop";
  const sheet = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const paper = canvas.current;
    if (!paper || coverDevice !== "desktop") return;
    const host = sheet.current;
    let art: HTMLElement | null = null;
    const mobile = window.matchMedia("(max-width:879px)");
    let available = 0;
    let pending = 0;
    function fit() {
      if (!paper?.clientWidth) return;
      const resized = available !== paper.clientWidth;
      available = paper.clientWidth;
      const width = Math.max(available, mobile.matches && desktopMinimum ? desktopMinimum : 1024);
      const scale = reading && mobile.matches ? 1 : available / width;
      if (paper.style.getPropertyValue("--studio-proof-width") !== width + "px") {
        paper.style.setProperty("--studio-proof-width", width + "px");
      }
      if (paper.style.getPropertyValue("--studio-proof-zoom") !== String(scale)) {
        paper.style.setProperty("--studio-proof-zoom", String(scale));
      }
      // WebKit applies CSS zoom twice to container units. Scale the finished
      // artwork once and reserve only its visible height, even after an FAQ opens.
      if (art && scale < 1) {
        paper.setAttribute("data-scaled", "");
        const height = Math.ceil(art.getBoundingClientRect().height) + "px";
        if (paper.style.getPropertyValue("--studio-proof-height") !== height) {
          paper.style.setProperty("--studio-proof-height", height);
        }
      } else paper.removeAttribute("data-scaled");
      if (resized) aim();
    }
    function queue() {
      cancelAnimationFrame(pending);
      pending = requestAnimationFrame(fit);
    }
    const observer = new ResizeObserver(queue);
    observer.observe(paper);
    function followDesign() {
      const current = host?.querySelector<HTMLElement>(":scope > article[data-edition]") ?? null;
      if (current !== art) {
        if (art) observer.unobserve(art);
        art = current;
        if (art) observer.observe(art);
      }
      fit();
    }
    // A different design can replace the whole page at the same breakpoint.
    const changes = new MutationObserver(followDesign);
    if (host) changes.observe(host, { childList: true });
    followDesign();
    mobile.addEventListener("change", queue);
    return () => {
      cancelAnimationFrame(pending);
      observer.disconnect();
      changes.disconnect();
      mobile.removeEventListener("change", queue);
      paper.removeAttribute("data-scaled");
      paper.style.removeProperty("--studio-proof-width");
      paper.style.removeProperty("--studio-proof-zoom");
      paper.style.removeProperty("--studio-proof-height");
    };
  }, [aim, canvas, coverDevice, desktopMinimum, reading]);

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
  const content = !print && <InvitationPreview previewMode={coverDevice} guestPreview={expanded && !(bookMode && picking)} coverPreviewFeed={feed} previewAfterWedding={after} allowVillaIntro={expanded && intro}
    sectionControl={interactive ? code => <button type="button" className={s.chapterEdit}
      data-edit-chapter={code} onClick={() => editSection(code)}
      aria-label={"Изменить: " + (code === "HERO" ? "имена и дату" : labelsForChapters[code])}>
      <Pencil size={15} strokeWidth={1.7} aria-hidden/>
    </button> : undefined}
    onChooseCover={(!expanded || interactive) && free && !after ? () => openCover() : undefined}/>;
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
    {print && <PrintedCover selected={print} setCompare={setCompare}/>}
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
      {desktopMinimum ? <div ref={sheet} className={size.sheet}>{content}</div> : content}
    </div>
  </section>
  );
}
