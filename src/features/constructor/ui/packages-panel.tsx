"use client";

import {
  ArrowUpRight, Check, ChevronDown, ChevronRight, Copy, ImagePlus, LoaderCircle, LockKeyhole, Send,
} from "lucide-react";
import { useEffect, useState } from "react";

import { hasCoverPhoto } from "@/features/constructor/lib/cover-photo";
import { isPhotoTheme } from "@/features/onboarding/lib/editorial-themes";
import { persistSiteExtras } from "@/features/constructor/lib/persist-site-extras";
import { useWeddingStore } from "@/features/constructor/model/wedding-store";
import { QrCodeCard } from "@/features/constructor/ui/qr-code-card";
import s from "@/features/studio/studio.module.css";
import p from "./publication.module.css";

type PublishResponse = {
  code?: string;
  error?: string;
  publicUrl?: string;
};

export function PackagesPanel({ label, previewOnly = false }: { label?: string; previewOnly?: boolean } = {}) {
  const {
    siteId,
    slug,
    isPremium,
    removeBranding,
    status,
    telegramProfile,
    setTelegramProfile,
    isPrivate,
    pinCode,
    setRemoveBranding,
    setPrivateSite,
    setPinCode,
  } = useWeddingStore();

  const [isConnecting, setIsConnecting] = useState(false);
  const [telegramError, setTelegramError] = useState("");
  const [telegramLink, setTelegramLink] = useState("");
  const [brandingError, setBrandingError] = useState("");
  const [publishError, setPublishError] = useState("");
  const [photoRequired, setPhotoRequired] = useState(false);
  const [publishSuccess, setPublishSuccess] = useState("");
  const [isSavingBranding, setIsSavingBranding] = useState(false);
  const [isPublishing, setIsPublishing] = useState(false);
  const [botUsername, setBotUsername] = useState("");

  const ownCoverMissing = useWeddingStore(state => isPhotoTheme(state.currentTheme) && !hasCoverPhoto(state));
  const published = status === "PUBLISHED";
  const [pinLength] = useState(() => pinCode.length === 6 ? 6 : 4);
  const pinValid = pinCode.length === 4 || (pinLength === 6 && pinCode.length === 6);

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

  const saveSettings = () => {
    setPublishSuccess("");
    setPublishError("");
    void persistSiteExtras().catch((error: unknown) => {
      setPublishError(error instanceof Error ? error.message : "Настройки доступа не сохранились.");
    });
  };

  const publishedUrl = published && slug && typeof window !== "undefined"
    ? new URL(`/wedding/${encodeURIComponent(slug)}`, window.location.origin).href : "";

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
      setPublishError("");
      setPublishSuccess("Ссылка скопирована.");
    } catch {
      setPublishSuccess("");
      setPublishError("Не удалось скопировать ссылку. Выделите адрес и скопируйте вручную.");
    }
  };

  const publishSite = async () => {
    if (!siteId || siteId === "quiz-draft") {
      setPublishError("Сначала создайте приглашение.");
      return;
    }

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
        setPhotoRequired(payload.code === "PHOTO_REQUIRED");
        throw new Error(payload.error || "Не удалось опубликовать сайт.");
      }

      if (!payload.publicUrl) throw new Error("Сервер не подтвердил публикацию.");
      if (useWeddingStore.getState().siteId !== siteId) return;
      useWeddingStore.setState({ status: "PUBLISHED" });
      setPublishSuccess(published
        ? "Приглашение обновлено."
        : "Приглашение опубликовано.");
    } catch (error) {
      setPublishError(error instanceof Error ? error.message : "Не удалось опубликовать приглашение.");
    } finally {
      setIsPublishing(false);
    }
  };

  const toggleBranding = async () => {
    if (!siteId || siteId === "quiz-draft" || !isPremium || isSavingBranding) return;

    const nextValue = !removeBranding;
    setIsSavingBranding(true);
    setBrandingError("");

    try {
      const response = await fetch(`/api/wedding-sites/${siteId}/branding`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ removeBranding: nextValue }),
      });
      const data = (await response.json()) as { error?: string };
      if (!response.ok) throw new Error(data.error || "Не удалось обновить подпись.");
      if (useWeddingStore.getState().siteId === siteId) setRemoveBranding(nextValue);
    } catch (error) {
      setBrandingError(error instanceof Error ? error.message : "Не удалось обновить подпись.");
    } finally {
      setIsSavingBranding(false);
    }
  };

  const showTelegram = Boolean(botUsername || telegramProfile);
  const showPhoto = photoRequired || (!published && ownCoverMissing && !previewOnly);

  return (
    <>
      <header className={p.heading}>
        <h1 className={s.heading}>{published ? "Версия для гостей" : "Пригласить гостей"}</h1>
        <p className={s.caption}>{published
          ? "Гости увидят правки после повторной публикации. Ссылка останется прежней."
          : "После публикации вы сами отправите гостям ссылку или QR-код."}</p>
      </header>

      <section className={p.controls} aria-label="Публикация приглашения">
        {showPhoto && (
          <button type="button" className={s.link} data-testid="publish-add-photo"
            onClick={() => window.dispatchEvent(new Event("vowly-open-media"))}>
            <ImagePlus size={19} aria-hidden />
            <span>Добавить фото{!photoRequired && <small>Для этой обложки нужен ваш снимок.</small>}</span>
            <ChevronRight size={17} aria-hidden />
          </button>
        )}
        <div className={p.setting}>
          <LockKeyhole size={18} aria-hidden />
          <div>
            <strong>Закрытая свадьба</strong>
            <p id="access-hint">
              {isPrivate ? "Отправьте PIN-код отдельно от ссылки." : "Вход по ссылке без PIN-кода."}
              {published && " Доступ меняется сразу после сохранения."}
            </p>
          </div>
          <button type="button" role="switch" className={s.toggle}
            aria-label="Закрытая свадьба" aria-checked={isPrivate} aria-describedby="access-hint"
            onClick={() => {
              setPrivateSite(!isPrivate);
              if (isPrivate) saveSettings();
            }}>
            <span />
          </button>
        </div>
        {isPrivate && (
          <label className={`${s.field} ${p.pin}`}>
            <span>PIN-код для гостей</span>
            <input inputMode="numeric" maxLength={pinLength} value={pinCode}
              autoComplete="off" placeholder={"•".repeat(pinLength)}
              aria-invalid={Boolean(pinCode) && !pinValid}
              onChange={(event) => setPinCode(event.target.value.replace(/\D/g, "").slice(0, pinLength))}
              onBlur={() => { if (pinValid) saveSettings(); }}
            />
            {!pinValid && <small role="status">{pinLength === 6 ? "Введите 4 или 6 цифр." : "Введите 4 цифры."}</small>}
          </label>
        )}

        <button type="button" className={`${s.next} ${p.publish}`}
          disabled={previewOnly || isPublishing || isSavingBranding || (isPrivate && !pinValid)}
          onClick={() => void publishSite()}>
          {isPublishing ? <LoaderCircle size={17} className="spin" aria-hidden /> : <Send size={17} aria-hidden />}
          <span data-product-field="constructor.publishButtonText">
            {isPublishing ? "Публикуем…" : published ? "Опубликовать изменения" : label || "Опубликовать приглашение"}
          </span>
        </button>
        {publishSuccess && <p role="status" className={p.success}><Check size={16} aria-hidden />{publishSuccess}</p>}
        {publishError && <p role="alert" className={p.error}>{publishError}</p>}
      </section>

      {publishedUrl && (
        <section className={p.share} aria-label="Ссылка и QR-код">
          <div className={`publish-result ${p.result}`}>
            <a href={publishedUrl} target="_blank" rel="noopener noreferrer">
              <span>{publishedUrl}</span><ArrowUpRight size={17} aria-hidden />
            </a>
            <button type="button" className={s.add} onClick={() => void copyPublishedUrl()}>
              <Copy size={16} aria-hidden /> Скопировать ссылку
            </button>
          </div>
          <QrCodeCard siteUrl={publishedUrl} />
        </section>
      )}

      <details className={p.options}>
        <summary>{showTelegram ? "Подпись и уведомления" : "Подпись Vowly"} <ChevronDown size={17} aria-hidden /></summary>
        <div className={p.setting}>
          <div>
            <strong>Скрыть подпись Vowly</strong>
            <p>{isPremium ? "Убрать название сервиса в конце приглашения." : "Доступно на премиальном тарифе."}</p>
          </div>
          <button type="button" className={s.toggle} role="switch" aria-label="Скрыть подпись Vowly"
            aria-checked={removeBranding} disabled={!isPremium || isSavingBranding}
            onClick={() => void toggleBranding()}>
            <span />
          </button>
        </div>
        {brandingError && <p role="alert" className={p.error}>{brandingError}</p>}
        {showTelegram && (
          <div className={`${p.setting} ${p.telegram}`}>
            <div>
              <strong>{telegramProfile?.name ?? "Уведомления в Telegram"}</strong>
              <p>Бот сообщит о новых ответах гостей.</p>
            </div>
            <button type="button" className={s.textButton} disabled={isConnecting || Boolean(telegramProfile)}
              onClick={connectTelegram}>
              {isConnecting ? "Подключаем…" : telegramProfile ? "Подключено" : "Подключить"}
            </button>
          </div>
        )}
        {telegramLink && !telegramProfile && (
          <p role="status" className={p.botHint}>
            Нажмите «Запустить» в боте. <a href={telegramLink} target="_blank" rel="noopener noreferrer">Открыть Telegram</a>
          </p>
        )}
        {telegramError && <p role="alert" className={p.error}>{telegramError}</p>}
      </details>
    </>
  );
}
