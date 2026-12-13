"use client";

import {
  ArrowLeft, ArrowUpRight, Check, ChevronLeft, CloudAlert, Eye, LoaderCircle,
  Maximize2, Monitor, Palette, Rows3, Send, Smartphone, UsersRound,
} from "lucide-react";
import dynamic from "next/dynamic";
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
import s from "./studio.module.css";
import panels from "./panels.module.css";
import polish from "./polish.module.css";

const loading = () => <p role="status" className={s.caption}>Открываем настройки…</p>;
const Extras = dynamic(() => import("@/features/constructor/ui/constructor-sidebar").then((m) => m.ConstructorSidebar), { loading });
const Guests = dynamic(() => import("@/features/constructor/ui/guests-panel").then((m) => m.GuestsPanel), { loading });
const Publish = dynamic(() => import("@/features/constructor/ui/packages-panel").then((m) => m.PackagesPanel), { loading });

const nav = [
  ["content", "Содержание", Rows3], ["design", "Дизайн", Palette], ["publish", "Публикация", Send],
] as const;
const designPages = ["design", "media", "styles", "music"];
type FocusSection = StudioBlock | "HERO" | "POST_WEDDING";
type Props = { initialData: WeddingBuilderData; initialTab: StudioTab; copy?: StudioCopy; visualPreview?: boolean };

export function WeddingStudio({ initialData, initialTab, copy, visualPreview = false }: Props) {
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
  const [detail, setDetail] = useState<ContentBlockCode | "HERO">();
  const [expanded, setExpanded] = useState(false);
  const [wide, setWide] = useState(false);
  const [mediaReturn, setMediaReturn] = useState<"publish" | "design" | "content">("design");
  const [sync, setSync] = useState<EditorSaveStatus>({ phase: "idle", message: "Открываем…" });
  const canvas = useRef<HTMLDivElement>(null);
  const form = useRef<HTMLDivElement>(null);
  const panelScroll = useRef({ content: 0, design: 0 });
  const previousTask = useRef<StudioTab>("content");
  const ready = useWeddingStore((state) => state.initializedSiteId === initialData.siteId);
  const published = useWeddingStore((state) => state.status === "PUBLISHED");
  const guestCount = useWeddingStore((state) => state.guests.length);
  const slug = initialData.slug;
  const problem = sync.phase === "error" || sync.phase === "conflict";
  const group = designPages.includes(tab) ? "design" : tab === "publish" ? "publish" : "content";
  const secondary = tab !== group;
  const guests = tab === "guests";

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

  const aim = useCallback((block: FocusSection, instant = false) => {
    requestAnimationFrame(() => {
      const area = canvas.current;
      if (!area?.clientHeight) return;
      const section = area.querySelector<HTMLElement>('[data-vowly-block="' + block + '"]');
      if (!section && block !== "HERO") return;
      const top = section && block !== "HERO"
        ? section.getBoundingClientRect().top - area.getBoundingClientRect().top + area.scrollTop - 48 : 0;
      area.scrollTo({ top, behavior: instant || window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
    });
  }, []);

  const go = useCallback((next: StudioTab, section?: ContentBlockCode | "HERO") => {
    setDetail(section);
    flushPendingEdits();
    if (tab === "content" || tab === "design") panelScroll.current[tab] = form.current?.scrollTop ?? 0;
    if (next === "guests" && tab !== "guests") previousTask.current = tab;
    if (next === "media" && (tab === "content" || tab === "design" || tab === "publish")) setMediaReturn(tab);
    const back = secondary && (next === group || (tab === "media" && mediaReturn === next));
    const restore = back && (next === "content" || next === "design") ? panelScroll.current[next] : 0;
    if (tab === "after" && next !== "after") useWeddingStore.getState().setPostWeddingMode(false);
    setExpanded(false);
    setTab(next);
    if (!visualPreview) window.history.replaceState(null, "", studioDestination(initialData.siteId, next));
    requestAnimationFrame(() => { form.current?.scrollTo({ top: restore, behavior: "instant" }); });
    if (next === "design" || next === "publish" || next === "media" || next === "after") aim("HERO", true);
  }, [aim, group, initialData.siteId, mediaReturn, secondary, tab, visualPreview]);

  useEffect(() => {
    const publish = () => go("publish");
    const media = () => go("media");
    const escape = (event: KeyboardEvent) => {
      if (event.key === "Escape" && expanded) setExpanded(false);
    };
    window.addEventListener("vowly-open-publish", publish);
    window.addEventListener("vowly-open-media", media);
    window.addEventListener("keydown", escape);
    return () => {
      window.removeEventListener("vowly-open-publish", publish);
      window.removeEventListener("vowly-open-media", media);
      window.removeEventListener("keydown", escape);
    };
  }, [go, expanded]);

  function togglePreview() {
    setExpanded(!expanded);
    if (!expanded) {
      flushPendingEdits();
      aim("HERO", true);
    }
  }

  if (!ready) {
    return <main className={s.splash} role="status"><span>Vowly</span>Открываем приглашение…</main>;
  }
  return (
    <main className={`${s.studio} ${polish.shell}`} data-vowly-studio="ready" data-full={expanded} data-guests={guests}>
      <header className={s.bar}>
        <a className={s.brand} href="/dashboard" aria-label="Вернуться в мои проекты"
          onClick={(event) => {
            if (!editorHasUnsavedChanges() || event.metaKey || event.ctrlKey) return;
            event.preventDefault();
            void persistSiteExtras().then(() => window.location.assign("/dashboard")).catch(() => undefined);
          }}>
          <ChevronLeft size={17} /> Vowly
        </a>
        <span className={s.status} data-save-state={sync.phase} role="status">
          {problem ? <CloudAlert size={16}/> : sync.phase === "saving" ? <LoaderCircle size={15}/> :
            sync.phase === "saved" ? <Check size={16}/> : <i />}
          {problem ? "Не сохранено" : sync.phase === "idle" ? (published ? "Опубликовано" : "Черновик") : sync.message}
        </span>
        {!expanded && <button type="button" className={s.guestsButton} data-studio-tab="guests"
          onClick={() => go(guests ? previousTask.current : "guests")} aria-label={guests ? "Вернуться к приглашению" : "Список гостей и ответы"}>
          {guests ? <ArrowLeft size={16}/> : <UsersRound size={17}/>}
          <span>{guests ? "К правкам" : "Гости" + (guestCount ? " · " + guestCount : "")}</span>
        </button>}
        {!guests && <button className={s.previewAction} type="button" data-preview-toggle
          aria-expanded={expanded} aria-controls="studio-preview" onClick={togglePreview}>
          {expanded ? <ArrowLeft size={17}/> : <Eye size={17}/>}
          <span data-product-field="constructor.previewButtonText">{expanded ? "К правкам" : labels?.previewButtonText || "Просмотр"}</span>
        </button>}
      </header>

      {problem && <div role="alert" className={s.alert}>
        <span>{sync.message}</span>
        {sync.phase === "conflict"
          ? <button type="button" onClick={() => window.location.reload()}>Перезагрузить</button>
          : <button type="button" onClick={flushPendingEdits}>Повторить</button>}
      </div>}

      <div className={s.work}>
        <section className={s.editor} aria-label="Настройки приглашения">
          {!guests && (
            <nav className={s.tabs} aria-label="Редактор приглашения">
              {nav.map(([key, title, Icon]) => (
                <button key={key} type="button" data-studio-tab={key} aria-current={key === group ? "page" : undefined}
                  onClick={() => go(key)}><Icon aria-hidden="true" size={16}/>{title}</button>
              ))}
            </nav>
          )}
          <div className={`${s.panel} ${polish.panel}`} data-studio-page={tab} ref={form} onBlur={(event) => {
            if (event.target.matches("input:not([type=file]), textarea, select")) flushPendingEdits();
          }}>
            <div className={guests ? panels.guests : s.inner} data-studio-inner={tab}>
              {secondary && !guests && <button type="button" className={s.back} onClick={() => go(tab === "media" ? mediaReturn : group)}>
                <ArrowLeft size={17}/> {tab === "media" && mediaReturn === "publish" ? "К публикации" :
                  (tab === "media" ? mediaReturn : group) === "design" ? "К дизайну" : "К содержанию"}
              </button>}
              {tab === "content" ? <ContentEditor go={go} focus={aim} preview={togglePreview}/> :
                tab === "design" ? <DesignEditor go={go} focus={aim}/> :
                tab === "publish" ? (
                  <div className={panels.publication}>
                    {slug && !visualPreview && <a className={s.savedView} target="_blank" rel="noopener noreferrer"
                      href={"/wedding/" + encodeURIComponent(slug) + "?preview=1"}
                      onClick={(event) => { event.preventDefault(); void openSavedView(event.currentTarget.href); }}>
                      <Eye size={17}/> Проверить черновик как гость <ArrowUpRight size={16}/>
                    </a>}
                    <Publish label={labels?.publishButtonText} previewOnly={visualPreview}/>
                    <button className={s.link} type="button" onClick={() => go("guests")}>
                      <UsersRound size={18}/> Гости и ответы <ArrowUpRight size={16}/>
                    </button>
                  </div>
                ) : guests ? <Guests onPublish={() => go("publish")}/> : (
                  <div className={panels.tools} data-studio-tool={tab} data-detail={detail}>
                    <Extras key={tab} detailSection={detail} activeTab={tab === "details" ? "content" : tab}/>
                  </div>
                )}
            </div>
          </div>
        </section>

        {!guests && <section id="studio-preview" className={s.canvas} data-wide={wide} aria-label="Предпросмотр приглашения">
          <div className={s.viewbar}>
            <span>Предпросмотр</span>
            <div className={s.devices}>
              <button type="button" aria-label="Телефон" aria-pressed={!wide} onClick={() => setWide(false)}><Smartphone size={17}/></button>
              <button type="button" aria-label="Компьютер" aria-pressed={wide} onClick={() => setWide(true)}><Monitor size={18}/></button>
            </div>
            <button type="button" aria-label="На весь экран" onClick={togglePreview}><Maximize2 size={16}/></button>
          </div>
          <div ref={canvas} className={s.paper} tabIndex={0} role="region" aria-label="Прокрутить приглашение">
            <InvitationPreview previewMode={wide ? "desktop" : "mobile"}/>
          </div>
        </section>}
      </div>
    </main>
  );
}
