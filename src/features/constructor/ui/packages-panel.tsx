"use client";

import {
  ArrowUpRight, Check, ChevronDown, ChevronRight, Copy, Eye, ImagePlus, Link2, LoaderCircle, LockKeyhole, QrCode, Send, Share2,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { hasCoverPhoto } from "@/features/constructor/lib/cover-photo";
import { isPhotoTheme } from "@/features/onboarding/lib/editorial-themes";
import { openSavedView, persistSiteExtras, type EditorSaveStatus } from "@/features/constructor/lib/persist-site-extras";
import { useWeddingStore } from "@/features/constructor/model/wedding-store";
import { QrCodeCard } from "@/features/constructor/ui/qr-code-card";
import s from "@/features/studio/studio.module.css";
import p from "./publication.module.css";
import { usePublicationState } from "./use-publication-state";

type PublishResponse = {
  code?: string;
  error?: string;
  publicUrl?: string;
  publishedAt?: string | null;
};

type Props = { label?: string; previewOnly?: boolean; savePhase?: EditorSaveStatus["phase"]; onPreview?: () => void };
const publishedDate = new Intl.DateTimeFormat("ru-RU", { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" });

export function PackagesPanel({ label, previewOnly = false, savePhase, onPreview }: Props = {}) {
  const {
    siteId,
    slug,
    status,
    draftVersion,
    telegramProfile,
    setTelegramProfile,
    isPrivate,
    pinCode,
  } = useWeddingStore();

  const [isConnecting, setIsConnecting] = useState(false);
  const [telegramError, setTelegramError] = useState("");
  const [telegramLink, setTelegramLink] = useState("");
  const [publishError, setPublishError] = useState("");
  const [photoRequired, setPhotoRequired] = useState(false);
  const [publishSuccess, setPublishSuccess] = useState("");
  const [isPublishing, setIsPublishing] = useState(false);
  const [botUsername, setBotUsername] = useState("");
  const [qrOpen, setQrOpen] = useState(false);
  const [linkFeedback, setLinkFeedback] = useState("");
  const [manualCopy, setManualCopy] = useState(false);
  const manualLink = useRef<HTMLInputElement>(null);
  const publishing = useRef(false);

  const ownCoverMissing = useWeddingStore(state => isPhotoTheme(state.currentTheme) && !hasCoverPhoto(state));
  const waitingForSave = savePhase === "saving" || savePhase === "dirty";
  const { result, failed: statusFailed, refresh, confirm } = usePublicationState(siteId, draftVersion, !previewOnly);
  const currentStatus = result?.status ?? status;
  const published = currentStatus === "PUBLISHED";
  const archived = currentStatus === "ARCHIVED";
  const statusFresh = !waitingForSave && result && (!draftVersion || result.draftVersion >= draftVersion);
  const dirty = Boolean(statusFresh && result?.status === "PUBLISHED" && result.hasUnpublishedChanges);
  const stage = !published ? archived ? "archived" : "draft"
    : dirty ? "dirty" : statusFailed ? "offline" : statusFresh ? "clean" : "checking";
  const [pinLength] = useState(() => pinCode.length === 6 ? 6 : 4);
  const [confirmedAccess, setConfirmedAccess] = useState(() => ({ enabled: isPrivate, pin: pinCode }));
  const [accessChoice, setAccessChoice] = useState<boolean | null>(null);
  const [pinDraft, setPinDraft] = useState(pinCode);
  const [accessSaving, setAccessSaving] = useState(false);
  const [accessError, setAccessError] = useState("");
  const [accessNotice, setAccessNotice] = useState("");
  const accessLock = useRef(false);
  const requestedPrivate = accessChoice ?? confirmedAccess.enabled;
  const pinValid = /^\d{4}$/.test(pinDraft) || (pinLength === 6 && /^\d{6}$/.test(pinDraft));
  const accessDirty = requestedPrivate !== confirmedAccess.enabled || (requestedPrivate && pinDraft !== confirmedAccess.pin);
  const accessBlocksPublish = accessSaving || accessDirty || Boolean(accessError) || (requestedPrivate && !pinValid);

  useEffect(() => {
    if (previewOnly) return;
    let isMounted = true;
    void fetch("/api/runtime-config", { cache: "no-store" })
      .then((response) => response.json())
      .then((config: { telegramBotUsername?: string | null }) => {
        if (isMounted) setBotUsername(config.telegramBotUsername ?? "");
      })
      .catch(() => undefined);
    return () => {
      isMounted = false;
    };
  }, [previewOnly]);

  async function saveAccess(enabled: boolean) {
    if (!siteId || siteId === "quiz-draft" || accessLock.current || (enabled && !pinValid)) return;
    accessLock.current = true;
    setAccessSaving(true);
    setAccessError("");
    setAccessNotice("");
    const next = { enabled, pin: enabled ? pinDraft : confirmedAccess.pin };
    // An incomplete PIN stays in this form. Only the complete combination
    // enters the shared autosave queue, using its normal version checks.
    useWeddingStore.setState({ isPrivate: enabled, pinCode: next.pin });
    try {
      await persistSiteExtras();
      if (useWeddingStore.getState().siteId !== siteId) return;
      setConfirmedAccess(next);
      setAccessChoice(null);
      setPinDraft(next.pin);
      setAccessNotice(enabled ? "PIN сохранён." : "Вход по ссылке снова открыт без PIN.");
    } catch {
      setAccessError("Не удалось подтвердить, что настройки доступа изменились. Повторите сохранение перед отправкой ссылки.");
    } finally {
      accessLock.current = false;
      setAccessSaving(false);
    }
  }

  function cancelAccessEdits() {
    setAccessChoice(null);
    setPinDraft(confirmedAccess.pin);
    setAccessNotice("");
  }

  function togglePrivacy() {
    if (accessSaving) return;
    setAccessNotice("");
    if (requestedPrivate && !confirmedAccess.enabled && !accessError) {
      cancelAccessEdits();
    } else if (requestedPrivate) {
      setAccessChoice(false);
      void saveAccess(false);
    } else {
      setAccessChoice(true);
    }
  }

  const publicPath = result?.publicPath;
  const publishedUrl = published && publicPath && typeof window !== "undefined"
    ? new URL(publicPath, window.location.origin).href : "";
  const draftPath = !previewOnly && slug ? "/wedding/" + encodeURIComponent(slug) + "?preview=1" : "";

  const connectTelegram = async () => {
    setIsConnecting(true);
    setTelegramError("");

    if (!siteId || siteId === "quiz-draft") {
      setTelegramError("Сначала сохраните проект, затем подключите Telegram.");
      setIsConnecting(false);
      return;
    }

    if (!botUsername) {
      setTelegramError("Укажите username Telegram-бота в админке: Ключи и интеграции.");
      setIsConnecting(false);
      return;
    }

    const chat = window.open("about:blank", "_blank");
    if (chat) chat.opener = null;
    try {
      const response = await fetch("/api/wedding-sites/" + encodeURIComponent(siteId) + "/telegram", {
        method: "POST", headers: { "Content-Type": "application/json" }, body: "{}",
      });
      const result = await response.json() as { botUrl?: string; error?: string };
      if (!response.ok || !result.botUrl?.startsWith("https://t.me/")) {
        throw new Error(result.error ?? "Не удалось подключить уведомления.");
      }
      setTelegramLink(result.botUrl);
      if (chat) chat.location.replace(result.botUrl);
    } catch (error) {
      chat?.close();
      setTelegramError(error instanceof Error ? error.message : "Не удалось открыть Telegram.");
    } finally {
      setIsConnecting(false);
    }
  };

  useEffect(() => {
    if (!telegramLink || telegramProfile || !siteId) return;
    const controller = new AbortController();
    const check = () => {
      void fetch("/api/wedding-sites/" + encodeURIComponent(siteId) + "/telegram", {
        cache: "no-store", signal: controller.signal,
      }).then((response) => response.ok ? response.json() : null)
        .then((result: { connected?: boolean } | null) => {
          if (result?.connected && !controller.signal.aborted && useWeddingStore.getState().siteId === siteId) {
            setTelegramProfile({ name: "Уведомления Telegram", telegramId: "", chatId: "" });
            setTelegramLink("");
          }
        }).catch(() => undefined);
    };
    window.addEventListener("focus", check);
    const expiry = setTimeout(() => setTelegramLink(""), 10 * 60 * 1000);
    return () => {
      controller.abort();
      window.removeEventListener("focus", check);
      clearTimeout(expiry);
    };
  }, [siteId, telegramLink, telegramProfile, setTelegramProfile]);

  const copyPublishedUrl = async () => {
    if (!publishedUrl) return;
    try {
      await navigator.clipboard.writeText(publishedUrl);
      setManualCopy(false);
      setLinkFeedback("Ссылка скопирована.");
    } catch {
      setManualCopy(true);
      setLinkFeedback("Выделите и скопируйте ссылку.");
      requestAnimationFrame(() => { manualLink.current?.focus(); manualLink.current?.select(); });
    }
  };

  const sharePublishedUrl = async () => {
    if (!publishedUrl || !navigator.share) return;
    try {
      await navigator.share({ title: "Приглашение на свадьбу", url: publishedUrl });
    } catch (reason) {
      if (!(reason instanceof DOMException && reason.name === "AbortError")) await copyPublishedUrl();
    }
  };

  const publishSite = async () => {
    if (!siteId || siteId === "quiz-draft") {
      setPublishError("Сначала создайте приглашение.");
      return;
    }

    if (publishing.current) return;
    publishing.current = true;
    setIsPublishing(true);
    setPhotoRequired(false);
    setPublishError("");
    setPublishSuccess("");

    try {
      const draftVersion = await persistSiteExtras();

      const response = await fetch(`/api/wedding-sites/${siteId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "PUBLISHED", draftVersion }),
      });
      const payload = (await response.json()) as PublishResponse;

      if (!response.ok) {
        if (response.status === 409) refresh();
        setPhotoRequired(payload.code === "PHOTO_REQUIRED");
        throw new Error(payload.error || "Не удалось опубликовать сайт.");
      }

      if (!payload.publicUrl) throw new Error("Сервер не подтвердил публикацию.");
      if (useWeddingStore.getState().siteId !== siteId) return;
      useWeddingStore.setState({ status: "PUBLISHED" });
      confirm({
        status: "PUBLISHED", hasUnpublishedChanges: false,
        publishedAt: payload.publishedAt ?? null, draftVersion: draftVersion ?? "",
        publicPath: slug ? "/wedding/" + encodeURIComponent(slug) : null,
      });
      setPublishSuccess(published
        ? "Приглашение обновлено."
        : "Приглашение опубликовано.");
    } catch (error) {
      setPublishError(error instanceof Error ? error.message : "Не удалось опубликовать приглашение.");
    } finally {
      publishing.current = false;
      setIsPublishing(false);
    }
  };

  const showTelegram = Boolean(botUsername || telegramProfile);
  const showPhoto = !previewOnly && (photoRequired ||
    (statusFresh && typeof result?.coverRequired === "boolean" ? result.coverRequired
      : !published && !archived && ownCoverMissing));
  const canPublish = stage === "draft" || stage === "archived" || stage === "dirty";
  const labelByStage = {
    draft: ["Черновик", "Гости ещё не видят приглашение. После публикации у него появится рабочая ссылка."],
    archived: ["Снято с публикации", "Ссылка закрыта. Черновик и ответы гостей на месте."],
    clean: ["Гости видят приглашение", "На сайте актуальная версия. Можете отправить ссылку."],
    dirty: ["Есть неопубликованные изменения", result?.publicPath
      ? "Гости пока видят прошлую версию. После обновления ссылка останется прежней."
      : "Гостевую версию не удалось открыть. Опубликуйте приглашение ещё раз."],
    checking: ["Проверяем гостевую версию", waitingForSave ? "Сначала сохраняем черновик." : "Сверяем черновик с тем, что видят гости."],
    offline: ["Не удалось сверить версии", "Черновик не публиковался автоматически. Проверьте соединение и повторите."],
  } as const;
  const lastPublished = result?.publishedAt ? new Date(result.publishedAt) : null;

  return (
    <>
      <header className={p.heading}>
        <p className={p.eyebrow}>Свадебное приглашение</p>
        <h1 className={s.heading}>Публикация</h1>
      </header>

      <section className={p.controls} aria-label="Публикация приглашения" data-publication-stage={stage}>
        <div className={p.state} data-state={stage} role="status">
          <div className={p.stateLabel}>
            <span className={p.dot} aria-hidden />
            <strong>{labelByStage[stage][0]}</strong>
          </div>
          <p>{labelByStage[stage][1]}</p>
          {published && lastPublished && Number.isFinite(lastPublished.getTime()) && (
            <small>Последняя публикация: {publishedDate.format(lastPublished)}</small>
          )}
        </div>

        {showPhoto && <button type="button" className={p.blocker} data-testid="publish-add-photo"
          onClick={() => window.dispatchEvent(new Event("vowly-open-media"))}>
          <ImagePlus size={19} aria-hidden />
          <span><strong>Добавить фото</strong><small>Для этого шаблона нужен ваш снимок на обложке.</small></span>
          <ChevronRight size={17} aria-hidden />
        </button>}

        {canPublish && <div className={p.actionRow}>
          <button type="button" className={s.next + " " + p.publish} data-testid="publication-submit"
            disabled={previewOnly || isPublishing || showPhoto || accessBlocksPublish}
            onClick={() => void publishSite()}>
            {isPublishing ? <LoaderCircle size={17} className="spin" aria-hidden /> : <Send size={17} aria-hidden />}
            <span data-product-field="constructor.publishButtonText">
              {isPublishing ? "Публикуем…" : published ? "Обновить приглашение" : archived ? "Опубликовать снова" : label || "Опубликовать приглашение"}
            </span>
          </button>
          {accessBlocksPublish && !accessSaving && <p className={p.error}>Сохраните настройки доступа ниже или отмените правки PIN.</p>}
        </div>}
        {stage === "offline" && <button type="button" className={p.subtle} onClick={refresh}>Проверить ещё раз</button>}
        {publishSuccess && <p role="status" className={p.success}><Check size={16} aria-hidden />{publishSuccess}</p>}
        {publishError && <p role="alert" className={p.error}>{publishError}</p>}
        {draftPath ? <a className={p.preview} href={draftPath} target="_blank" rel="noopener noreferrer"
          data-testid="publication-preview" onClick={event => {
            if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
            event.preventDefault();
            void openSavedView(event.currentTarget.href);
          }}>
          <Eye size={17} aria-hidden />
          {published ? "Проверить черновик" : "Посмотреть как гость"}
          <ArrowUpRight size={15} aria-hidden />
        </a> : <button className={p.preview} type="button" data-testid="publication-preview" onClick={onPreview}>
          <Eye size={17} aria-hidden /> Посмотреть как гость
        </button>}
      </section>

      {publishedUrl && (
        <section className={p.share} aria-label="Отправка приглашения">
          <div className={p.shareHeader}>
            <Link2 size={17} aria-hidden />
            <h2>Общая ссылка для гостей</h2>
          </div>
          <div className={"publish-result " + p.result}>
            <a href={publishedUrl} target="_blank" rel="noopener noreferrer" aria-label="Открыть опубликованное приглашение">
              <span>{publishedUrl}</span><ArrowUpRight size={17} aria-hidden />
            </a>
            <div className={p.shareActions}>
              <button type="button" className={p.sharePrimary} disabled={accessBlocksPublish} onClick={() => void copyPublishedUrl()}>
                <Copy size={16} aria-hidden /> Скопировать ссылку
              </button>
              {typeof navigator !== "undefined" && typeof navigator.share === "function" && (
                <button type="button" className={p.subtle} data-testid="publication-share" disabled={accessBlocksPublish} onClick={() => void sharePublishedUrl()}>
                  <Share2 size={16} aria-hidden /> Поделиться
                </button>
              )}
            </div>
            {manualCopy && <label className={s.field}><span>Скопируйте адрес вручную</span>
              <input ref={manualLink} value={publishedUrl} readOnly onFocus={event => event.currentTarget.select()} />
            </label>}
            {accessBlocksPublish && <p className={p.linkNote}>Подтвердите настройки доступа перед отправкой ссылки.</p>}
            {linkFeedback && <p role="status" className={p.linkNote}>{linkFeedback}</p>}
            {confirmedAccess.enabled && !accessError && <p className={p.linkNote}>PIN передайте гостям отдельно от ссылки.</p>}
          </div>
          <details className={p.qrDetails} data-testid="publication-qr" onToggle={event => setQrOpen(event.currentTarget.open)}>
            <summary><QrCode size={17} aria-hidden /> QR-код для печати <ChevronDown size={16} aria-hidden /></summary>
            {qrOpen && <QrCodeCard siteUrl={publishedUrl} />}
          </details>
        </section>
      )}

      <details className={p.options}>
        <summary><LockKeyhole size={17} aria-hidden /> Доступ по ссылке <ChevronDown size={17} aria-hidden /></summary>
        <div className={p.setting}>
          <div>
            <strong>Закрытая свадьба</strong>
            <p id="access-hint">
              {accessSaving ? "Сохраняем настройки доступа…"
                : accessError ? "Состояние доступа не подтверждено."
                : confirmedAccess.enabled ? "Для входа нужен сохранённый PIN."
                : "Сейчас для входа по ссылке PIN не нужен."}
            </p>
          </div>
          <button type="button" role="switch" className={s.toggle}
            aria-label="Закрытая свадьба" aria-checked={requestedPrivate} aria-describedby="access-hint"
            disabled={accessSaving || previewOnly} onClick={togglePrivacy}>
            <span />
          </button>
        </div>
        {requestedPrivate && (
          <form className={p.pinForm} onSubmit={event => {
            event.preventDefault();
            if (accessDirty || accessError) void saveAccess(true);
          }}>
            <label className={s.field + " " + p.pin}>
              <span>PIN-код для гостей</span>
              <input inputMode="numeric" maxLength={pinLength} value={pinDraft}
                autoComplete="off" placeholder={"•".repeat(pinLength)} disabled={accessSaving}
                aria-invalid={Boolean(pinDraft) && !pinValid}
                onChange={event => { setPinDraft(event.target.value.replace(/\D/g, "").slice(0, pinLength)); setAccessNotice(""); }}
              />
              {!pinValid && <small>{pinLength === 6 ? "Введите 4 или 6 цифр." : "Введите 4 цифры."}</small>}
            </label>
            {(accessDirty || accessError) && <>
              {!confirmedAccess.enabled && !accessError && <p className={p.linkNote}>PIN начнёт действовать после сохранения.</p>}
              <div className={p.shareActions}>
                <button type="submit" className={p.sharePrimary} disabled={!pinValid || accessSaving}>Сохранить PIN</button>
                {!accessError && <button type="button" className={p.subtle} disabled={accessSaving} onClick={cancelAccessEdits}>Отмена</button>}
              </div>
            </>}
          </form>
        )}
        {accessError && <>
          <p className={p.error} role="alert">{accessError}</p>
          {!requestedPrivate && <button type="button" className={p.subtle} disabled={accessSaving}
            onClick={() => void saveAccess(false)}>Повторить сохранение</button>}
        </>}
        {accessNotice && <p role="status" className={p.success}><Check size={16} aria-hidden />{accessNotice}</p>}
      </details>

      {showTelegram && (
        <details className={p.options}>
          <summary>Уведомления <ChevronDown size={17} aria-hidden /></summary>
          <div className={p.setting + " " + p.telegram}>
            <div>
              <strong>{telegramProfile?.name ?? "Уведомления в Telegram"}</strong>
              <p>Бот сообщит о новых ответах гостей.</p>
            </div>
            <button type="button" className={s.textButton} disabled={isConnecting || Boolean(telegramProfile)}
              onClick={connectTelegram}>
              {isConnecting ? "Подключаем…" : telegramProfile ? "Подключено" : "Подключить"}
            </button>
          </div>
          {telegramLink && !telegramProfile && (
            <p role="status" className={p.botHint}>
              Нажмите «Запустить» в боте. <a href={telegramLink} target="_blank" rel="noopener noreferrer">Открыть Telegram</a>
            </p>
          )}
          {telegramError && <p role="alert" className={p.error}>{telegramError}</p>}
        </details>
      )}
    </>
  );
}
