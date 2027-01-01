"use client";

import {
  ArrowLeft, ArrowRight, Check, CloudAlert, UserRound,
  Eye, LoaderCircle, Palette, Rows3, Send, UsersRound,
} from "lucide-react";
import dynamic from "next/dynamic";
import { QuickEdit } from "./quick-edit";
import { useRouter } from "next/navigation";
import { useCallback, useContext, useEffect, useMemo, useRef, useState, type PointerEvent } from "react";

import type { ContentBlockCode, WeddingBuilderData } from "@/entities/wedding/model";
import {
  editorHasUnsavedChanges, flushPendingEdits, persistSiteExtras,
} from "@/features/constructor/lib/persist-site-extras";
import { useWeddingStore } from "@/features/constructor/model/wedding-store";
import { isAuthorDesign, isUniversalDesign } from "@/features/constructor/lib/design-editions";
import { needsCoverPhoto } from "@/features/constructor/lib/cover-photo";
import { usePublicationState, type PublicationState } from "./panels/use-publication-state";
import type { ReviewBlock } from "./publication-checks";
import { isBook } from "@/invitations/russian-book/settings";
import { ContentEditor } from "./studio-content";
import { themesFor } from "@/features/onboarding/lib/editorial-themes";
import { CollectionContext } from "./collection-context";
import type { Comparison } from "./compare-designs";
import { DesignEditor } from "./studio-design";
import { DesignTabs } from "./studio-design-tabs";
import { MediaPanel } from "./panels/media-panel";
import { studioCopy, type StudioCopy } from "./studio-copy";
import { availableDesignTools, type CoverTool, type DesignEdition, type DesignSection, type GuestSection, type StudioTab } from "./sections";
import { usePreviewChapters, type PreviewChapter } from "./use-preview-chapters";
import { studioScrollPort } from "./studio-scroll-port";
import { createCoverPreviewFeed } from "@/features/constructor/lib/cover-preview-feed";
import { StudioCoverDeviceContext, type StudioCoverDevice } from "./studio-cover-device";
import { fixedSlug, rendererFor } from "@/invitations/registry";
import { GalleryEditor, type GallerySelection } from "@/invitations/gallery-frame";
import { initialScreen, nextScreen, destination, steps, type Screen, type Target } from "./workflow";
import { InstallTip } from "./install-tip";
import { useSession } from "./use-session";
import { Wordmark } from "@/features/landing/site-header";
import { desktopWidth } from "@/invitations/presets";
import { PreviewSurface } from "./preview-surface";
import a from "./atelier.module.css";
import s from "./studio.module.css";
import panels from "./panels.module.css";
import polish from "./polish.module.css";

const loading = () => <p role="status" className={s.caption}>Открываем настройки…</p>;
const AfterWedding = dynamic(() => import("./panels/after-wedding-panel").then((m) => m.AfterWeddingPanel), { loading });
const Guests = dynamic(() => import("./panels/guests-panel").then((m) => m.GuestsPanel), { loading });
const Publish = dynamic(() => import("./panels/publication-panel").then((m) => m.PublicationPanel), { loading });

const nav = {
  design: ["Дизайн", Palette], details: ["Детали", Rows3],
  guests: ["Гости", UsersRound], publish: ["Публикация", Send],
} as const;

type Props = { initialData: WeddingBuilderData; initialTab: StudioTab; initialDesign?: DesignSection; initialGuestSection?: GuestSection; initialGallery?: boolean; copy?: StudioCopy; visualPreview?: boolean; anonymous?: boolean; initialPublication?: PublicationState | null };

export function WeddingStudio({ initialData, initialTab, initialDesign, initialGuestSection, initialGallery, copy, visualPreview = false, anonymous = false, initialPublication }: Props) {
  const router = useRouter();
  const [previewLabels, setPreviewLabels] = useState(copy);
  const labels = visualPreview ? previewLabels : copy;
  useEffect(() => {
    if (!visualPreview || window.parent === window) return;
    function receive(event: MessageEvent) {
      if (event.origin !== window.location.origin || event.source !== window.parent ||
        event.data?.type !== "VOWLY_PRODUCT_APPLY_CONFIG") return;
      setPreviewLabels(studioCopy(event.data.config?.constructor));
    }
    window.addEventListener("message", receive);
    window.parent.postMessage({ type: "VOWLY_PRODUCT_PREVIEW_READY" }, window.location.origin);
    return () => window.removeEventListener("message", receive);
  }, [visualPreview]);
  const [screen,setScreen] = useState(() => initialScreen(initialTab, initialDesign, initialGuestSection, initialGallery));
  const tool = screen.step === "details" ? screen.tool : undefined;
  const tab = tool === "after" ? "after" : tool ? "media" :
    screen.step === "details" ? "content" : screen.step;
  const requestedDesign = screen.step === "design" ? screen.area : "templates";
  const [coverTool, setCoverTool] = useState<CoverTool>("photo");
  const [picking, setPicking] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [playVillaIntro, setPlayVillaIntro] = useState(false);
  const [quick, setQuick] = useState<Target["block"]>();
  const finishQuick = useCallback(() => {
    flushPendingEdits();
    setQuick(undefined);
  }, []);
  const [coverFeed] = useState(createCoverPreviewFeed);
  const [selection, select] = useState<GallerySelection>({index: 0});
  const [compare, setCompare] = useState<Comparison>();
  const [coverDevice, setCoverDevice] = useState<StudioCoverDevice>("mobile");
  const form = useRef<HTMLDivElement>(null);
  const opener = useRef<HTMLElement | null>(null);
  const previewButton = useRef<HTMLButtonElement>(null);
  const editorTop = useRef(0);
  const grip = useRef<{id:number; x:number; y:number} | null>(null);
  const designPolicy = useWeddingStore(state=>state.designPolicy);
  const designTheme = useWeddingStore(state=>state.currentTheme);
  const edition: DesignEdition = isAuthorDesign(designTheme, designPolicy) ? "author"
    : isUniversalDesign(designTheme, designPolicy) ? "free" : "legacy";
  const bookMode = useWeddingStore(isBook);
  const album = useWeddingStore(state => rendererFor(state) === "album");
  const canPick = (edition === "free" || album || bookMode) && (tab === "content" || tab === "design");
  const interactive = canPick && (!expanded || picking);
  const artwork = useWeddingStore(state => state.photoComposer?.edition);
  const availableDesign = availableDesignTools(edition, designTheme, artwork);
  const design = availableDesign.includes(requestedDesign) ? requestedDesign : "templates";

  const collection = tab === "design" && design === "templates" && !expanded;
  const step = expanded ? "preview" : screen.step === "details" ? "details" : tab !== "design" ? tab
    : design === "cover" && coverTool === "text" ? "text" : design;
  const {ready,sync} = useSession(initialData,visualPreview,step);
  const published = useWeddingStore((state) => state.status === "PUBLISHED");
  const draftVersion = useWeddingStore((state) => state.draftVersion);
  // Keep the last confirmed state while switching panels. The first render of
  // Publish can use it without waiting for another client-side request.
  const publication = usePublicationState(initialData.siteId, draftVersion,
    ready && tab === "publish" && !visualPreview, initialPublication);
  const missingPhoto = useWeddingStore(needsCoverPhoto);
  const next = nextScreen(screen.step === "design" ? {...screen,area:design} : screen, missingPhoto, availableDesign);
  const names = useWeddingStore((state) => [state.partnerOneName, state.partnerTwoName].filter(Boolean).join(" и "));
  const accountHref = initialData.siteId ? "/dashboard?project=" + encodeURIComponent(initialData.siteId) : "/dashboard";
  const problem = sync.phase === "error" || sync.phase === "conflict";
  const guests = tab === "guests";
  // Swiping should not render every chapter of an invisible invitation.
  const slug = designTheme === "EDITORIAL" ? fixedSlug(artwork) : undefined;
  const catalogue = useContext(CollectionContext);
  const print = collection && coverDevice === "mobile" && slug
    ? themesFor(catalogue).find(item => item.slug === slug) : undefined;
  const view = usePreviewChapters(ready && !guests && !print,
    bookMode ? "BOOK" : designTheme === "VILLA_TOSCANA" || designTheme === "FIREBIRD" ? designTheme : undefined);
  const { canvas, aim, sections } = view;
  const afterPhoto = useWeddingStore(state => state.postWeddingHeroImage);
  const afterChapter = designTheme === "EDITORIAL" && !afterPhoto ? "POST_WEDDING" : "HERO";
  useEffect(() => {
    if (tab === "after" && designTheme === "EDITORIAL") aim(afterChapter);
  }, [tab, designTheme, afterChapter, aim]);
  // Aim once on entering Style (including a direct link). Switching palettes
  // or finishes must not pull the reader back to the first chapter.
  const decorChapter = sections.includes("WELCOME") ? "WELCOME" : sections.find(code => code !== "HERO");
  useEffect(() => {
    if (tab === "design" && design === "decor" && edition === "free" && decorChapter) aim(decorChapter);
  }, [aim, decorChapter, design, edition, tab]);

  const coverMode = useMemo(() => ({
    device: coverDevice,
    feed: edition === "free" || designTheme === "FIREBIRD" ? coverFeed : undefined,
    setDevice(next: StudioCoverDevice) {
      if (next === coverDevice) return;
      coverFeed.set(null);
      setCoverDevice(next);
      aim(tool === "gallery" ? "GALLERY" : "HERO");
    },
  }), [aim, coverDevice, coverFeed, designTheme, edition, tool]);

  // A desktop proof should keep desktop composition even on a narrow phone.
  // Zoom only the invitation; the surrounding device controls stay full size.
  useEffect(() => {
    const paper = canvas.current;
    if (!ready || guests || !paper || coverDevice !== "desktop") return;
    const mobile = window.matchMedia("(max-width:879px)");
    let lastWidth = 0;
    function fit() {
      if (!paper?.clientWidth) return;
      const available = paper.clientWidth;
      // Keep the desktop composition above its container breakpoint, without scaling empty gutters.
      const minimum = mobile.matches && designTheme === "EDITORIAL" && artwork
        ? Math.max(768, desktopWidth(artwork) + 8) : 1024;
      const width = Math.max(minimum, available);
      if (lastWidth === available && paper.style.getPropertyValue("--studio-proof-width") === width + "px") return;
      lastWidth = available;
      paper.style.setProperty("--studio-proof-width", width + "px");
      paper.style.setProperty("--studio-proof-zoom", String(available / width));
      aim();
    }
    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(paper);
    mobile.addEventListener("change", fit);
    return () => {
      observer.disconnect();
      mobile.removeEventListener("change", fit);
      paper.style.removeProperty("--studio-proof-width");
      paper.style.removeProperty("--studio-proof-zoom");
    };
  }, [aim, artwork, canvas, coverDevice, designTheme, guests, ready]);

  useEffect(() => {
    let wasMoving = false;
    return coverFeed.subscribe(() => {
      const moving = !!coverFeed.getSnapshot();
      if (moving && !wasMoving) aim("HERO");
      wasMoving = moving;
    });
  }, [aim, coverFeed]);
  useEffect(() => {
    const splitView = window.matchMedia("(min-width: 880px)");
    function resize() {
      if (splitView.matches) return;
      if (!expanded) canvas.current?.querySelectorAll("audio").forEach((track) => track.pause());
    }
    resize();
    splitView.addEventListener("change", resize);
    return () => splitView.removeEventListener("change", resize);
  }, [canvas, expanded]);

  const guestArea = useRef<GuestSection | undefined>(screen.step==="guests" ? screen.area : undefined);
  const navigate = useCallback((to:Screen) => {
    flushPendingEdits();
    setCompare(undefined);
    setExpanded(false);
    setQuick(undefined);
    setPicking(false);
    setPlayVillaIntro(false);
    setCoverTool("photo");
    select({index: 0});
    coverFeed.set(null);
    if (to.step === "guests") {
      if (to.area) guestArea.current = to.area;
      else to = {...to, area:guestArea.current};
    }
    setScreen(to);
    if (!visualPreview) window.history.replaceState(null, "", destination(initialData.siteId, to));
    if (to.step === "details" && to.target) {
      aim(to.target.block);
      return;
    }
    requestAnimationFrame(() => {
      if (form.current) studioScrollPort(form.current).move(0);
      if (to.step !== screen.step) form.current?.focus({preventScroll:true});
    });
    if (to.step === "design" && to.area === "date") aim(sections.includes("WELCOME") ? "WELCOME" : "COUNTDOWN");
    else if (to.step === "details") aim(to.tool === "gallery" ? "GALLERY" : to.tool ? "HERO" : decorChapter);
    else if (to.step !== "design" || to.area === "templates" || to.area === "cover") aim("HERO");
  }, [aim, coverFeed, decorChapter, initialData.siteId, screen.step, sections, visualPreview]);

  const go = useCallback((page:StudioTab, section?:ContentBlockCode | "HERO") => {
    const area = section === "RSVP" ? "rsvp" : section === "WELCOME" ? "list" : undefined;
    navigate(initialScreen(page, undefined, area, section === "GALLERY"));
  }, [navigate]);

  const openDesign = useCallback((area:DesignSection, focusTab = false) => {
    const from = area === "cover" && screen.step === "publish" ? "publish" : undefined;
    navigate({step:"design",area,from});
    if (focusTab) requestAnimationFrame(() => document.getElementById("studio-design-tab-" + area)?.focus({ preventScroll: true }));
  }, [navigate,screen.step]);

  const closePreview = useCallback(() => {
    setQuick(undefined);
    setExpanded(false);
    setPlayVillaIntro(false);
    requestAnimationFrame(() => {
      if (form.current) studioScrollPort(form.current).move(editorTop.current);
      const button = opener.current?.isConnected ? opener.current : previewButton.current;
      button?.focus({ preventScroll: true });
    });
  }, []);

  useEffect(() => {
    const publish = () => go("publish");
    const media = () => openDesign("cover");
    const escape = (event: KeyboardEvent) => {
      if (event.key === "Escape" && expanded && !quick && !event.defaultPrevented &&
        !document.querySelector('[aria-modal="true"]')) closePreview();
    };
    window.addEventListener("vowly-open-publish", publish);
    window.addEventListener("vowly-open-media", media);
    window.addEventListener("keydown", escape);
    return () => {
      window.removeEventListener("vowly-open-publish", publish);
      window.removeEventListener("vowly-open-media", media);
      window.removeEventListener("keydown", escape);
    };
  }, [go, openDesign, expanded, closePreview, quick]);

  function openPreview(block?: PreviewChapter, trigger?: HTMLElement, intro = false, pick = false) {
    opener.current = trigger ?? (document.activeElement instanceof HTMLElement ? document.activeElement : null);
    editorTop.current = form.current ? studioScrollPort(form.current).position : 0;
    flushPendingEdits();
    setPicking(pick);
    setPlayVillaIntro(intro);
    setExpanded(true);
    aim(block);
    requestAnimationFrame(() => canvas.current?.focus({ preventScroll: true }));
  }

  // Capture only the handles, never the invitation's native scroll surface.
  function beginSlide(event: PointerEvent<HTMLElement>) {
    if (!event.isPrimary || event.button !== 0 || quick) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    grip.current = {id:event.pointerId,x:event.clientX,y:event.clientY};
  }
  function finishSlide(event: PointerEvent<HTMLElement>) {
    const start = grip.current;
    if (!start || start.id !== event.pointerId) return;
    grip.current = null;
    const dy = (event.clientY-start.y) * (expanded ? 1 : -1);
    if (dy < 34 || dy < Math.abs(event.clientX-start.x) || quick) return;
    if (expanded) closePreview();
    else openPreview(undefined, event.currentTarget);
  }

  function correct(block: ReviewBlock) {
    if (block === "COVER") openDesign("cover");
    else if (block === "RSVP") go("guests", "RSVP");
    else if (block === "POST_WEDDING") navigate({step:"details", tool:"after", from:"publish"});
    else navigate({step:"details",target:{block},from:"publish"});
  }

  function editSection(block: Target["block"]) {
    if (block === "RSVP") go("guests", "RSVP");
    else if (block === "GALLERY" && expanded && picking) go("media", "GALLERY");
    else if (expanded && picking && window.matchMedia("(max-width:879px)").matches) {
      flushPendingEdits();
      setQuick(block);
    }
    else navigate({step:"details", target:{block}});
  }

  if (!ready) {
    return <main className={s.splash} role="status"><span>Пара зовёт</span>Открываем приглашение…</main>;
  }
  return (
    <StudioCoverDeviceContext.Provider value={coverMode}>
      <GalleryEditor.Provider value={tab === "media" && designTheme === "EDITORIAL" ? {selection, select} : null}>
      <main className={`${s.studio} ${polish.shell} ${a.shell}`} data-collection={collection || undefined} data-step={screen.step} data-vowly-studio="ready" data-native-scroll={!visualPreview ? "true" : undefined} data-full={expanded} data-editing={quick} data-guests={guests}
        onPlayCapture={event => {
          event.currentTarget.querySelectorAll("audio").forEach(track => {
            if (track !== event.target && !track.paused) track.pause();
          });
        }}>
        {expanded ? (
          <header className={s.reviewBar} data-studio-topbar data-preview-handle
            onPointerDown={beginSlide} onPointerUp={finishSlide} onLostPointerCapture={()=>{grip.current=null}}>
            <span className={s.reviewTitle}>{picking ? "Коснитесь нужного раздела" : tab === "after" ? "Предпросмотр · После свадьбы" : "Предпросмотр приглашения"}</span>
          </header>
        ) : <>
          <div className={s.topBar} data-studio-topbar>
            <header className={s.identity}>
              <div className={s.project}>
                <span className={s.names} data-studio-project-name title={names || undefined}><Wordmark/></span>
                  <span className={s.status} data-save-state={sync.phase} role="status">
                  {problem ? <CloudAlert size={16}/> : sync.phase === "saving" ? <LoaderCircle size={15}/> :
                    sync.phase === "saved" ? <Check size={16}/> : <i />}
                  {problem ? "Не сохранено" : sync.phase === "idle" && sync.message === "Проект открыт"
                    ? (published ? "Опубликовано" : "Черновик") : sync.message}
                  </span>
              </div>
            </header>
            <div className={s.actions}>
                {!visualPreview && <a className={s.projectsLink} href={accountHref} aria-label="Личный кабинет" title="Личный кабинет"
                  onClick={event => {
                    if (!editorHasUnsavedChanges() || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
                    event.preventDefault();
                    void persistSiteExtras().then(() => router.push(accountHref)).catch(() => undefined);
                  }}>
                  <UserRound size={17} aria-hidden />
                </a>}
              {!guests && <button className={s.previewAction} type="button" data-preview-toggle ref={previewButton}
                  aria-label={labels?.previewButtonText || "Просмотр"}
                  aria-expanded="false" aria-controls="studio-preview" onClick={() => openPreview()}>
                  <Eye size={17} aria-hidden />
                  <span data-product-field="constructor.previewButtonText">{labels?.previewButtonText || "Просмотр"}</span>
                </button>}
            </div>
          </div>
          <nav className={a.steps} aria-label="Редактор приглашения">
            {steps.map(key => {
              const [title,Icon] = nav[key];
              return <button key={key} type="button" data-studio-tab={key} aria-current={key===screen.step ? "page" : undefined}
                onClick={()=>navigate(key==="design" ? {step:key,area:"templates"} : {step:key})}>
                <Icon size={19} aria-hidden/>{title}
              </button>;
            })}
          </nav>
        </>}

        {problem && <div role="alert" className={s.alert}>
          <span>{sync.message}</span>
          {sync.phase === "conflict"
            ? <button type="button" onClick={() => window.location.reload()}>Перезагрузить</button>
            : <button type="button" onClick={flushPendingEdits}>Повторить</button>}
        </div>}

        <div className={s.work}>
          <section className={s.editor} aria-label="Настройки приглашения">
            {tab === "design" && !expanded && <DesignTabs portrait={bookMode} section={design} available={availableDesign} edition={edition} onChange={openDesign}/>}
            <div className={`${s.panel} ${polish.panel}`} data-studio-page={tab} ref={form} tabIndex={-1} onBlur={(event) => {
              if (event.target.matches("input:not([type=file]), textarea, select")) flushPendingEdits();
            }}>
              <div className={guests ? panels.guests : s.inner} data-studio-inner={tab}>
                {tool && <button className={s.back} type="button" onClick={()=>navigate({step:"details"})}><ArrowLeft size={17}/>К деталям</button>}
                {tab === "content" ? <ContentEditor go={(page, block) => page === "design" ? openDesign("templates", true) : go(page, block)} focus={aim} preview={openPreview}
                  editTarget={screen.step==="details"?screen.target:undefined} previewSections={sections}/> :
                  tab === "design" ? <DesignEditor compare={compare} setCompare={setCompare} section={design} available={availableDesign} edition={edition} canUpgrade={!visualPreview} go={()=>navigate({step:"details"})} focus={aim} preview={openPreview}
                    tool={coverTool} setTool={setCoverTool}
                    onChooseTemplate={() => { if (requestedDesign !== "templates") openDesign("templates"); }}
                    previewIntro={designTheme === "VILLA_TOSCANA" ? (button) => openPreview("HERO", button, true) : undefined}/> :
                  tab === "publish" ? (
                    <div className={panels.publication}>
                      <Publish label={labels?.publishButtonText} previewOnly={visualPreview}
                        anonymous={anonymous} onReview={correct} onTemplates={() => openDesign("templates", true)}
                        savePhase={sync.phase} onPreview={() => openPreview()} publication={publication} />
                    </div>
                  ) : guests ? <Guests section={screen.step==="guests"?screen.area:undefined} onSectionChange={area=>navigate({step:"guests",area})}/> : (
                    <div className={panels.tools} data-studio-tool={tab}>
                      {tab === "media" ? <>
                        <MediaPanel scope={tool === "gallery" ? "gallery" : "all"}/>
                      </> : <AfterWedding onPreview={button => openPreview(afterChapter, button)}/>}
                    </div>
                  )}
                {!visualPreview && <InstallTip anonymous={anonymous} visible={tab === "publish" && published}/>}
              </div>
            </div>
            {next && !expanded && (!tool || next.screen.step==="publish") && <div className={a.footer}>
              {!guests && !collection && <button className={a.pull} type="button" data-preview-pull aria-label="Просмотр приглашения" aria-controls="studio-preview"
                onPointerDown={beginSlide} onPointerUp={finishSlide} onLostPointerCapture={()=>{grip.current=null}}
                onClick={event=>openPreview(undefined,event.currentTarget)}>
                Просмотр
              </button>}
              <button type="button" data-studio-next={next.screen.step} onClick={()=>{
                if (!form.current?.querySelector('[data-media-scope="cover"][aria-busy="true"]')) navigate(next.screen);
              }}>{next.label}<ArrowRight size={18}/></button>
            </div>}
          </section>
          {!guests && <PreviewSurface print={print} setCompare={setCompare} view={view} expanded={expanded} quick={quick} interactive={interactive}
            togglePicking={canPick ? () => { finishQuick(); setPicking(!picking); } : undefined}
            picking={picking} bookMode={bookMode} after={tab==="after"} intro={playVillaIntro} free={edition==="free"}
            closePreview={closePreview} editSection={editSection} openCover={()=>openDesign("cover")}/>}
        </div>
        {quick && expanded && <QuickEdit key={quick} block={quick} sync={sync} go={go} design={openDesign} done={finishQuick}/>}
      </main>
      </GalleryEditor.Provider>
    </StudioCoverDeviceContext.Provider>
  );
}
