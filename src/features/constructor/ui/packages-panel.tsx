"use client";

import {
  EyeOff,
  LockKeyhole,
  LoaderCircle,
  Send,
  ShieldCheck,
  X,
} from "lucide-react";
import { useEffect, useState } from "react";

import { AuthProviderButtons } from "@/features/auth/ui/auth-provider-buttons";
import { persistSiteExtras } from "@/features/constructor/lib/persist-site-extras";
import { useWeddingStore } from "@/features/constructor/model/wedding-store";
import { QrCodeCard } from "@/features/constructor/ui/qr-code-card";

type PasswordAuthResponse = {
  error?: string;
};

type PublishResponse = {
  code?: string;
  error?: string;
  publicUrl?: string;
};

export function PackagesPanel() {
  const {
    siteId,
    slug,
    isPremium,
    removeBranding,
    status,
    telegramProfile,
    isPrivate,
    pinCode,
    setRemoveBranding,
    setPrivateSite,
    setPinCode,
  } = useWeddingStore();

  const [isConnecting, setIsConnecting] = useState(false);
  const [telegramError, setTelegramError] = useState("");
  const [brandingError, setBrandingError] = useState("");
  const [publishError, setPublishError] = useState("");
  const [publishSuccess, setPublishSuccess] = useState("");
  const [isSavingBranding, setIsSavingBranding] = useState(false);
  const [isPublishing, setIsPublishing] = useState(false);
  const [authRequired, setAuthRequired] = useState(false);
  const [authMode, setAuthMode] = useState<"login" | "register">("register");
  const [authIdentity, setAuthIdentity] = useState("");
  const [authPassword, setAuthPassword] = useState("");
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState("");
  const [botUsername, setBotUsername] = useState("");

  const published = status === "PUBLISHED";
  const [pinLength] = useState(() => pinCode.length === 6 ? 6 : 4);
  const pinValid = pinCode.length === 4 || (pinLength === 6 && pinCode.length === 6);

  useEffect(() => {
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
  }, []);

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

    window.open(
      `https://t.me/${botUsername.replace(/^@/, "")}?start=site_${siteId}`,
      "_blank",
      "noopener,noreferrer",
    );
    setIsConnecting(false);
  };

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

  const submitPasswordAuth = async (event: React.FormEvent) => {
    event.preventDefault();
    setAuthLoading(true);
    setAuthError("");

    try {
      const response = await fetch("/api/auth/password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          identity: authIdentity,
          password: authPassword,
          mode: authMode,
        }),
      });
      const payload = (await response.json()) as PasswordAuthResponse;

      if (!response.ok) {
        throw new Error(payload.error || "Не удалось войти.");
      }

      setAuthRequired(false);
      setAuthPassword("");
      await publishSite();
    } catch (error) {
      setAuthError(error instanceof Error ? error.message : "Не удалось войти.");
    } finally {
      setAuthLoading(false);
    }
  };

  const publishSite = async () => {
    if (!siteId || siteId === "quiz-draft") {
      setPublishError("Сначала создайте проект через мастер приглашений.");
      return;
    }

    setIsPublishing(true);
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
        if (response.status === 401 && payload.code === "AUTH_REQUIRED") {
          setAuthRequired(true);
          setPublishError("");
          return;
        }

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

      {authRequired ? (
        <div
          className="publish-auth-modal"
          role="dialog"
          aria-modal="true"
          aria-label="Вход перед публикацией сайта"
        >
          <section className="publish-auth-dialog">
            <button
              className="publish-auth-close"
              type="button"
              aria-label="Закрыть окно входа"
              onClick={() => {
                setAuthRequired(false);
                setAuthError("");
              }}
            >
              <X size={18} />
            </button>
            <div className="publish-auth-intro">
              <span>
                <ShieldCheck size={18} /> Безопасный запуск
              </span>
              <h3>Войдите, чтобы сайт не потерялся</h3>
              <p>
                Мы привяжем проект к личному кабинету, а после входа сразу продолжим публикацию.
              </p>
            </div>

            <div className="auth-mode-tabs" aria-label="Выбор сценария входа">
              <button
                className={authMode === "login" ? "is-active" : ""}
                type="button"
                onClick={() => {
                  setAuthMode("login");
                  setAuthError("");
                }}
              >
                Войти
              </button>
              <button
                className={authMode === "register" ? "is-active" : ""}
                type="button"
                onClick={() => {
                  setAuthMode("register");
                  setAuthError("");
                }}
              >
                Зарегистрироваться
              </button>
            </div>

            <form className="publish-auth-form" onSubmit={submitPasswordAuth}>
              <label>
                <span>Почта или телефон</span>
                <input
                  required
                  value={authIdentity}
                  placeholder="hello@example.ru или 89091234567"
                  autoComplete="username"
                  onChange={(event) => setAuthIdentity(event.target.value)}
                />
              </label>
              <label>
                <span>Пароль</span>
                <input
                  required
                  type="password"
                  minLength={8}
                  value={authPassword}
                  placeholder="Минимум 8 символов"
                  autoComplete={authMode === "login" ? "current-password" : "new-password"}
                  onChange={(event) => setAuthPassword(event.target.value)}
                />
              </label>
              <button type="submit" disabled={authLoading || authPassword.length < 8}>
                {authLoading
                  ? "Сохраняем..."
                  : authMode === "login"
                    ? "Войти и опубликовать"
                    : "Создать аккаунт и опубликовать"}
              </button>
            </form>

            {authError ? <p className="telegram-error">{authError}</p> : null}
            <AuthProviderButtons redirectTo={typeof window !== "undefined" ? window.location.href : "/dashboard"} />
          </section>
        </div>
      ) : null}

      {botUsername || telegramProfile ? (
        <section className="package-telegram">
          <span>
            <Send size={18} />
          </span>
          <div>
            <strong>{telegramProfile?.name ?? "Подключение Telegram"}</strong>
            <small>
              {telegramProfile
                ? "Аккаунт подключен"
                : "Бот будет присылать уведомления об ответах гостей"}
            </small>
          </div>
          <button type="button" disabled={isConnecting || Boolean(telegramProfile)} onClick={connectTelegram}>
            {isConnecting ? <LoaderCircle className="spin" size={15} /> : telegramProfile ? "Подключено" : "Войти через Telegram"}
          </button>
        </section>
      ) : null}
      {telegramError ? <p className="telegram-error">{telegramError}</p> : null}

      <section className="premium-tools">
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
      </section>

      <section className="package-checkout" aria-live="polite">
        <div>
          <span>Доступ</span>
          <strong>{isPrivate ? "По ссылке и PIN-коду" : "По ссылке"}</strong>
        </div>
        <button
          type="button"
          disabled={isPublishing || isSavingBranding || (isPrivate && !pinValid)}
          onClick={() => void publishSite()}
        >
          {isPublishing ? "Публикуем…" : published ? "Опубликовать изменения" : "Опубликовать приглашение"}
        </button>
        {publishSuccess ? <p className="publish-feedback is-success">{publishSuccess}</p> : null}
        {publishError ? <p className="telegram-error">{publishError}</p> : null}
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
      {published && <QrCodeCard />}
    </>
  );
}
