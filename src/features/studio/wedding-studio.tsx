"use client";

import {
  ArrowLeft, ArrowRight, Check, CloudAlert, UserRound,
  Eye, Pencil, LoaderCircle, Monitor, Palette, Rows3, Send, Smartphone, UsersRound,
} from "lucide-react";
import dynamic from "next/dynamic";
import { flushSync } from "react-dom";
import { isStudioStep } from "./visits";
import { QuickEdit } from "./quick-edit";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import type { ContentBlockCode, WeddingBuilderData } from "@/entities/wedding/model";
import {
  editorHasUnsavedChanges, flushPendingEdits, persistSiteExtras,
  watchEditorSaves, type EditorSaveStatus,
} from "@/features/constructor/lib/persist-site-extras";
import { useWeddingStore } from "@/features/constructor/model/wedding-store";
import { isAuthorDesign, isUniversalDesign } from "@/features/constructor/lib/design-editions";
import { hasCoverPhoto } from "@/features/constructor/lib/cover-photo";
import { isPhotoTheme, requiresCoverPhoto } from "@/features/onboarding/lib/editorial-themes";
import { InvitationPreview } from "@/features/constructor/ui/invitation-preview";
import { usePublicationState, type PublicationState } from "@/features/constructor/ui/use-publication-state";
import { book, isBook } from "@/invitations/russian-book/settings";
import { ContentEditor } from "./studio-content";
import { DesignEditor } from "./studio-design";
import { DesignTabs } from "./studio-design-tabs";
import { MediaPanel } from "@/features/constructor/ui/media-panel";
import { studioCopy, type StudioCopy } from "./studio-copy";
import { designNextStep, designSectionsFor, type CoverTool, studioDesignSection, studioDestination, type DesignEdition, type DesignSection, type GuestSection, type StudioBlock, type StudioTab } from "./sections";
import { chapterTitles, usePreviewChapters, type PreviewChapter } from "./use-preview-chapters";
import { studioScrollPort } from "./studio-scroll-port";
import { createCoverPreviewFeed } from "@/features/constructor/lib/cover-preview-feed";
import { StudioCoverDeviceContext, type StudioCoverDevice } from "./studio-cover-device";
import s from "./studio.module.css";
import panels from "./panels.module.css";
import polish from "./polish.module.css";

const loading = () => <p role="status" className={s.caption}>Открываем настройки…</p>;
const Extras = dynamic(() => import("@/features/constructor/ui/constructor-sidebar").then((m) => m.ConstructorSidebar), { loading });
const Guests = dynamic(() => import("@/features/constructor/ui/guests-panel").then((m) => m.GuestsPanel), { loading });
const Publish = dynamic(() => import("@/features/constructor/ui/packages-panel").then((m) => m.PackagesPanel), { loading });

const nav = [
  ["content", "Содержание", Rows3], ["design", "Дизайн", Palette],
  ["guests", "Гости", UsersRound], ["publish", "Публикация", Send],
] as const;
type EditorTab = Exclude<StudioTab, "styles" | "music" | "crew">;
function mainTab(tab: StudioTab): EditorTab { return tab === "crew" ? "guests" : tab === "styles" || tab === "music" ? "design" : tab; }
type EditTarget = { block: StudioBlock | "HERO" };
type Props = { initialData: WeddingBuilderData; initialTab: StudioTab; initialDesign?: DesignSection; initialGuestSection?: GuestSection; initialGallery?: boolean; copy?: StudioCopy; visualPreview?: boolean; anonymous?: boolean; initialPublication?: PublicationState | null; telegramBot?: string };

export function WeddingStudio({ initialData, initialTab, initialDesign, initialGuestSection, initialGallery, copy, visualPreview = false, anonymous = false, initialPublication, telegramBot = "" }: Props) {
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
  const [tab, setTab] = useState(() => mainTab(initialTab));
  const [requestedDesign, setDesign] = useState(() => initialDesign ?? studioDesignSection(undefined,initialTab));
  const [coverTool, setCoverTool] = useState<CoverTool>("photo");
  const [coverOrigin, setCoverOrigin] = useState<"publish" | "templates" | "editor">("editor");
  const [detail, setDetail] = useState<ContentBlockCode | "HERO" | undefined>(initialGallery ? "GALLERY" : undefined);
  const [guestSection, setGuestSection] = useState<GuestSection | undefined>(initialTab === "crew" ? "day" : initialGuestSection);
  const [editTarget, setEditTarget] = useState<EditTarget>();
  const [picking, setPicking] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [playVillaIntro, setPlayVillaIntro] = useState(false);
  const [quick, setQuick] = useState<EditTarget["block"]>();
  const finishQuick = useCallback(() => {
    flushPendingEdits();
    setQuick(undefined);
  }, []);
  const [coverFeed] = useState(createCoverPreviewFeed);
  const [coverDevice, setCoverDevice] = useState<StudioCoverDevice>("mobile");
  const [mediaReturn, setMediaReturn] = useState<"publish" | "design" | "content">(initialGallery ? "content" : "design");
  const [sync, setSync] = useState<EditorSaveStatus>({ phase: "idle", message: "Открываем…" });
  const form = useRef<HTMLDivElement>(null);
  const opener = useRef<HTMLElement | null>(null);
  const previewButton = useRef<HTMLButtonElement>(null);
  const editorTop = useRef(0);
  const project = useRef<WeddingBuilderData | null>(null);
  const panelScroll = useRef(0);
  const designScroll = useRef<Partial<Record<DesignSection, number>>>({});
  const openBlock = useRef<StudioBlock | undefined>(undefined);
  const previousTask = useRef<{ tab: StudioTab; detail?: ContentBlockCode | "HERO" }>({ tab: "content" });
  const ready = useWeddingStore((state) => state.initializedSiteId === initialData.siteId);
  const published = useWeddingStore((state) => state.status === "PUBLISHED");
  const draftVersion = useWeddingStore((state) => state.draftVersion);
  // Keep the last confirmed state while switching panels. The first render of
  // Publish can use it without waiting for another client-side request.
  const publication = usePublicationState(initialData.siteId, draftVersion,
    ready && tab === "publish" && !visualPreview, initialPublication);
  const designPolicy = useWeddingStore(state=>state.designPolicy);
  const designTheme = useWeddingStore(state=>state.currentTheme);
  const edition: DesignEdition = isAuthorDesign(designTheme, designPolicy) ? "author"
    : isUniversalDesign(designTheme, designPolicy) ? "free" : "legacy";
  const bookMode = useWeddingStore(isBook);
  const labelsForChapters = bookMode ? {...chapterTitles,...book.chapters} : chapterTitles;
  const canPick = (edition === "free" || bookMode) && (tab === "content" || tab === "design");
  const interactive = canPick && (!expanded || picking);
  const availableDesign = designSectionsFor(edition, isPhotoTheme(designTheme));
  const design = availableDesign.includes(requestedDesign) ? requestedDesign : "templates";

  const firstVisits = useRef(new Set<string>());
  const step = expanded ? "preview" : tab !== "design" ? tab
    : design === "cover" && coverTool === "text" ? "text" : design;
  useEffect(() => {
    const id = initialData.siteId;
    if (!ready || !id || visualPreview || !isStudioStep(step)) return;
    const key = id + ":" + step;
    const record = () => {
      if (document.visibilityState !== "visible" || firstVisits.current.has(key)) return;
      const seen = firstVisits.current;
      seen.add(key);
      void fetch("/api/wedding-sites/" + encodeURIComponent(id) + "/visit", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ step }), keepalive: true,
      }).then(response => { if (!response.ok) seen.delete(key); }).catch(() => seen.delete(key));
    };
    record();
    document.addEventListener("visibilitychange", record);
    window.addEventListener("online", record);
    return () => {
      document.removeEventListener("visibilitychange", record);
      window.removeEventListener("online", record);
    };
  }, [ready, visualPreview, step, initialData.siteId]);

  const hasPhoto = useWeddingStore(hasCoverPhoto);
  const nextStep = tab === "design" && !visualPreview
    ? bookMode && design === "cover" && coverOrigin !== "publish"
      ? { target: "letter" as const, label: "К письму" }
      : designNextStep(design, edition, coverTool, coverOrigin, requiresCoverPhoto(designTheme) && !hasPhoto, hasPhoto)
    : undefined;

  const names = useWeddingStore((state) => [state.partnerOneName, state.partnerTwoName].filter(Boolean).join(" и "));
  const accountHref = initialData.siteId ? "/dashboard?project=" + encodeURIComponent(initialData.siteId) : "/dashboard";
  const problem = sync.phase === "error" || sync.phase === "conflict";
  const guests = tab === "guests";
  const group = tab === "design" ? "design" : tab === "media" ? mediaReturn : tab === "publish" ? "publish" : "content";
  const secondary = !guests && tab !== group;
  const { canvas, aim, sections, unavailable } = usePreviewChapters(ready && !guests,
    bookMode ? "BOOK" : designTheme === "VILLA_TOSCANA" || designTheme === "FIREBIRD" ? designTheme : undefined);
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

  // A URL change (e.g. opening Cover) can refresh the server props after a
  // local edit. Never replace the active save queue with that older snapshot.
  useEffect(() => {
    if (project.current?.siteId !== initialData.siteId || !project.current || visualPreview) {
      project.current = initialData;
      useWeddingStore.getState().initialize(initialData);
    }
  }, [initialData, visualPreview]);

  const sessionKey = visualPreview ? initialData : initialData.siteId;
  useEffect(() => {
    const stop = watchEditorSaves(setSync);
    const visibility = () => { if (document.visibilityState === "hidden") flushPendingEdits(); };
    const leave = (event: BeforeUnloadEvent) => {
      if (!editorHasUnsavedChanges()) return;
      flushPendingEdits();
      event.preventDefault();
      event.returnValue = true;
    };
    document.addEventListener("visibilitychange", visibility);
    window.addEventListener("pagehide", flushPendingEdits);
    window.addEventListener("online", flushPendingEdits);
    window.addEventListener("beforeunload", leave);
    return () => {
      stop();
      document.removeEventListener("visibilitychange", visibility);
      window.removeEventListener("pagehide", flushPendingEdits);
      window.removeEventListener("online", flushPendingEdits);
      window.removeEventListener("beforeunload", leave);
    };
  }, [sessionKey]);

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

  useEffect(() => {
    if (ready && !visualPreview && tab === "design" && design !== requestedDesign)
      window.history.replaceState(null, "", studioDestination(initialData.siteId, "design", design));
  }, [ready, visualPreview, tab, design, requestedDesign, initialData.siteId]);

  const go = useCallback((requested: StudioTab, section?: ContentBlockCode | "HERO", edit?: EditTarget, area?: DesignSection) => {
    const next = mainTab(requested);
    const requestedArea = area ?? (requested === "styles" || requested === "music"
      ? studioDesignSection(undefined,requested) : design);
    const nextDesign = availableDesign.includes(requestedArea) ? requestedArea : "templates";
    if (next === "design" && tab === "design" && nextDesign === design && !expanded) return;
    setCoverTool("photo");
    if (next === "design" && nextDesign === "cover") {
      setCoverOrigin(tab === "publish" ? "publish" : tab === "design" && design === "templates" ? "templates" : "editor");
    }
    setQuick(undefined);
    setDetail(section);
    flushPendingEdits();
    const previousTop = expanded ? editorTop.current : form.current ? studioScrollPort(form.current).position : 0;
    if (tab === "design") designScroll.current[design] = previousTop;
    if (tab === "content") {
      panelScroll.current = previousTop;
      const current = form.current?.querySelector<HTMLElement>('[data-studio-block][data-open="true"]');
      openBlock.current = current?.dataset.studioBlock as StudioBlock | undefined;
    }
    if (next === "guests" && tab !== "guests") previousTask.current = { tab, detail };
    if (next === "media" && (tab === "content" || tab === "design" || tab === "publish")) setMediaReturn(tab);
    const back = (secondary && (next === group || (tab === "media" && mediaReturn === next)))
      || (guests && next === previousTask.current.tab);
    const target = edit ?? (back && next === "content" && openBlock.current ? { block: openBlock.current } : undefined);
    setEditTarget(target);
    // Cover opens on the crop tool, even after we left it partway down the lettering list.
    const restore = next === "design" && nextDesign !== "cover" ? (designScroll.current[nextDesign] ?? 0)
      : back && next === "content" ? panelScroll.current : 0;
    setExpanded(false);
    setPlayVillaIntro(false);
    coverFeed.set(null);
    setCoverDevice("mobile");
    setTab(next);
    if (next === "design") setDesign(nextDesign);
    const nextGuestSection = requested === "crew" ? "day" : next === "guests" && section === "RSVP" ? "rsvp" : guestSection;
    if (nextGuestSection !== guestSection) setGuestSection(nextGuestSection);
    const routeDetail = next === "design" ? nextDesign : next === "media" && section === "GALLERY" ? "gallery" :
      next === "guests" ? nextGuestSection : undefined;
    if (!visualPreview) window.history.replaceState(null, "", studioDestination(initialData.siteId, next, routeDetail));
    if (!target) requestAnimationFrame(() => {
      if (form.current) studioScrollPort(form.current).move(restore);
      if (tab !== "design" || next !== "design") form.current?.focus({ preventScroll: true });
    });
    if (target) aim(target.block);
    else if (section) aim(section);
    else if (next === "design" && nextDesign === "date") aim(sections.includes("WELCOME") ? "WELCOME" : sections.includes("COUNTDOWN") ? "COUNTDOWN" : undefined);
    else if ((next === "design" && ["cover","templates"].includes(nextDesign)) || next === "publish" || next === "media" || next === "after") aim("HERO");
  }, [aim, availableDesign, coverFeed, design, detail, expanded, group, guests, guestSection, initialData.siteId, mediaReturn, secondary, sections, tab, visualPreview]);

  function openGuestSection(section: GuestSection) {
    setGuestSection(section);
    if (!visualPreview) window.history.replaceState(null, "", studioDestination(initialData.siteId, "guests", section));
  }

  function openDesign(area: DesignSection, focusTab = false) {
    go("design", undefined, undefined, area);
    if (focusTab) requestAnimationFrame(() => document.getElementById("studio-design-tab-" + area)?.focus({ preventScroll: true }));
  }

  function advance() {
    if (!nextStep || form.current?.querySelector('[data-media-scope="cover"][aria-busy="true"]')) return;
    const { target } = nextStep;
    if (target === "letter") return go("content", undefined, {block:"WELCOME"});
    if (target === "guests" || target === "publish") return go(target);
    const area = target === "text" ? "cover" : target;
    delete designScroll.current[area];
    openDesign(area, true);
    if (target === "text") setCoverTool("text");
  }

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
    const media = () => go("design", undefined, undefined, "cover");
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
  }, [go, expanded, closePreview, quick]);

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

  function editSection(block: EditTarget["block"]) {
    if (block === "RSVP") go("guests", "RSVP");
    else if (block === "GALLERY" && expanded && picking) go("media", "GALLERY");
    else if (expanded && picking && window.matchMedia("(max-width:879px)").matches) {
      flushPendingEdits();
      setQuick(block);
    }
    else if (!bookMode && block === "COUNTDOWN") go("design", block, undefined, "date");
    else go("content", undefined, { block });
  }

  if (!ready) {
    return <main className={s.splash} role="status"><span>Пара зовёт</span>Открываем приглашение…</main>;
  }
  return (
    <StudioCoverDeviceContext.Provider value={coverMode}>
      <main className={`${s.studio} ${polish.shell}`} data-vowly-studio="ready" data-native-scroll={!visualPreview ? "true" : undefined} data-full={expanded} data-editing={quick} data-guests={guests}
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
              {guests ? <button type="button" className={s.reviewBack}
                onClick={() => go(previousTask.current.tab, previousTask.current.detail)}><ArrowLeft size={17} aria-hidden /> К правкам</button> : <>
                {!secondary && !visualPreview && <a className={s.projectsLink} href={accountHref} aria-label="Личный кабинет" title="Личный кабинет"
                  onClick={event => {
                    if (!editorHasUnsavedChanges() || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
                    event.preventDefault();
                    void persistSiteExtras().then(() => router.push(accountHref)).catch(() => undefined);
                  }}>
                  <UserRound size={17} aria-hidden /> <span className={s.projectsLong}>Личный кабинет</span>
                </a>}
                <button className={s.previewAction} type="button" data-preview-toggle ref={previewButton}
                  aria-expanded="false" aria-controls="studio-preview" onClick={() => openPreview()}>
                  <Eye size={17} aria-hidden />
                  <span data-product-field="constructor.previewButtonText">{labels?.previewButtonText || "Просмотр"}</span>
                </button>
              </>}
            </div>
          </div>
          <nav className={s.tabs} aria-label="Редактор приглашения">
            {nextStep && <button className={s.advance} type="button" data-studio-next={nextStep.target} onClick={advance}>
              {nextStep.label} <ArrowRight size={17} aria-hidden/>
            </button>}
            {nav.map(([key, title, Icon]) => (
              <button key={key} type="button" data-studio-tab={key} aria-current={key === (guests ? "guests" : group) ? "page" : undefined}
                onClick={() => go(key)}><Icon aria-hidden="true" size={19}/>{title}</button>
            ))}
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
                {secondary && !guests && <button type="button" className={s.back} onClick={() => go(tab === "media" ? mediaReturn : group)}>
                  <ArrowLeft size={17}/> {tab === "media" && mediaReturn === "publish" ? "К публикации" :
                    (tab === "media" ? mediaReturn : group) === "design" ? "К дизайну" : "К содержанию"}
                </button>}
                {tab === "content" ? <ContentEditor pickSection={canPick ? (block) => openPreview(block ?? "HERO", undefined, false, true) : undefined} go={(page, block) => page === "design" ? openDesign("templates", true) : go(page, block)} focus={aim} preview={openPreview}
                  editCover={availableDesign.includes("cover") ? pickPhoto => {
                    if (!pickPhoto || !canPick) return openDesign("cover", true);
                    // Mount the existing file picker during this tap (Safari user activation).
                    flushSync(() => openDesign("cover", true));
                    form.current?.querySelector<HTMLInputElement>('[data-testid="cover-photo-input"]')?.click();
                  } : undefined}
                  editTarget={editTarget} previewSections={sections}/> :
                  tab === "design" ? <DesignEditor section={design} available={availableDesign} edition={edition} canUpgrade={!visualPreview} go={go} focus={aim} preview={openPreview}
                    tool={coverTool} setTool={setCoverTool} onChooseTemplate={() => setDesign("templates")}
                    previewIntro={designTheme === "VILLA_TOSCANA" ? (button) => openPreview("HERO", button, true) : undefined}/> :
                  tab === "publish" ? (
                    <div className={panels.publication}>
                      <Publish label={labels?.publishButtonText} previewOnly={visualPreview}
                        anonymous={anonymous} onTemplates={() => openDesign("templates", true)}
                        savePhase={sync.phase} onPreview={() => openPreview()} publication={publication} botUsername={telegramBot} />
                    </div>
                  ) : guests ? <Guests onPublish={() => go("publish")} section={guestSection} onSectionChange={openGuestSection}/> : (
                    <div className={panels.tools} data-studio-tool={tab}>
                      {tab === "media" ? <>
                        <MediaPanel scope={detail === "GALLERY" ? "gallery" : "all"}/>
                      </> : <Extras key={tab} activeTab={tab} onPreview={button => openPreview("HERO", button)}/>}
                    </div>
                  )}
              </div>
            </div>
          </section>

          {!guests && <section id="studio-preview" className={s.canvas} data-wide={coverDevice === "desktop"}
            data-preview-device={coverDevice} aria-label="Предпросмотр приглашения">
            <div className={s.viewbar} inert={!!quick} data-preview-toolbar>
              <div className={s.previewDevices} role="group" aria-label="Устройство предпросмотра">
                {([["mobile", "Телефон", Smartphone], ["desktop", "Компьютер", Monitor]] as const).map(([device, label, Icon]) =>
                  <button type="button" key={device} aria-pressed={coverDevice === device} onClick={() => {
                    if (coverDevice === device) return;
                    coverFeed.set(null);
                    setCoverDevice(device);
                    aim();
                  }}><Icon size={15} aria-hidden="true"/>{label}</button>)}
              </div>
              {expanded && <button type="button" className={s.resumeEditing} data-preview-toggle
                aria-expanded="true" aria-controls="studio-preview" onClick={closePreview}>
                <ArrowLeft size={17} aria-hidden="true"/> К правкам
              </button>}
            </div>
            {unavailable && <p className={s.missing} role="status">
              Раздел «{labelsForChapters[unavailable]}» пока не виден гостям.
            </p>}
            <div ref={canvas} className={s.paper} data-interactive={interactive || undefined}
              onClick={interactive ? event => {
                const node = event.target;
                if (!(node instanceof Element) || node.closest("a,button,input,label,textarea,select,summary,[role=button]") ||
                    !window.getSelection()?.isCollapsed) return;
                const code = node.closest<HTMLElement>("[data-vowly-block]")?.dataset.vowlyBlock as PreviewChapter | undefined;
                if (!code || code === "POST_WEDDING" || !sections.includes(code)) return;
                if (bookMode && node.closest("[data-book-signature]")) editSection("HERO");
                else if (bookMode && node.closest("[data-letter]")) editSection("WELCOME");
                else if (bookMode && code === "HERO" && node.closest("[data-cover-portrait]") && picking) editSection("HERO");
                else if (code === "HERO" && !node.closest("[data-photo-content]")) openDesign("cover", true);
                else editSection(code);
              } : undefined} tabIndex={0} role="region" aria-label="Прокрутить приглашение">
              <InvitationPreview previewMode={coverDevice} guestPreview={expanded && !(bookMode && picking)} coverPreviewFeed={coverMode.feed} previewAfterWedding={tab === "after"} allowVillaIntro={expanded && playVillaIntro}
                sectionControl={interactive ? code => <button type="button" className={s.chapterEdit}
                  data-edit-chapter={code} onClick={() => editSection(code)}
                  aria-label={"Изменить: " + (code === "HERO" ? "имена и дату" : labelsForChapters[code])}>
                  <Pencil size={15} strokeWidth={1.7} aria-hidden/>
                </button> : undefined}
                onChooseCover={(!expanded || interactive) && edition === "free" && tab !== "after" ? () => openDesign("cover", true) : undefined}/>
            </div>
          </section>}
        </div>
        {quick && expanded && <QuickEdit key={quick} block={quick} sync={sync} go={go} design={openDesign} done={finishQuick}/>}
      </main>
    </StudioCoverDeviceContext.Provider>
  );
}
