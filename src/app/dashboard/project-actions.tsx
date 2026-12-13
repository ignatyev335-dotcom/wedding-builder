"use client";

import { ArrowUpRight, Check, ChevronDown, Copy, EyeOff, LockKeyhole } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";

import s from "../create/workspace.module.css";

type Props = { siteId: string; slug: string; published: boolean; premium: boolean; removeBranding: boolean };

export function ProjectActions({ siteId, slug, published, premium, removeBranding }: Props) {
  const router = useRouter();
  const [copy, setCopy] = useState<"idle" | "done" | "manual">("idle");
  const [confirm, setConfirm] = useState(false);
  const [working, setWorking] = useState(false);
  const [pending, transition] = useTransition();
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const path = "/wedding/" + encodeURIComponent(slug);
  const disabled = working || pending;

  useEffect(() => {
    if (copy !== "done") return;
    const timeout = window.setTimeout(() => setCopy("idle"), 2200);
    return () => window.clearTimeout(timeout);
  }, [copy]);

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(window.location.origin + path);
      setCopy("done");
    } catch {
      setCopy("manual");
    }
  }

  async function update(action: "archive" | "branding") {
    if (disabled) return;
    setWorking(true);
    setError("");
    setMessage("");
    const archive = action === "archive";
    try {
      const response = await fetch("/api/wedding-sites/" + encodeURIComponent(siteId) + (archive ? "" : "/branding"), {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(archive ? { status: "ARCHIVED" } : { removeBranding: !removeBranding }),
      });
      const result = await response.json() as { status?: string; removeBranding?: boolean; error?: string };
      if (!response.ok || (archive ? result.status !== "ARCHIVED" : result.removeBranding !== !removeBranding)) {
        setError(result.error ?? "Не удалось обновить настройки. Попробуйте ещё раз.");
        return;
      }
      setConfirm(false);
      if (archive) setCopy("idle");
      setMessage(archive ? "Приглашение скрыто от гостей." : published
        ? "Настройка сохранена. Обновите публикацию, чтобы гости увидели изменения." : "Настройка сохранена.");
      transition(() => router.refresh());
    } catch {
      setError("Нет ответа от сервера. Обновите страницу, чтобы проверить настройки.");
    } finally {
      setWorking(false);
    }
  }

  return (
    <div className={s.projectTools}>
      <div className={s.linkRow}>
        <a className={s.navLink} href={published ? path : path + "?preview=1"} target="_blank" rel="noopener noreferrer">
          {published ? "Открыть сайт" : "Предпросмотр"} <ArrowUpRight size={16} />
        </a>
        {published && (
          <button type="button" className={s.navLink} onClick={copyLink} aria-live="polite">
            {copy === "done" ? <Check size={15} /> : <Copy size={15} />}
            {copy === "done" ? "Скопировано" : "Скопировать ссылку"}
          </button>
        )}
      </div>
      {published && copy === "manual" && (
        <label className={s.minor}>
          Выделите и скопируйте ссылку
          <input className={s.manualLink} readOnly value={window.location.origin + path}
            onFocus={(event) => event.currentTarget.select()} />
        </label>
      )}
      <details className={s.options}>
        <summary>Настройки приглашения <ChevronDown size={16} /></summary>
        <div className={s.extra}>
          {published && <a className={s.minor} href={path} target="_blank" rel="noopener noreferrer">{path}</a>}
          <div className={s.branding}>
            <label className={s.check}>
              <input type="checkbox" checked={removeBranding} disabled={!premium || disabled}
                onChange={() => void update("branding")} />
              <span>Скрыть подпись Vowly</span>
            </label>
            {!premium && <span><LockKeyhole size={13} /> Премиум</span>}
          </div>
          {published && (confirm ? (
            <div className={s.confirm}>
              <p>Гостевые ссылки перестанут открываться. Ответы и черновик сохранятся.</p>
              <button type="button" className={s.navLink} disabled={disabled} onClick={() => void update("archive")}>
                Скрыть от гостей
              </button>
              <button type="button" className={s.navLink} disabled={disabled} onClick={() => setConfirm(false)}>Отмена</button>
            </div>
          ) : (
            <button type="button" disabled={disabled} className={s.navLink} onClick={() => setConfirm(true)}>
              <EyeOff size={16} /> Снять с публикации
            </button>
          ))}
        </div>
      </details>
      {error && <p className={s.error} role="alert">{error}</p>}
      {message && <p className={s.minor} role="status">{message}</p>}
    </div>
  );
}
