"use client";

import {
  ArrowDown,
  ArrowUp,
  Eye,
  LoaderCircle,
  Monitor,
  Save,
  Smartphone,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import ui from "./visual-editor.module.css";

import {
  cardStyleCodes,
  fontCodes,
  type BuilderModule,
  type CardStyleCode,
  type ContentBlockCode,
  type FontCode,
} from "@/entities/wedding/model";

type SiteOption = {
  id: string;
  slug: string;
  label: string;
  owner: string;
};

type DesignThemeOption = {
  id: string;
  name: string;
};

type Appearance =
  | { kind: "template"; name: string; customizable: boolean }
  | { kind: "legacy"; designThemes: DesignThemeOption[] };

type VisualBlockCode = ContentBlockCode | "HERO" | "POST_WEDDING";

type VisualEditorDraft = {
  id: string;
  draftVersion: string;
  slug: string;
  owner: string;
  partnerOneName: string;
  partnerTwoName: string;
  weddingDate: string;
  ceremonyTime: string;
  venueName: string;
  venueAddress: string;
  invitationText: string;
  countdownTitle: string;
  transferDescription: string;
  transferTime: string;
  transferMeetingPoint: string;
  wishlistText: string;
  noFlowersEnabled: boolean;
  noFlowersText: string;
  postWeddingThankYouText: string;
  postWeddingPhotoUrl: string;
  coordinatorName: string;
  coordinatorRole: string;
  coordinatorPhone: string;
  fontCode: FontCode;
  cardStyle: CardStyleCode;
  designThemeId: string | null;
  blockOrder: ContentBlockCode[];
  moduleVisibility: Record<BuilderModule, boolean>;
};

const blockLabels: Record<VisualBlockCode, string> = {
  HERO: "Обложка",
  WELCOME: "Текст приглашения",
  GALLERY: "Love Story",
  POST_WEDDING: "После свадьбы",
  COUNTDOWN: "Таймер",
  TIMELINE: "Программа дня",
  DRESS_CODE: "Пожелания по стилю",
  MAP: "Место проведения",
  TRANSFER: "Забота о дороге",
  WISHLIST: "Подарки и пожелания",
  COORDINATOR: "Координатор",
  FAQ: "FAQ",
  RSVP: "Умный опрос гостей",
};

const cardStyleLabels: Record<CardStyleCode, string> = {
  PLAIN: "Чистые карточки",
  ROUNDED: "Мягкие скругления",
  SHARP: "Строгая геометрия",
  GLASS: "Матовое стекло",
  LIQUID: "Liquid glass",
  FLOATING: "Парящие блоки",
  AURORA: "Свечение",
  EDITORIAL: "Журнальная сетка",
  SILK: "Шелковистый фон",
  MONOGRAM: "Тонкая рамка",
};

const fontLabels: Record<FontCode, string> = {
  CORMORANT: "Cormorant",
  ORANIENBAUM: "Oranienbaum",
  MARCK: "Marck Script",
  CAVEAT: "Caveat",
  BAD_SCRIPT: "Bad Script",
  PLAYFAIR: "Playfair Display",
  MONTSERRAT: "Montserrat",
};

export function VisualEditorClient({
  sites,
  selectedSite,
  appearance,
  allBlocks,
}: {
  sites: SiteOption[];
  selectedSite: VisualEditorDraft;
  appearance: Appearance;
  allBlocks: ContentBlockCode[];
}) {
  const router = useRouter();
  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const [lastSavedDraft, setLastSavedDraft] = useState(() => JSON.stringify(selectedSite));
  const [draft, setDraft] = useState<VisualEditorDraft>(selectedSite);
  const [selectedBlock, setSelectedBlock] = useState<VisualBlockCode>("HERO");
  const [editorTab, setEditorTab] = useState<"content" | "style">("content");
  const [viewport, setViewport] = useState<"mobile" | "desktop">("mobile");
  const [previewVersion, setPreviewVersion] = useState(0);
  const [isSaving, setIsSaving] = useState(false);
  const [conflict, setConflict] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const isDirty = JSON.stringify(draft) !== lastSavedDraft;
  const previewUrl = useMemo(
    () => `/wedding/${encodeURIComponent(draft.slug)}?editorPreview=${previewVersion}`,
    [draft.slug, previewVersion],
  );

  const postDraftToPreview = useCallback(() => {
    iframeRef.current?.contentWindow?.postMessage(
      {
        type: "VOWLY_EDITOR_DRAFT",
        draft: {
          partnerOneName: draft.partnerOneName,
          partnerTwoName: draft.partnerTwoName,
          weddingDate: draft.weddingDate,
          ceremonyTime: draft.ceremonyTime,
          venueName: draft.venueName,
          venueAddress: draft.venueAddress,
          invitationText: draft.invitationText,
          countdownTitle: draft.countdownTitle,
          transferDescription: draft.transferDescription,
          transferTime: draft.transferTime,
          transferMeetingPoint: draft.transferMeetingPoint,
          wishlistText: draft.wishlistText,
          noFlowersEnabled: draft.noFlowersEnabled,
          noFlowersText: draft.noFlowersText,
          postWeddingThankYouText: draft.postWeddingThankYouText,
          postWeddingPhotoUrl: draft.postWeddingPhotoUrl,
          coordinatorName: draft.coordinatorName,
          coordinatorRole: draft.coordinatorRole,
          coordinatorPhone: draft.coordinatorPhone,
          ...(appearance.kind === "legacy" && { fontCode: draft.fontCode, cardStyle: draft.cardStyle }),
          blockOrder: draft.blockOrder,
          moduleVisibility: draft.moduleVisibility,
        },
      },
      window.location.origin,
    );
  }, [appearance.kind, draft]);

  useEffect(() => {
    postDraftToPreview();
  }, [postDraftToPreview]);

  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      if (event.origin !== window.location.origin || event.source !== iframeRef.current?.contentWindow) return;

      if (event.data?.type === "VOWLY_EDITOR_READY") {
        postDraftToPreview();
      }

      if (event.data?.type === "VOWLY_EDITOR_SELECT" &&
        typeof event.data.block === "string" && Object.hasOwn(blockLabels, event.data.block)) {
        setEditorTab("content");
        setSelectedBlock(event.data.block as VisualBlockCode);
      }
    };

    window.addEventListener("message", handleMessage);
    return () => window.removeEventListener("message", handleMessage);
  }, [postDraftToPreview]);

  useEffect(() => {
    const warnBeforeLeave = (event: BeforeUnloadEvent) => {
      if (!isDirty) return;
      event.preventDefault();
      event.returnValue = "";
    };

    const guardNavigation = (event: MouseEvent) => {
      if (!isDirty || event.defaultPrevented || event.ctrlKey || event.metaKey || event.shiftKey) return;
      const link = event.target instanceof Element ? event.target.closest("a") : null;
      if (!link || link.target === "_blank" || link.getAttribute("href")?.startsWith("#")) return;
      if (!window.confirm("В черновике есть несохранённые изменения. Уйти без сохранения?")) event.preventDefault();
    };
    document.addEventListener("click", guardNavigation, true);
    window.addEventListener("beforeunload", warnBeforeLeave);
    return () => {
      document.removeEventListener("click", guardNavigation, true);
      window.removeEventListener("beforeunload", warnBeforeLeave);
    };
  }, [isDirty]);

  const updateDraft = <Key extends keyof VisualEditorDraft>(
    key: Key,
    value: VisualEditorDraft[Key],
  ) => {
    setDraft((current) => ({ ...current, [key]: value }));
    setMessage("");
    setError("");
  };

  const moveBlock = (block: ContentBlockCode, direction: -1 | 1) => {
    setDraft((current) => {
      const nextOrder = [...current.blockOrder];
      const index = nextOrder.indexOf(block);
      const target = index + direction;

      if (index < 0 || target < 0 || target >= nextOrder.length) {
        return current;
      }

      [nextOrder[index], nextOrder[target]] = [nextOrder[target], nextOrder[index]];
      return { ...current, blockOrder: nextOrder };
    });
    setMessage("");
    setError("");
  };

  const toggleModule = (module: BuilderModule) => {
    setDraft((current) => ({
      ...current,
      moduleVisibility: {
        ...current.moduleVisibility,
        [module]: !current.moduleVisibility[module],
      },
    }));
    setMessage("");
    setError("");
  };

  const applyChanges = async () => {
    if (isSaving || conflict || !isDirty) return;
    if (!draft.partnerOneName.trim() || !draft.partnerTwoName.trim()) {
      setEditorTab("content");
      setSelectedBlock("HERO");
      setError("Укажи имя жениха и имя невесты.");
      return;
    }
    const validTime = /^(?:[01]\d|2[0-3]):[0-5]\d$/;
    if (!validTime.test(draft.ceremonyTime) || (draft.transferTime && !validTime.test(draft.transferTime))) {
      setEditorTab("content");
      setSelectedBlock(validTime.test(draft.ceremonyTime) ? "TRANSFER" : "TIMELINE");
      setError("Проверь время в выбранном разделе (формат ЧЧ:ММ).");
      return;
    }
    if (!draft.countdownTitle.trim()) {
      setEditorTab("content");
      setSelectedBlock("COUNTDOWN");
      setError("Укажи заголовок таймера.");
      return;
    }
    setIsSaving(true);
    setMessage("");
    setError("");

    try {
      const response = await fetch(`/api/admin/visual-editor/${encodeURIComponent(draft.id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json; charset=utf-8" },
        body: JSON.stringify({
          draftVersion: draft.draftVersion,
          partnerOneName: draft.partnerOneName,
          partnerTwoName: draft.partnerTwoName,
          ceremonyTime: draft.ceremonyTime,
          venueName: draft.venueName,
          venueAddress: draft.venueAddress,
          invitationText: draft.invitationText,
          countdownTitle: draft.countdownTitle,
          transferDescription: draft.transferDescription,
          transferTime: draft.transferTime,
          transferMeetingPoint: draft.transferMeetingPoint,
          wishlistText: draft.wishlistText,
          noFlowersEnabled: draft.noFlowersEnabled,
          noFlowersText: draft.noFlowersText,
          postWeddingThankYouText: draft.postWeddingThankYouText,
          postWeddingPhotoUrl: draft.postWeddingPhotoUrl,
          coordinatorName: draft.coordinatorName,
          coordinatorRole: draft.coordinatorRole,
          coordinatorPhone: draft.coordinatorPhone,
          fontCode: draft.fontCode,
          cardStyle: draft.cardStyle,
          designThemeId: draft.designThemeId,
          blockOrder: draft.blockOrder,
          moduleVisibility: draft.moduleVisibility,
        }),
      });
      const payload = (await response.json()) as { draftVersion?: string; error?: string };

      if (response.status === 412) {
        setConflict(true);
        return;
      }
      const version = payload.draftVersion;
      if (!response.ok || !version) {
        throw new Error(payload.error || "Не удалось применить изменения.");
      }

      // Only acknowledge the submitted draft. Typing during the request
      // must stay dirty and use the new revision on the next save.
      setLastSavedDraft(JSON.stringify({ ...draft, draftVersion: version }));
      setDraft(current => ({ ...current, draftVersion: version }));
      setMessage("Черновик сохранён. Версия для гостей не изменилась.");
      setPreviewVersion((version) => version + 1);
    } catch (saveError) {
      setError(
        saveError instanceof Error
          ? saveError.message
          : "Не удалось применить изменения.",
      );
    } finally {
      setIsSaving(false);
    }
  };

  const switchSite = (siteId: string) => {
    if (isDirty && !window.confirm("Есть несохраненные изменения. Перейти к другому сайту без сохранения?")) {
      return;
    }
    router.push(`/admin/visual-editor?siteId=${encodeURIComponent(siteId)}`);
  };

  function selectBlock(block: VisualBlockCode) {
    setSelectedBlock(block);
    // Scroll only inside the draft iframe; the editor page stays put. A hidden
    // block can be selected and enabled even when it is absent from the draft.
    try {
      const frame = iframeRef.current?.contentWindow;
      const section = frame?.document.querySelector(`[data-vowly-block="${block}"]`);
      if (frame && section && section.getClientRects().length) {
        frame.scrollTo({ top: frame.scrollY + section.getBoundingClientRect().top, behavior: "instant" });
      }
    } catch { /* The preview is no longer available. Editing remains possible. */ }
  }

  return (
    <section className={ui.editor} data-admin-visual-editor="">
      <aside className={ui.controls} id="edit-invitation-fields" aria-label="Редактирование приглашения">
        <label className={ui.field}>
          <span>Проект</span>
          <select value={draft.id} disabled={isSaving} onChange={(event) => switchSite(event.target.value)}>
            {sites.map((site) => (
              <option key={site.id} value={site.id}>
                {site.label} · {site.owner}
              </option>
            ))}
          </select>
        </label>

        <a className={ui.jump} href="#edit-invitation-preview"><Eye size={16} aria-hidden="true"/>К предпросмотру</a>

        <div className={ui.tabs} role="group" aria-label="Режим редактора">
          <button type="button" className={ui.button} aria-pressed={editorTab === "content"} onClick={() => setEditorTab("content")}>Содержание</button>
          <button type="button" className={ui.button} aria-pressed={editorTab === "style"} onClick={() => setEditorTab("style")}>Оформление</button>
        </div>

        {editorTab === "content" ? <>
          <label className={ui.field}>
            <span>Раздел приглашения</span>
            <select value={selectedBlock} onChange={event => selectBlock(event.target.value as VisualBlockCode)}>
              {(["HERO", ...draft.blockOrder, "POST_WEDDING"] as VisualBlockCode[]).map(block =>
                <option value={block} key={block}>{blockLabels[block]}</option>)}
            </select>
          </label>
          <SelectedBlockEditor
            draft={draft}
            selectedBlock={selectedBlock}
            updateDraft={updateDraft}
            moveBlock={moveBlock}
            toggleModule={toggleModule}
            allBlocks={allBlocks}
          />
        </> : <AdminEditorAppearance draft={draft} appearance={appearance} updateDraft={updateDraft} />}

        <div className={ui.actions}>
          <button className={`${ui.button} ${ui.primary}`} type="button"
            disabled={isSaving || !isDirty || conflict} onClick={() => void applyChanges()}>
            {isSaving ? <LoaderCircle className="spin" size={16} aria-hidden="true" /> : <Save size={16} aria-hidden="true" />}
            {isSaving ? "Сохраняем…" : "Сохранить черновик"}
          </button>
          {conflict && (
            <p className={ui.error} role="alert">
              Черновик уже изменён. Скопируй свои правки перед перезагрузкой.{" "}
              <a href={`/admin/visual-editor?siteId=${encodeURIComponent(draft.id)}`}>Открыть актуальную версию</a>
            </p>
          )}
          {error && <p className={ui.error} role="alert">{error}</p>}
          {!error && !conflict && <p className={message && !isDirty ? ui.success : ui.note} role="status">
            {message && !isDirty ? message : isDirty ? "Есть несохранённые правки." : "Нет несохранённых правок."}
          </p>}
        </div>
      </aside>

      <section className={ui.stage} id="edit-invitation-preview" aria-labelledby="admin-preview-title">
        <div className={ui.stageHeader}>
          <div>
            <h2 id="admin-preview-title">Предпросмотр черновика</h2>
            <p className={ui.note}>
              {editorTab === "content" ? `Выбрано: ${blockLabels[selectedBlock]}` : "Оформление приглашения"}
            </p>
          </div>
          <a className={ui.jump} href="#edit-invitation-fields">К правкам</a>
          <div className={ui.choices} role="group" aria-label="Размер предпросмотра">
            <button type="button" className={ui.button} aria-pressed={viewport === "mobile"} onClick={() => setViewport("mobile")}>
              <Smartphone size={15} aria-hidden="true" /> Телефон
            </button>
            <button type="button" className={ui.button} aria-pressed={viewport === "desktop"} onClick={() => setViewport("desktop")}>
              <Monitor size={15} aria-hidden="true" /> Компьютер
            </button>
          </div>
        </div>
        <div className={ui.canvas} data-viewport={viewport}>
          <iframe
            ref={iframeRef}
            src={previewUrl}
            title="Предпросмотр черновика приглашения"
            onLoad={postDraftToPreview}
          />
        </div>
      </section>
    </section>
  );
}

function SelectedBlockEditor({
  draft,
  selectedBlock,
  updateDraft,
  moveBlock,
  toggleModule,
  allBlocks,
}: {
  draft: VisualEditorDraft;
  selectedBlock: VisualBlockCode;
  updateDraft: <Key extends keyof VisualEditorDraft>(
    key: Key,
    value: VisualEditorDraft[Key],
  ) => void;
  moveBlock: (block: ContentBlockCode, direction: -1 | 1) => void;
  toggleModule: (module: BuilderModule) => void;
  allBlocks: ContentBlockCode[];
}) {
  return (
    <section className={ui.panel} aria-label={blockLabels[selectedBlock]}>

      {selectedBlock === "HERO" ? (
        <>
          <div className={ui.nameFields}>
            <TextField label="Имя жениха" maxLength={60} value={draft.partnerOneName} onChange={(value) => updateDraft("partnerOneName", value)} />
            <TextField label="Имя невесты" maxLength={60} value={draft.partnerTwoName} onChange={(value) => updateDraft("partnerTwoName", value)} />
          </div>
        </>
      ) : null}

      {selectedBlock === "WELCOME" ? (
        <label className={ui.field}>
          <span>Текст приглашения</span>
          <textarea
            value={draft.invitationText}
            rows={7}
            maxLength={1000}
            onChange={(event) => updateDraft("invitationText", event.target.value)}
          />
        </label>
      ) : null}

      {selectedBlock === "COUNTDOWN" ? (
        <>
          <TextField label="Заголовок таймера" maxLength={160} value={draft.countdownTitle} onChange={(value) => updateDraft("countdownTitle", value)} />
          <ModuleToggle module="COUNTDOWN" draft={draft} toggleModule={toggleModule} />
        </>
      ) : null}

      {selectedBlock === "MAP" ? (
        <>
          <TextField label="Название площадки" maxLength={160} value={draft.venueName} onChange={(value) => updateDraft("venueName", value)} />
          <TextField label="Адрес" maxLength={300} value={draft.venueAddress} onChange={(value) => updateDraft("venueAddress", value)} />
          <ModuleToggle module="MAP" draft={draft} toggleModule={toggleModule} />
        </>
      ) : null}

      {selectedBlock === "TRANSFER" ? (
        <>
          <TextField label="Описание" maxLength={700} value={draft.transferDescription} onChange={(value) => updateDraft("transferDescription", value)} />
          <TextField label="Время сбора" type="time" value={draft.transferTime} onChange={(value) => updateDraft("transferTime", value)} />
          <TextField label="Место сбора" maxLength={300} value={draft.transferMeetingPoint} onChange={(value) => updateDraft("transferMeetingPoint", value)} />
          <ModuleToggle module="TRANSFER" draft={draft} toggleModule={toggleModule} />
        </>
      ) : null}

      {selectedBlock === "WISHLIST" ? (
        <>
          <label className={ui.field}>
            <span>Текст блока подарков</span>
            <textarea
              value={draft.wishlistText}
              rows={4}
              maxLength={500}
              onChange={(event) => updateDraft("wishlistText", event.target.value)}
            />
          </label>
          <label className={ui.check}>
            <input
              checked={draft.noFlowersEnabled}
              type="checkbox"
              onChange={(event) => updateDraft("noFlowersEnabled", event.target.checked)}
            />
            <span>Показывать пожелание о цветах</span>
          </label>
          <label className={ui.field}>
            <span>Пожелание о цветах</span>
            <textarea
              value={draft.noFlowersText}
              rows={4}
              maxLength={700}
              onChange={(event) => updateDraft("noFlowersText", event.target.value)}
            />
          </label>
        </>
      ) : null}

      {selectedBlock === "COORDINATOR" ? (
        <>
          <TextField label="Имя координатора" maxLength={160} value={draft.coordinatorName} onChange={(value) => updateDraft("coordinatorName", value)} />
          <TextField label="Роль" maxLength={160} value={draft.coordinatorRole} onChange={(value) => updateDraft("coordinatorRole", value)} />
          <TextField label="Телефон" type="tel" maxLength={80} value={draft.coordinatorPhone} onChange={(value) => updateDraft("coordinatorPhone", value)} />
        </>
      ) : null}

      {selectedBlock === "POST_WEDDING" ? (
        <>
          <label className={ui.field}>
            <span>Текст благодарности</span>
            <textarea
              value={draft.postWeddingThankYouText}
              rows={5}
              maxLength={1200}
              onChange={(event) => updateDraft("postWeddingThankYouText", event.target.value)}
            />
          </label>
          <TextField label="Ссылка на готовые фото" maxLength={1000} value={draft.postWeddingPhotoUrl} onChange={(value) => updateDraft("postWeddingPhotoUrl", value)} />
        </>
      ) : null}

      {selectedBlock === "TIMELINE" ? <>
        <TextField label="Время начала церемонии" type="time" value={draft.ceremonyTime} onChange={(value) => updateDraft("ceremonyTime", value)} />
        <p className={ui.note}>Для таймера используется это же время. Остальные события настраиваются в конструкторе пары.</p>
        <ModuleToggle module="TIMELINE" draft={draft} toggleModule={toggleModule} />
      </> : null}
      {selectedBlock === "DRESS_CODE" ? <ModuleToggle module="DRESS_CODE" draft={draft} toggleModule={toggleModule} /> : null}
      {selectedBlock === "RSVP" ? <ModuleToggle module="RSVP" draft={draft} toggleModule={toggleModule} /> : null}

      {selectedBlock === "FAQ" || selectedBlock === "GALLERY" ? (
        <p className={ui.note}>
          Содержимое этого раздела редактируется в конструкторе пары.
        </p>
      ) : null}

      <BlockOrderEditor draft={draft} selectedBlock={selectedBlock} moveBlock={moveBlock} allBlocks={allBlocks} />
    </section>
  );
}

export function AdminEditorAppearance({
  draft,
  appearance,
  updateDraft,
}: {
  draft: VisualEditorDraft;
  appearance: Appearance;
  updateDraft: <Key extends keyof VisualEditorDraft>(
    key: Key,
    value: VisualEditorDraft[Key],
  ) => void;
}) {
  if (appearance.kind === "template") return (
    <section className={ui.panel} aria-label="Оформление приглашения">
      <span className={ui.legend}>Текущий шаблон</span>
      <h2>{appearance.name}</h2>
      <p className={ui.note}>{appearance.customizable
        ? "Палитра, надпись и декоративные настройки доступны в конструкторе пары."
        : "У этого шаблона своё оформление. В админке можно править содержание, не меняя дизайн."}</p>
    </section>
  );

  return (
    <section className={ui.panel} aria-label="Оформление приглашения">
      <label className={ui.field}>
        <span>Тема</span>
        <select
          value={draft.designThemeId ?? ""}
          onChange={(event) => updateDraft("designThemeId", event.target.value || null)}
        >
          <option value="">Стиль шаблона</option>
          {appearance.designThemes.map((theme) => (
            <option key={theme.id} value={theme.id}>{theme.name}</option>
          ))}
        </select>
      </label>
      <p className={ui.note}>Выбранная тема появится в предпросмотре после сохранения черновика.</p>
      <label className={ui.field}>
        <span>Шрифт</span>
        <select
          value={draft.fontCode}
          onChange={(event) => updateDraft("fontCode", event.target.value as FontCode)}
        >
          {fontCodes.map((font) => (
            <option key={font} value={font}>{fontLabels[font]}</option>
          ))}
        </select>
      </label>
      <label className={ui.field}>
        <span>Карточки</span>
        <select
          value={draft.cardStyle}
          onChange={(event) => updateDraft("cardStyle", event.target.value as CardStyleCode)}
        >
          {cardStyleCodes.map((style) => (
            <option key={style} value={style}>{cardStyleLabels[style]}</option>
          ))}
        </select>
      </label>
    </section>
  );
}

function ModuleToggle({
  module,
  draft,
  toggleModule,
}: {
  module: BuilderModule;
  draft: VisualEditorDraft;
  toggleModule: (module: BuilderModule) => void;
}) {
  return (
    <label className={ui.check}>
      <input type="checkbox" checked={draft.moduleVisibility[module]} onChange={() => toggleModule(module)} />
      <span>Показывать раздел в приглашении</span>
    </label>
  );
}

function BlockOrderEditor({
  draft,
  selectedBlock,
  moveBlock,
  allBlocks,
}: {
  draft: VisualEditorDraft;
  selectedBlock: VisualBlockCode;
  moveBlock: (block: ContentBlockCode, direction: -1 | 1) => void;
  allBlocks: ContentBlockCode[];
}) {
  const block = selectedBlock as ContentBlockCode;
  const index = draft.blockOrder.indexOf(block);
  if (index < 0 || !allBlocks.includes(block)) return null;

  return (
    <div className={ui.order}>
      <span className={ui.legend}>Положение: {index + 1} из {draft.blockOrder.length}</span>
      <div className={ui.choices} role="group" aria-label="Порядок блока">
        <button className={ui.button} type="button" disabled={index === 0} onClick={() => moveBlock(block, -1)}>
          <ArrowUp size={14} aria-hidden="true" /> Выше
        </button>
        <button className={ui.button} type="button" disabled={index === draft.blockOrder.length - 1} onClick={() => moveBlock(block, 1)}>
          <ArrowDown size={14} aria-hidden="true" /> Ниже
        </button>
      </div>
    </div>
  );
}

function TextField({
  label,
  value,
  type = "text",
  maxLength,
  onChange,
}: {
  label: string;
  value: string;
  type?: string;
  maxLength?: number;
  onChange: (value: string) => void;
}) {
  return (
    <label className={ui.field}>
      <span>{label}</span>
      <input type={type} maxLength={maxLength} value={value} onChange={(event) => onChange(event.target.value)} />
    </label>
  );
}
