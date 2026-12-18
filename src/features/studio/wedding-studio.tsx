"use client";

import {
  ArrowLeft, ArrowRight, Check, CloudAlert, UserRound,
  Eye, Pencil, LoaderCircle, Heart, Palette, Rows3, Send, Undo2, Redo2, UsersRound,
} from "lucide-react";
import dynamic from "next/dynamic";
import { flushSync } from "react-dom";
import { QuickEdit } from "./quick-edit";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import type { ContentBlockCode, WeddingBuilderData } from "@/entities/wedding/model";
import {
  editorHasUnsavedChanges, flushPendingEdits, persistSiteExtras,
} from "@/features/constructor/lib/persist-site-extras";
import { useWeddingStore } from "@/features/constructor/model/wedding-store";
import { isAuthorDesign, isUniversalDesign } from "@/features/constructor/lib/design-editions";
import { hasCoverPhoto } from "@/features/constructor/lib/cover-photo";
import { isPhotoTheme, requiresCoverPhoto } from "@/features/onboarding/lib/editorial-themes";
import { usePublicationState, type PublicationState } from "@/features/constructor/ui/use-publication-state";
import { isBook } from "@/invitations/russian-book/settings";
import { ContentEditor } from "./studio-content";
import { DesignEditor } from "./studio-design";
import { DesignTabs } from "./studio-design-tabs";
import { MediaPanel } from "@/features/constructor/ui/media-panel";
import { studioCopy, type StudioCopy } from "./studio-copy";
import { designSectionsFor, type CoverTool, type DesignEdition, type DesignSection, type GuestSection, type StudioTab } from "./sections";
import { usePreviewChapters, type PreviewChapter } from "./use-preview-chapters";
import { studioScrollPort } from "./studio-scroll-port";
import { createCoverPreviewFeed } from "@/features/constructor/lib/cover-preview-feed";
import { StudioCoverDeviceContext, type StudioCoverDevice } from "./studio-cover-device";
import { rendererFor } from "@/invitations/registry";
import { initialScreen, nextScreen, destination, steps, type Screen, type Target } from "./workflow";
import { useSession } from "./use-session";
import { PreviewSurface } from "./preview-surface";
import a from "./atelier.module.css";
import s from "./studio.module.css";
import panels from "./panels.module.css";
import polish from "./polish.module.css";

const loading = () => <p role="status" className={s.caption}>Открываем настройки…</p>;
const Extras = dynamic(() => import("@/features/constructor/ui/constructor-sidebar").then((m) => m.ConstructorSidebar), { loading });
const Guests = dynamic(() => import("@/features/constructor/ui/guests-panel").then((m) => m.GuestsPanel), { loading });
const Publish = dynamic(() => import("@/features/constructor/ui/packages-panel").then((m) => m.PackagesPanel), { loading });

const nav = {
  basics: ["Свадьба", Heart], design: ["Дизайн", Palette], details: ["Детали", Rows3],
  guests: ["Гости", UsersRound], publish: ["Публикация", Send],
} as const;

type Props = { initialData: WeddingBuilderData; initialTab: StudioTab; initialDesign?: DesignSection; initialGuestSection?: GuestSection; initialDetails?: boolean; initialGallery?: boolean; copy?: StudioCopy; visualPreview?: boolean; anonymous?: boolean; initialPublication?: PublicationState | null; telegramBot?: string };

export function WeddingStudio({ initialData, initialTab, initialDesign, initialGuestSection, initialGallery, initialDetails, copy, visualPreview = false, anonymous = false, initialPublication, telegramBot = "" }: Props) {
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
  const [screen,setScreen] = useState(() => initialScreen(initialTab, initialDesign, initialGuestSection, initialGallery, initialDetails));
  const tool = screen.step === "details" ? screen.tool : undefined;
  const tab = tool === "after" ? "after" : tool ? "media" :
    screen.step === "basics" || screen.step === "details" ? "content" : screen.step;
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
  const [coverDevice, setCoverDevice] = useState<StudioCoverDevice>("mobile");
  const form = useRef<HTMLDivElement>(null);
  const opener = useRef<HTMLElement | null>(null);
  const previewButton = useRef<HTMLButtonElement>(null);
  const editorTop = useRef(0);
  const designPolicy = useWeddingStore(state=>state.designPolicy);
  const designTheme = useWeddingStore(state=>state.currentTheme);
  const edition: DesignEdition = isAuthorDesign(designTheme, designPolicy) ? "author"
    : isUniversalDesign(designTheme, designPolicy) ? "free" : "legacy";
  const bookMode = useWeddingStore(isBook);
  const album = useWeddingStore(state => rendererFor(state) === "album");
  const canPick = (edition === "free" || album || bookMode) && (tab === "content" || tab === "design");
  const interactive = canPick && (!expanded || picking);
  const availableDesign = designSectionsFor(edition, designTheme, isPhotoTheme(designTheme));
  const design = availableDesign.includes(requestedDesign) ? requestedDesign : "templates";

  const step = expanded ? "preview" : screen.step === "details" ? "details" : tab !== "design" ? tab
    : design === "cover" && coverTool === "text" ? "text" : design;
  const {ready,sync,buttons,restore,split} = useSession(initialData,visualPreview,step);
  const published = useWeddingStore((state) => state.status === "PUBLISHED");
  const draftVersion = useWeddingStore((state) => state.draftVersion);
  // Keep the last confirmed state while switching panels. The first render of
  // Publish can use it without waiting for another client-side request.
  const publication = usePublicationState(initialData.siteId, draftVersion,
    ready && tab === "publish" && !visualPreview, initialPublication);
  const hasPhoto = useWeddingStore(hasCoverPhoto);
  const next = nextScreen(screen.step === "design" ? {...screen,area:design} : screen, requiresCoverPhoto(designTheme) && !hasPhoto);
  const names = useWeddingStore((state) => [state.partnerOneName, state.partnerTwoName].filter(Boolean).join(" и "));
  const accountHref = initialData.siteId ? "/dashboard?project=" + encodeURIComponent(initialData.siteId) : "/dashboard";
  const problem = sync.phase === "error" || sync.phase === "conflict";
  const guests = tab === "guests";
  const view = usePreviewChapters(ready && !guests,
    bookMode ? "BOOK" : designTheme === "VILLA_TOSCANA" || designTheme === "FIREBIRD" ? designTheme : undefined);
  const { canvas, aim, sections } = view;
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
      aim("HERO");
    },
  }), [aim, coverDevice, coverFeed, designTheme, edition]);

  // A desktop proof should keep desktop composition even on a narrow phone.
  // Zoom only the invitation; the surrounding device controls stay full size.
  useEffect(() => {
    const paper = canvas.current;
    if (!ready || guests || !paper || coverDevice !== "desktop") return;
    let lastWidth = 0;
    function fit() {
      if (!paper?.clientWidth || paper.clientWidth === lastWidth) return;
      const available = paper.clientWidth;
      lastWidth = available;
      paper.style.setProperty("--studio-proof-width", available < 900 ? "900px" : "100%");
      paper.style.setProperty("--studio-proof-zoom", String(Math.min(1, available / 900)));
      aim();
    }
    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(paper);
    return () => {
      observer.disconnect();
      paper.style.removeProperty("--studio-proof-width");
      paper.style.removeProperty("--studio-proof-zoom");
    };
  }, [aim, canvas, coverDevice, guests, ready]);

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
    split();
    flushPendingEdits();
    setExpanded(false);
    setQuick(undefined);
    setPicking(false);
    setPlayVillaIntro(false);
    setCoverTool("photo");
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
  }, [aim, coverFeed, decorChapter, initialData.siteId, screen.step, sections, split, visualPreview]);

  const go = useCallback((page:StudioTab, section?:ContentBlockCode | "HERO") => {
    navigate(initialScreen(page, undefined, section === "RSVP" ? "rsvp" : undefined, section === "GALLERY", true));
  }, [navigate]);

  const openDesign = useCallback((area:DesignSection, focusTab = false) => {
    const from = area === "cover" && (screen.step === "publish" || screen.step === "basics") ? screen.step : undefined;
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

  function editSection(block: Target["block"]) {
    if (block === "RSVP") go("guests", "RSVP");
    else if (block === "GALLERY" && expanded && picking) go("media", "GALLERY");
    else if (expanded && picking && window.matchMedia("(max-width:879px)").matches) {
      flushPendingEdits();
      setQuick(block);
    }
    else if (block === "HERO") navigate({step:"basics"});
    else navigate({step:"details", target:{block}});
  }

  if (!ready) {
    return <main className={s.splash} role="status"><span>Пара зовёт</span>Открываем приглашение…</main>;
  }
  return (
    <StudioCoverDeviceContext.Provider value={coverMode}>
      <main className={`${s.studio} ${polish.shell} ${a.shell}`} data-step={screen.step} onPointerDownCapture={split} data-vowly-studio="ready" data-native-scroll={!visualPreview ? "true" : undefined} data-full={expanded} data-editing={quick} data-guests={guests}
        onPlayCapture={event => {
          event.currentTarget.querySelectorAll("audio").forEach(track => {
            if (track !== event.target && !track.paused) track.pause();
          });
        }}>
        {expanded ? (
          <header className={s.reviewBar} data-studio-topbar>
            <span className={s.reviewTitle}>{picking ? "Коснитесь нужного раздела" : tab === "after" ? "Предпросмотр · После свадьбы" : "Предпросмотр приглашения"}</span>
            {canPick && <button className={s.editMode} type="button" aria-pressed={picking}
              onClick={() => { finishQuick(); setPicking(!picking); }}>
              {picking ? <Eye size={16}/> : <Pencil size={16}/>}{picking ? "Просмотр" : "Править"}
            </button>}
          </header>
        ) : <>
          <div className={s.topBar} data-studio-topbar>
            <header className={s.identity}>
              <div className={s.project}>
                <span className={s.names} data-studio-project-name title={names || undefined}>{names || "Приглашение"}</span>
                  <span className={s.status} data-save-state={sync.phase} role="status">
                  {problem ? <CloudAlert size={16}/> : sync.phase === "saving" ? <LoaderCircle size={15}/> :
                    sync.phase === "saved" ? <Check size={16}/> : <i />}
                  {problem ? "Не сохранено" : sync.phase === "idle" && sync.message === "Проект открыт"
                    ? (published ? "Опубликовано" : "Черновик") : sync.message}
                  </span>
              </div>
            </header>
            <div className={s.actions}>
              {!visualPreview && <>
                <button className={a.history} type="button" aria-label="Отменить" title="Отменить" disabled={!buttons.undo} onClick={()=>restore(false)}><Undo2 size={19}/></button>
                <button className={a.history} type="button" aria-label="Повторить" title="Повторить" disabled={!buttons.redo} onClick={()=>restore(true)}><Redo2 size={19}/></button>
              </>}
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
            {steps.map((key,i) => {
              const [title,Icon] = nav[key];
              return <button key={key} type="button" data-studio-tab={key} aria-current={key===screen.step ? "page" : undefined}
                onClick={()=>navigate(key==="design" ? {step:key,area:"templates"} : {step:key})}>
                <span aria-hidden>0{i+1}</span><Icon size={19} aria-hidden/>{title}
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
                {screen.step === "basics" && <div className={a.heading}>
                  <span>Шаг 01 / 05</span><h1>Ваша свадьба</h1>
                </div>}
                {tab === "content" ? <ContentEditor key={screen.step} basics={screen.step==='basics'} pickSection={canPick ? (block) => openPreview(block ?? "HERO", undefined, false, true) : undefined} go={(page, block) => page === "design" ? openDesign("templates", true) : go(page, block)} focus={aim} preview={openPreview}
                  editCover={availableDesign.includes("cover") ? pickPhoto => {
                    if (!pickPhoto || !canPick) return openDesign("cover", true);
                    // Mount the existing file picker during this tap (Safari user activation).
                    flushSync(() => openDesign("cover", true));
                    form.current?.querySelector<HTMLInputElement>('[data-testid="cover-photo-input"]')?.click();
                  } : undefined}
                  editTarget={screen.step==="details"?screen.target:undefined} previewSections={sections}/> :
                  tab === "design" ? <DesignEditor section={design} available={availableDesign} edition={edition} canUpgrade={!visualPreview} go={()=>navigate({step:"basics"})} focus={aim} preview={openPreview}
                    tool={coverTool} setTool={setCoverTool} onChooseTemplate={() => openDesign("templates")}
                    previewIntro={designTheme === "VILLA_TOSCANA" ? (button) => openPreview("HERO", button, true) : undefined}/> :
                  tab === "publish" ? (
                    <div className={panels.publication}>
                      <Publish label={labels?.publishButtonText} previewOnly={visualPreview}
                        anonymous={anonymous} onTemplates={() => openDesign("templates", true)}
                        savePhase={sync.phase} onPreview={() => openPreview()} publication={publication} botUsername={telegramBot} />
                    </div>
                  ) : guests ? <Guests onPublish={() => go("publish")} section={screen.step==="guests"?screen.area:undefined} onSectionChange={area=>navigate({step:"guests",area})}/> : (
                    <div className={panels.tools} data-studio-tool={tab}>
                      {tab === "media" ? <>
                        <MediaPanel scope={tool === "gallery" ? "gallery" : "all"}/>
                      </> : <Extras key={tab} activeTab="after" onPreview={button => openPreview("HERO", button)}/>}
                    </div>
                  )}
              </div>
            </div>
            {next && !expanded && !tool && <div className={a.footer}>
              <button type="button" data-studio-next={next.screen.step} onClick={()=>{
                if (!form.current?.querySelector('[data-media-scope="cover"][aria-busy="true"]')) navigate(next.screen);
              }}>{next.label}<ArrowRight size={18}/></button>
            </div>}
          </section>
          {!guests && <PreviewSurface view={view} expanded={expanded} quick={quick} interactive={interactive}
            picking={picking} bookMode={bookMode} after={tab==="after"} intro={playVillaIntro} free={edition==="free"}
            closePreview={closePreview} editSection={editSection} openCover={()=>openDesign("cover")}/>}
        </div>
        {quick && expanded && <QuickEdit key={quick} block={quick} sync={sync} go={go} design={openDesign} done={finishQuick}/>}
      </main>
    </StudioCoverDeviceContext.Provider>
  );
}
