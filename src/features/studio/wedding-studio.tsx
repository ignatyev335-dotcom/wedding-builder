"use client";

import {
  ArrowLeft, ArrowRight, ArrowUpRight, Check, ChevronDown, ChevronLeft, CloudAlert,
  Eye, Layers2, LoaderCircle, Monitor, Palette, PencilLine, Rows3, Send, Smartphone, UsersRound,
} from "lucide-react";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";

import type { ContentBlockCode, WeddingBuilderData } from "@/entities/wedding/model";
import {
  editorHasUnsavedChanges, flushPendingEdits, openSavedView, persistSiteExtras,
  watchEditorSaves, type EditorSaveStatus,
} from "@/features/constructor/lib/persist-site-extras";
import { useWeddingStore } from "@/features/constructor/model/wedding-store";
import { InvitationPreview } from "@/features/constructor/ui/invitation-preview";
import { ContentEditor } from "./studio-content";
import { DesignEditor } from "./studio-design";
import { studioCopy, type StudioCopy } from "./studio-copy";
import { studioDestination, type StudioBlock, type StudioTab } from "./sections";
import { chapterTitles, usePreviewChapters, type PreviewChapter } from "./use-preview-chapters";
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
const designPages = ["design", "media", "styles", "music"];
type EditTarget = { block: StudioBlock | "HERO" };
type Props = { initialData: WeddingBuilderData; initialTab: StudioTab; initialRsvp?: boolean; copy?: StudioCopy; visualPreview?: boolean };

export function WeddingStudio({ initialData, initialTab, initialRsvp, copy, visualPreview = false }: Props) {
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
  const [tab, setTab] = useState(initialTab);
  const [detail, setDetail] = useState<ContentBlockCode | "HERO" | undefined>(initialRsvp ? "RSVP" : undefined);
  const [editTarget, setEditTarget] = useState<EditTarget>();
  const [expanded, setExpanded] = useState(false);
  const [wide, setWide] = useState(false);
  const [mediaReturn, setMediaReturn] = useState<"publish" | "design" | "content">("design");
  const [sync, setSync] = useState<EditorSaveStatus>({ phase: "idle", message: "Открываем…" });
  const form = useRef<HTMLDivElement>(null);
  const opener = useRef<HTMLElement | null>(null);
  const previewButton = useRef<HTMLButtonElement>(null);
  const editorTop = useRef(0);
  const panelScroll = useRef({ content: 0, design: 0 });
  const openBlock = useRef<StudioBlock | undefined>(undefined);
  const previousTask = useRef<{ tab: StudioTab; detail?: ContentBlockCode | "HERO" }>({ tab: "content" });
  const ready = useWeddingStore((state) => state.initializedSiteId === initialData.siteId);
  const published = useWeddingStore((state) => state.status === "PUBLISHED");
  const names = useWeddingStore((state) => [state.partnerOneName, state.partnerTwoName].filter(Boolean).join(" и "));
  const slug = initialData.slug;
  const accountHref = initialData.siteId ? "/dashboard?project=" + encodeURIComponent(initialData.siteId) : "/dashboard";
  const problem = sync.phase === "error" || sync.phase === "conflict";
  const guests = tab === "guests";
  const group = designPages.includes(tab) ? "design" : tab === "publish" ? "publish" : "content";
  const secondary = !guests && tab !== group;
  const { canvas, aim, chapter, sections, unavailable } = usePreviewChapters(ready && !guests);

  useEffect(() => {
    useWeddingStore.getState().initialize(initialData);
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
  }, [initialData]);

  useEffect(() => {
    const splitView = window.matchMedia("(min-width: 880px)");
    function resize() {
      if (splitView.matches) return;
      setWide(false);
      if (!expanded) canvas.current?.querySelectorAll("audio").forEach((track) => track.pause());
    }
    resize();
    splitView.addEventListener("change", resize);
    return () => splitView.removeEventListener("change", resize);
  }, [canvas, expanded]);

  const go = useCallback((next: StudioTab, section?: ContentBlockCode | "HERO", edit?: EditTarget) => {
    setDetail(section);
    flushPendingEdits();
    if (tab === "content" || tab === "design") panelScroll.current[tab] = form.current?.scrollTop ?? 0;
    if (tab === "content") {
      const current = form.current?.querySelector<HTMLElement>('[data-studio-block][data-open="true"]');
      openBlock.current = current?.dataset.studioBlock as StudioBlock | undefined;
    }
    if (next === "guests" && tab !== "guests") previousTask.current = { tab, detail };
    if (next === "media" && (tab === "content" || tab === "design" || tab === "publish")) setMediaReturn(tab);
    const back = (secondary && (next === group || (tab === "media" && mediaReturn === next)))
      || (guests && next === previousTask.current.tab);
    // A numeric offset alone would land on the wrong question if an accordion
    // closed when the owner opened the gallery, map or guest settings.
    const target = edit ?? (back && next === "content" && openBlock.current
      ? { block: openBlock.current } : undefined);
    setEditTarget(target);
    const restore = back && (next === "content" || next === "design") ? panelScroll.current[next] : 0;
    if (tab === "after" && next !== "after") useWeddingStore.getState().setPostWeddingMode(false);
    setExpanded(false);
    setTab(next);
    if (!visualPreview) window.history.replaceState(null, "", studioDestination(initialData.siteId, next, section === "RSVP" ? "rsvp" : undefined));
    if (!target && !(next === "design" && section === "COUNTDOWN")) requestAnimationFrame(() => {
      form.current?.scrollTo({ top: restore, behavior: "instant" });
      form.current?.focus({ preventScroll: true });
    });
    if (target) aim(target.block);
    else if (section) aim(section);
    else if (next === "design" || next === "publish" || next === "media" || next === "after") aim("HERO");
  }, [aim, detail, group, guests, initialData.siteId, mediaReturn, secondary, tab, visualPreview]);

  const closePreview = useCallback(() => {
    setExpanded(false);
    requestAnimationFrame(() => {
      form.current?.scrollTo({ top: editorTop.current, behavior: "instant" });
      const button = opener.current?.isConnected ? opener.current : previewButton.current;
      button?.focus({ preventScroll: true });
    });
  }, []);

  useEffect(() => {
    const publish = () => go("publish");
    const media = () => go("media");
    const escape = (event: KeyboardEvent) => {
      if (event.key === "Escape" && expanded && !event.defaultPrevented &&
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
  }, [go, expanded, closePreview]);

  function openPreview(block?: PreviewChapter) {
    opener.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    editorTop.current = form.current?.scrollTop ?? 0;
    flushPendingEdits();
    setExpanded(true);
    aim(block);
    requestAnimationFrame(() => canvas.current?.focus({ preventScroll: true }));
  }

  function editChapter() {
    if (chapter === "POST_WEDDING") go("after");
    else go("content", undefined, { block: chapter });
  }

  if (!ready) {
    return <main className={s.splash} role="status"><span>Vowly</span>Открываем приглашение…</main>;
  }
  return (
    <main className={`${s.studio} ${polish.shell}`} data-vowly-studio="ready" data-full={expanded} data-guests={guests}>
      {expanded ? (
        <header className={s.reviewBar}>
          <button type="button" className={s.reviewBack} data-preview-toggle
            aria-expanded="true" aria-controls="studio-preview" onClick={closePreview}>
            <ArrowLeft size={17}/> К правкам
          </button>
          <span className={s.reviewTitle}>Просмотр</span>
          {tab !== "publish" && <button type="button" className={s.previewAction}
            onClick={() => go("publish")}>К публикации <ArrowRight size={16}/></button>}
        </header>
      ) : <>
        <header className={s.identity}>
          <a className={s.accountBack} href={accountHref}
            onClick={(event) => {
              if (!editorHasUnsavedChanges() || event.metaKey || event.ctrlKey) return;
              event.preventDefault();
              void persistSiteExtras().then(() => router.push(accountHref)).catch(() => undefined);
            }}>
            <ChevronLeft size={17} aria-hidden /> Личный кабинет
          </a>
          <div className={s.project}>
            <span className={s.names}>{names || "Приглашение"}</span>
            <span className={s.status} data-save-state={sync.phase} role="status">
              {problem ? <CloudAlert size={16}/> : sync.phase === "saving" ? <LoaderCircle size={15}/> :
                sync.phase === "saved" ? <Check size={16}/> : <i />}
              {problem ? "Не сохранено" : sync.phase === "idle" && sync.message === "Проект открыт"
                ? (published ? "Опубликовано" : "Черновик") : sync.message}
            </span>
          </div>
        </header>
        <nav className={s.tabs} aria-label="Редактор приглашения">
          {nav.map(([key, title, Icon]) => (
            <button key={key} type="button" data-studio-tab={key} aria-current={key === (guests ? "guests" : group) ? "page" : undefined}
              onClick={() => go(key)}><Icon aria-hidden="true" size={19}/>{title}</button>
          ))}
        </nav>
        <div className={s.actions}>
          {guests ? <button type="button" className={s.reviewBack}
            onClick={() => go(previousTask.current.tab, previousTask.current.detail)}><ArrowLeft size={17}/> К правкам</button> :
            <button className={s.previewAction} type="button" data-preview-toggle ref={previewButton}
              aria-expanded="false" aria-controls="studio-preview" onClick={() => openPreview()}>
              <Eye size={17}/>
              <span data-product-field="constructor.previewButtonText">{labels?.previewButtonText || "Просмотр"}</span>
            </button>}
        </div>
      </>}

      {problem && <div role="alert" className={s.alert}>
        <span>{sync.message}</span>
        {sync.phase === "conflict"
          ? <button type="button" onClick={() => window.location.reload()}>Перезагрузить</button>
          : <button type="button" onClick={flushPendingEdits}>Повторить</button>}
      </div>}

      <div className={s.work}>
        <section className={s.editor} aria-label="Настройки приглашения">
          <div className={`${s.panel} ${polish.panel}`} data-studio-page={tab} ref={form} tabIndex={-1} onBlur={(event) => {
            if (event.target.matches("input:not([type=file]), textarea, select")) flushPendingEdits();
          }}>
            <div className={guests ? panels.guests : s.inner} data-studio-inner={tab}>
              {secondary && !guests && <button type="button" className={s.back} onClick={() => go(tab === "media" ? mediaReturn : group)}>
                <ArrowLeft size={17}/> {tab === "media" && mediaReturn === "publish" ? "К публикации" :
                  (tab === "media" ? mediaReturn : group) === "design" ? "К дизайну" : "К содержанию"}
              </button>}
              {tab === "content" ? <ContentEditor go={go} focus={aim} preview={openPreview} editTarget={editTarget} previewSections={sections}/> :
                tab === "design" ? <DesignEditor go={go} focus={aim} preview={openPreview} openTimer={detail === "COUNTDOWN"}/> :
                tab === "publish" ? (
                  <div className={panels.publication}>
                    <Publish label={labels?.publishButtonText} previewOnly={visualPreview}/>
                    {slug && !visualPreview && <a className={s.savedView} target="_blank" rel="noopener noreferrer"
                      href={"/wedding/" + encodeURIComponent(slug) + "?preview=1"}
                      onClick={(event) => { event.preventDefault(); void openSavedView(event.currentTarget.href); }}>
                      <Eye size={17}/> Проверить черновик как гость <ArrowUpRight size={16}/>
                    </a>}
                  </div>
                ) : guests ? <Guests onPublish={() => go("publish")} initialSection={detail === "RSVP" ? "rsvp" : undefined}/> : (
                  <div className={panels.tools} data-studio-tool={tab}>
                    <Extras key={tab} activeTab={tab}/>
                  </div>
                )}
            </div>
          </div>
        </section>

        {!guests && <section id="studio-preview" className={s.canvas} data-wide={wide} aria-label="Предпросмотр приглашения">
          <div className={s.viewbar}>
            <label className={s.jump}>
              <Layers2 size={16} aria-hidden="true"/>
              <span aria-hidden="true">{chapterTitles[chapter]}</span>
              <ChevronDown size={15} aria-hidden="true"/>
              <select aria-label="Раздел приглашения" value={chapter}
                onChange={(event) => aim(event.target.value as PreviewChapter)}>
                {sections.map((key) => <option key={key} value={key}>{chapterTitles[key]}</option>)}
              </select>
            </label>
            <div className={s.devices} role="group" aria-label="Устройство">
              <button type="button" aria-label="Телефон" title="Телефон" aria-pressed={!wide} onClick={() => setWide(false)}><Smartphone size={17}/></button>
              <button type="button" aria-label="Компьютер" title="Компьютер" aria-pressed={wide} onClick={() => setWide(true)}><Monitor size={18}/></button>
            </div>
            <button type="button" className={s.editChapter} aria-label={"Изменить раздел: " + chapterTitles[chapter]}
              onClick={editChapter}><PencilLine size={16}/> Изменить</button>
          </div>
          {unavailable && <p className={s.missing} role="status">
            Раздел «{chapterTitles[unavailable]}» пока не виден гостям.
          </p>}
          <div ref={canvas} className={s.paper} tabIndex={0} role="region" aria-label="Прокрутить приглашение">
            <InvitationPreview previewMode={wide ? "desktop" : "mobile"}/>
          </div>
        </section>}
      </div>
    </main>
  );
}
