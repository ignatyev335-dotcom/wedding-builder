"use client";

import {
  ChevronDown,
  EyeOff,
  LockKeyhole,
  LoaderCircle,
  Send,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { hasCoverPhoto } from "@/features/constructor/lib/cover-photo";
import { isPhotoTheme } from "@/features/onboarding/lib/editorial-themes";
import { persistSiteExtras } from "@/features/constructor/lib/persist-site-extras";
import { useWeddingStore } from "@/features/constructor/model/wedding-store";
import { QrCodeCard } from "@/features/constructor/ui/qr-code-card";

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

  const access = useRef<HTMLDetailsElement>(null);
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
      setPublishSuccess("Ссылка скопирована. Можно отправлять гостям.");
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
        ? "Приглашение обновлено. Ссылка осталась прежней."
        : "Приглашение опубликовано. Скопируйте ссылку и отправьте гостям.");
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

  return (
    <>
      <header className="packages-heading">
        <span>{published ? "Опубликовано" : "Черновик"}</span>
        <h2>{published ? "Обновить приглашение" : "Пригласить гостей"}</h2>
        <p>
          {published
            ? "Гости видят последнюю опубликованную версию. Новые правки пока видны только вам."
            : "Проверьте приглашение. После публикации появятся ссылка для гостей и QR-код."}
        </p>
      </header>

      <section className="package-checkout" aria-live="polite">
        <div>
          <div className="publish-access-line">
            <span>Доступ для гостей</span>
            <strong>{isPrivate ? "По ссылке и PIN-коду" : "По ссылке"}</strong>
          </div>
          <button type="button" className="publish-access-open" onClick={() => {
            if (!access.current) return;
            access.current.open = true;
            access.current.querySelector("summary")?.focus({ preventScroll: true });
            access.current.scrollIntoView({ block: "nearest" });
          }}>Настроить</button>
        </div>
        <button
          type="button"
          disabled={previewOnly || isPublishing || isSavingBranding || (isPrivate && !pinValid)}
          onClick={() => void publishSite()}
        >
          <span data-product-field="constructor.publishButtonText">{isPublishing ? "Публикуем…" : published ? "Опубликовать изменения" : label || "Опубликовать приглашение"}</span>
        </button>
        {publishSuccess ? <p className="publish-feedback is-success">{publishSuccess}</p> : null}
        {publishError ? <p role="alert" className="telegram-error">{publishError}</p> : null}
        {(photoRequired || (!published && ownCoverMissing && !previewOnly)) && (
          <div className="publish-photo-note">
            <p>Перед первой публикацией этому шаблону нужен ваш снимок.</p>
            <button type="button" data-testid="publish-add-photo"
              onClick={() => window.dispatchEvent(new Event("vowly-open-media"))}>Добавить фото</button>
          </div>
        )}
        {isPrivate && !pinValid && <p>Укажите PIN-код в настройках доступа, чтобы опубликовать.</p>}
        {publishedUrl ? (
          <div className="publish-result">
            <a href={publishedUrl} target="_blank" rel="noreferrer">
              {publishedUrl}
            </a>
            <div>
              <button type="button" onClick={() => void copyPublishedUrl()}>
                Скопировать ссылку
              </button>
              <a href={publishedUrl} target="_blank" rel="noreferrer">
                Открыть сайт
              </a>
            </div>
          </div>
        ) : null}
        <p>
          Ссылку можно отправить вручную. Мы не рассылаем приглашения автоматически.
        </p>
      </section>
      <details className="publish-disclosure" ref={access} open={isPrivate && !pinValid || undefined}>
        <summary>Доступ и PIN-код <ChevronDown size={16} aria-hidden /></summary>
        <div className="publish-disclosure-body">
        <div className="private-site-setting">
          <span>
            <LockKeyhole size={18} />
          </span>
          <div>
            <strong>Закрытая свадьба</strong>
            <small>Изменения доступа вступают в силу сразу после сохранения. Сообщите гостям PIN отдельно от ссылки.</small>
          </div>
          <button
            className={`switch ${isPrivate ? "is-on" : ""}`}
            type="button"
            role="switch"
            aria-label="Закрытая свадьба"
            aria-checked={isPrivate}
            onClick={() => {
              setPrivateSite(!isPrivate);
              if (isPrivate) saveSettings();
            }}
          >
            <i />
          </button>
        </div>
        {isPrivate ? (
          <label className="private-pin-field">
            <span>PIN-код для входа на сайт</span>
            <input
              inputMode="numeric"
              maxLength={pinLength}
              value={pinCode}
              placeholder={"•".repeat(pinLength)}
              onChange={(event) => setPinCode(event.target.value.replace(/\D/g, "").slice(0, pinLength))}
              onBlur={() => {
                if (pinValid) saveSettings();
              }}
            />
          </label>
        ) : null}
        </div>
      </details>

      {published && <QrCodeCard />}
      <details className="publish-disclosure">
        <summary>Подпись и уведомления <ChevronDown size={16} aria-hidden /></summary>
        <div className="publish-disclosure-body">
        <div className={`private-site-setting branding-setting ${!isPremium ? "is-locked" : ""}`}>
          <span>{isPremium ? <EyeOff size={18} /> : <LockKeyhole size={18} />}</span>
          <div>
            <strong>Скрыть подпись Vowly</strong>
            <small>
              {isPremium
                ? "Премиум-пользователи могут убрать платформенную подпись."
                : "Для этого проекта скрытие подписи недоступно."}
            </small>
          </div>
          <button
            className={`switch ${removeBranding ? "is-on" : ""}`}
            type="button"
            role="switch"
            aria-label="Скрыть подпись Vowly"
            aria-checked={removeBranding}
            disabled={!isPremium || isSavingBranding}
            onClick={() => void toggleBranding()}
          >
            <i />
          </button>
        </div>
        {brandingError ? <p className="telegram-error">{brandingError}</p> : null}

      {botUsername || telegramProfile ? (
        <section className="package-telegram">
          <span>
            <Send size={18} />
          </span>
          <div>
            <strong>{telegramProfile?.name ?? "Подключение Telegram"}</strong>
            <small>
              {telegramProfile
                ? "Бот сообщит о новых ответах гостей"
                : "Бот будет присылать уведомления об ответах гостей"}
            </small>
          </div>
          <button type="button" disabled={isConnecting || Boolean(telegramProfile)} onClick={connectTelegram}>
            {isConnecting ? <LoaderCircle className="spin" size={15} /> : telegramProfile ? "Подключено" : "Подключить"}
          </button>
        </section>
      ) : null}
      {telegramLink && !telegramProfile && (
        <p role="status">
          Нажмите «Запустить» в боте. <a href={telegramLink} target="_blank" rel="noopener noreferrer">Открыть Telegram</a>
        </p>
      )}
      {telegramError ? <p className="telegram-error">{telegramError}</p> : null}

        </div>
      </details>
    </>
  );
}
