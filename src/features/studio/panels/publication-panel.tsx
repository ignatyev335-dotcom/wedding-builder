"use client";

import {
  ArrowUpRight, Bell, CalendarDays, Camera, Check, ChevronRight, Copy, Eye, ImagePlus, Link2, LoaderCircle,
  LockKeyhole, MapPin, ClipboardList, Clock3, MessageCircleQuestion, Bus, Phone, Heart, Gift, Send, Share2,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { needsCoverPhoto } from "@/features/constructor/lib/cover-photo";
import { openSavedView, persistSiteExtras, type EditorSaveStatus } from "@/features/constructor/lib/persist-site-extras";
import { useWeddingStore } from "@/features/constructor/model/wedding-store";
import { QrCodeCard } from "./qr-code-card";
import s from "../studio.module.css";
import p from "./publication.module.css";
import { publicationChecks, type ReviewBlock } from "../publication-checks";
import type { usePublicationState } from "./use-publication-state";

type PublishResponse = {
  code?: string;
  error?: string;
  publicUrl?: string;
  publishedAt?: string | null;
};

type Props = {
  onReview: (block:ReviewBlock)=>void;
  anonymous?: boolean; onTemplates: () => void;
  label?: string; previewOnly?: boolean; savePhase?: EditorSaveStatus["phase"]; onPreview?: () => void;
  publication: ReturnType<typeof usePublicationState>; botUsername: string;
};

const icons = {
  HERO: CalendarDays, COVER: Camera, TIMELINE: Clock3, MAP: MapPin, RSVP: ClipboardList,
  FAQ: MessageCircleQuestion, COORDINATOR: Phone, TRANSFER: Bus, WISHLIST: Gift, POST_WEDDING: Heart,
};

function Review({ onReview, photoRequired }: Pick<Props, "onReview"> & { photoRequired:boolean }) {
  const state = useWeddingStore();
  const checks = publicationChecks(state).filter(row => !(photoRequired && row.block === "COVER"));
  return <div className={p.review} role="group" aria-label="Проверка приглашения">
    {checks.map(({block,label,note,attention}) => {
      const Icon = icons[block];
      return <button key={block} type="button" data-review={block} data-attention={attention || undefined}
        onClick={()=>onReview(block)}>
        <Icon size={20} aria-hidden />
        <span><strong>{label}</strong><small>{note}</small></span>
        <ChevronRight size={17} aria-hidden/>
      </button>;
    })}
  </div>;
}

export function PublicationPanel({ onReview, anonymous, onTemplates, label, previewOnly = false, savePhase, onPreview, publication, botUsername }: Props) {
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
  const [isPublishing, setIsPublishing] = useState(false);
  const [linkFeedback, setLinkFeedback] = useState("");
  const [manualCopy, setManualCopy] = useState(false);
  const manualLink = useRef<HTMLInputElement>(null);
  const publishing = useRef(false);

  const ownCoverMissing = useWeddingStore(needsCoverPhoto);
  const waitingForSave = savePhase === "saving" || savePhase === "dirty";
  const { result, failed: statusFailed, refresh, confirm } = publication;
  const currentStatus = result?.status ?? status;
  const published = currentStatus === "PUBLISHED";
  const archived = currentStatus === "ARCHIVED";
  const statusFresh = !waitingForSave && result && (!draftVersion || result.draftVersion >= draftVersion);
  const dirty = Boolean(statusFresh && result?.status === "PUBLISHED" && result.hasUnpublishedChanges);
  const stage = !published ? archived ? "archived" : "draft"
    : statusFailed ? "offline" : dirty ? "dirty" : statusFresh ? "clean" : "checking";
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
  const draftPath = !published && !previewOnly && slug ? "/wedding/" + encodeURIComponent(slug) + "?preview=1" : "";

  const connectTelegram = async () => {
    setIsConnecting(true);
    setTelegramError("");

    if (!siteId || siteId === "quiz-draft") {
      setTelegramError("Сначала сохраните проект, затем подключите Telegram.");
      setIsConnecting(false);
      return;
    }

    if (telegramProfile || telegramLink) {
      try {
        const response = await fetch("/api/wedding-sites/" + encodeURIComponent(siteId) + "/telegram", { method:"DELETE" });
        if (!response.ok) throw new Error();
        setTelegramProfile(null);
        setTelegramLink("");
      } catch { setTelegramError("Не удалось отключить уведомления. Повторите попытку."); }
      finally { setIsConnecting(false); }
      return;
    }
    if (!botUsername) {
      setTelegramError("Бот временно недоступен.");
      setIsConnecting(false);
      return;
    }

    try {
      const response = await fetch("/api/wedding-sites/" + encodeURIComponent(siteId) + "/telegram", {
        method: "POST", headers: { "Content-Type": "application/json" }, body: "{}",
      });
      const result = await response.json() as { botUrl?: string; error?: string };
      if (!response.ok || !result.botUrl?.startsWith("https://t.me/")) {
        throw new Error(result.error ?? "Не удалось подключить уведомления.");
      }
      setTelegramLink(result.botUrl);
    } catch (error) {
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
    document.addEventListener("visibilitychange", check);
    const poll = setInterval(() => { if (!document.hidden) check(); }, 6000);
    const expiry = setTimeout(() => {
      setTelegramLink("");
      setTelegramError("Ссылка истекла. Нажмите «Подключить» ещё раз.");
    }, 10 * 60 * 1000);
    return () => {
      controller.abort();
      window.removeEventListener("focus", check);
      document.removeEventListener("visibilitychange", check);
      clearInterval(poll);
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

    if (published || publishing.current) return;
    publishing.current = true;
    setIsPublishing(true);
    setPhotoRequired(false);
    setPublishError("");

    try {
      const draftVersion = await persistSiteExtras();

      const response = await fetch(`/api/wedding-sites/${siteId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "PUBLISHED", draftVersion }),
      });
      const payload = (await response.json()) as PublishResponse;

      if (!response.ok) {
        if (response.status === 409 || payload.code === "PREMIUM_REQUIRED") refresh();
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
    } catch (error) {
      setPublishError(error instanceof Error ? error.message : "Не удалось опубликовать приглашение.");
    } finally {
      publishing.current = false;
      setIsPublishing(false);
    }
  };

  const showTelegram = !previewOnly;
  const showPhoto = !previewOnly && (photoRequired ||
    (statusFresh && typeof result?.coverRequired === "boolean" ? result.coverRequired
      : !published && !archived && ownCoverMissing));
  const locked = !previewOnly && statusFresh && result?.premiumLocked;
  const canPublish = !published && !locked;
  const connectAccount = !previewOnly && anonymous && siteId && (published || locked) && !waitingForSave
    && savePhase !== "error" && savePhase !== "conflict" && !accessDirty && !accessSaving && !isPublishing
    ? "/login?mode=register&next=" + encodeURIComponent("/builder/" + siteId + "?tab=publish") : null;
  const labelByStage = {
    draft: ["Перед отправкой", "Проверьте детали. Чтобы что-то изменить, нажмите на нужную строку."],
    archived: ["Снято с публикации", "Ссылка закрыта. Настройки и ответы гостей на месте."],
    dirty: !publicPath
      ? ["Ссылка пока недоступна", "Снимите приглашение с публикации в личном кабинете, затем опубликуйте его заново."]
      : result?.coverRequired
        ? ["Гости пока видят прежнюю версию", "Добавьте фото на обложку. Правки появятся у гостей автоматически после сохранения."]
        : ["Гости пока видят прежнюю версию", "Прежние правки появятся у гостей при следующем изменении приглашения."],
    checking: waitingForSave
      ? ["Сохраняем правки", "После сохранения они появятся у гостей по той же ссылке."]
      : ["Проверяем гостевую ссылку", "Подтверждаем, что приглашение доступно гостям."],
    offline: ["Не удалось проверить ссылку", "Проверьте соединение и повторите проверку."],
  } as const;

  const showControls = stage !== "clean" || locked || showPhoto;
  const message = locked
    ? ["Бесплатный предпросмотр", (published ? "Гости по вашей ссылке видят прежнюю версию. " : "") +
      "Этот премиум-дизайн пока можно только примерить. Чтобы опубликовать приглашение бесплатно, выберите «Вдвоём»."]
    : stage === "clean" ? null : labelByStage[stage];

  return (
    <>
      {showControls && <section className={p.controls} aria-label="Публикация приглашения" data-publication-stage={stage}>
        {message && <div className={p.state} data-state={stage} role="status">
          <div className={p.stateLabel}>
            <span className={p.dot} aria-hidden />
            <strong>{message[0]}</strong>
          </div>
          <p>{message[1]}</p>
          {locked && <button className={p.subtle} type="button" onClick={onTemplates}>Выбрать шаблон</button>}
        </div>}

        {!locked && showPhoto && <button type="button" className={p.blocker} data-testid="publish-add-photo"
          onClick={() => window.dispatchEvent(new Event("vowly-open-media"))}>
          <ImagePlus size={19} aria-hidden />
          <span><strong>Добавить фото</strong><small>Для этого шаблона нужен ваш снимок на обложке.</small></span>
          <ChevronRight size={17} aria-hidden />
        </button>}

        {canPublish && <Review onReview={onReview} photoRequired={!!showPhoto}/>}

        {canPublish && <div className={p.actionRow}>
          <button type="button" className={s.next + " " + p.publish} data-testid="publication-submit"
            disabled={savePhase === "error" || savePhase === "conflict" || previewOnly || isPublishing || showPhoto || accessBlocksPublish}
            onClick={() => void publishSite()}>
            {isPublishing ? <LoaderCircle size={17} className="spin" aria-hidden /> : <Send size={17} aria-hidden />}
            <span data-product-field="constructor.publishButtonText">
              {isPublishing ? "Публикуем…" : archived ? "Опубликовать снова" : label || "Опубликовать приглашение"}
            </span>
          </button>
          {accessBlocksPublish && !accessSaving && <p className={p.error}>Сохраните настройки доступа ниже или отмените правки PIN.</p>}
        </div>}
        {stage === "offline" && <button type="button" className={p.subtle} onClick={refresh}>Проверить ещё раз</button>}
        {publishError && !locked && <p role="alert" className={p.error}>{publishError}</p>}
        {!published && (draftPath ? <a className={p.preview} href={draftPath} target="_blank" rel="noopener noreferrer"
          data-testid="publication-preview" onClick={event => {
            if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
            event.preventDefault();
            void openSavedView(event.currentTarget.href);
          }}>
          <Eye size={17} aria-hidden />
          Посмотреть как гость
          <ArrowUpRight size={15} aria-hidden />
        </a> : <button className={p.preview} type="button" data-testid="publication-preview" onClick={onPreview}>
          <Eye size={17} aria-hidden /> Посмотреть как гость
        </button>)}
      </section>}

      {publishedUrl && (
        <section className={p.share} aria-label="Отправка приглашения" data-publication-stage={showControls ? undefined : stage}>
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
          <div data-testid="publication-qr">
            <QrCodeCard siteUrl={publishedUrl} />
          </div>
        </section>
      )}

      {publishedUrl && !locked && <details className={p.reviewFold}>
        <summary>Проверить детали приглашения</summary>
        <Review onReview={onReview} photoRequired={!!showPhoto}/>
      </details>}

      {connectAccount && <aside className={p.account}>
        <span>Сейчас проект доступен для редактирования только в этом браузере.</span>
        <a href={connectAccount}>Сохранить в кабинете <ArrowUpRight size={15} aria-hidden /></a>
      </aside>}

      <section className={p.options} aria-label="Доступ по ссылке">
        <h2 className={p.optionHeading}><LockKeyhole size={17} aria-hidden /> Доступ по ссылке</h2>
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
      </section>

      {showTelegram && (
        <section className={p.options} aria-label="Уведомления">
          <h2 className={p.optionHeading}><Bell size={17} aria-hidden /> Уведомления</h2>
          <div className={p.setting + " " + p.telegram}>
            <div>
              <strong>Ответы гостей в Telegram</strong>
              <p role="status">{!botUsername ? (telegramProfile ? "Отправка приостановлена. Ответы доступны в разделе «Гости»." : "Подключение пока недоступно. Ответы можно посмотреть в разделе «Гости».")
                : telegramProfile ? "Подключено. Бот сообщит о каждом новом ответе."
                : telegramLink ? "Откройте Telegram и нажмите «Запустить». Ссылка действует 10 минут."
                : "Telegram получит ID чата и сообщение о новом ответе. Имена и анкеты останутся на сайте."}</p>
            </div>
            {(botUsername || telegramProfile) && <div className={p.botActions}>
              {telegramLink && !telegramProfile && <a href={telegramLink} target="_blank" rel="noopener noreferrer">Открыть Telegram <ArrowUpRight size={16} aria-hidden/></a>}
              <button type="button" disabled={isConnecting} onClick={connectTelegram}>
                {isConnecting ? "Подождите…" : telegramProfile ? "Отключить" : telegramLink ? "Отменить" : "Подключить"}
              </button>
            </div>}
          </div>
          {telegramError && <p role="alert" className={p.error}>{telegramError}</p>}
        </section>
      )}
      <a className={p.subtle} href="/support" target="_blank" rel="noopener noreferrer">
        Написать в поддержку <ArrowUpRight size={16} aria-hidden />
      </a>
    </>
  );
}
