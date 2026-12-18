"use client";

import { ArrowUpRight, Check, ChevronDown, Copy, Eye, EyeOff, Pencil, Settings2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";

import s from "./dashboard.module.css";

export type PublicationStage = "draft" | "clean" | "dirty" | "archived" | "unverified";

type Props = {
  siteId: string;
  slug: string;
  stage: PublicationStage;
  coverRequired: boolean;
  premiumLocked: boolean;
  publishedFilter: boolean;
};

const publicationLabels = {
  draft: "К публикации",
  clean: "Публикация и PIN",
  dirty: "Публикация и PIN",
  archived: "Опубликовать снова",
  unverified: "Проверить публикацию",
};

export function ProjectActions({ siteId, slug, stage, coverRequired, premiumLocked, publishedFilter }: Props) {
  const router = useRouter();
  const [copy, setCopy] = useState<"idle" | "done" | "manual">("idle");
  const [confirm, setConfirm] = useState(false);
  const [working, setWorking] = useState(false);
  const [pending, transition] = useTransition();
  const [hidden, setHidden] = useState(false);
  const [error, setError] = useState("");
  const id = encodeURIComponent(siteId);
  const path = "/wedding/" + encodeURIComponent(slug);
  const builder = "/builder/" + id;
  const publishUrl = builder + "?tab=publish";
  const disabled = working || pending || hidden;
  const live = stage === "clean" || stage === "dirty";
  const note = stage === "unverified" ? "Не удалось проверить гостевую ссылку."
    : stage === "archived" ? "Ссылка закрыта. Приглашение и ответы сохранены."
    : stage === "dirty" ? "Гости видят прежнюю версию."
    : null;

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

  async function archive() {
    if (disabled) return;
    setWorking(true);
    setError("");
    try {
      const response = await fetch("/api/wedding-sites/" + id, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "ARCHIVED" }),
      });
      const result = await response.json() as { status?: string; error?: string };
      if (!response.ok || result.status !== "ARCHIVED") {
        setError(result.error ?? "Не удалось обновить настройки. Попробуйте ещё раз.");
        return;
      }
      setHidden(true);
      transition(() => {
        // Keep the couple on this invitation instead of selecting the next live project.
        if (publishedFilter) router.replace("/dashboard?state=archived&project=" + id, { scroll: false });
        else router.refresh();
      });
    } catch {
      setError("Нет ответа от сервера. Обновите страницу, чтобы проверить настройки.");
    } finally {
      setWorking(false);
    }
  }

  if (hidden) return <p className={s.sharing} role="status">Приглашение скрыто от гостей.</p>;

  const publication = (
    <Link className={s.textAction} href={publishUrl} prefetch={false}>
      {publicationLabels[stage]} <ArrowUpRight size={15} aria-hidden />
    </Link>
  );

  return (
    <section className={s.sharing} id="sharing" data-publication-stage={stage} aria-label="Ссылка и доступ">
      <div className={s.actionRow}>
        <Link className={s.primary} href={builder} prefetch={false}>
          <Pencil size={16} aria-hidden /> Редактировать
        </Link>
        <a className={s.outline} href={path + "?preview=1"} target="_blank" rel="noopener noreferrer">
          <Eye size={17} aria-hidden /> Предпросмотр
        </a>
      </div>
      {live && (
        <div className={s.guestLink}>
          {copy === "manual" ? (
            <label className={s.manualLink}>
              Скопируйте ссылку вручную
              <input readOnly autoFocus value={window.location.origin + path} onFocus={(event) => event.currentTarget.select()} />
            </label>
          ) : (
            <a href={path} target="_blank" rel="noopener noreferrer" aria-label="Открыть сайт" title={path}>
              <strong>Ссылка для гостей <ArrowUpRight size={14} aria-hidden /></strong>
              <span>{path}</span>
            </a>
          )}
          <button type="button" className={s.copy} onClick={copyLink} disabled={disabled}
            aria-live="polite" title="Скопировать ссылку">
            {copy === "done" ? <Check size={16} aria-hidden /> : <Copy size={16} aria-hidden />}
            <span>{copy === "done" ? "Скопировано" : "Скопировать ссылку"}</span>
          </button>
        </div>
      )}
      {(note || premiumLocked || coverRequired) && (
        <p className={s.stageNote}>
          {note}{" "}
          {premiumLocked ? <>
            Для бесплатной публикации выберите «Фотоприглашение».{" "}
            <Link href={builder + "?tab=design&section=templates"} prefetch={false}>Выбрать дизайн</Link>
          </> : coverRequired && <>
            Для публикации нужна фотография на обложке.{" "}
            <Link href={builder + "?tab=design&section=cover"} prefetch={false}>Добавить фото</Link>
          </>}
        </p>
      )}
      {live || stage === "unverified" ? (
        <details className={s.settings} onToggle={(event) => {
          if (!event.currentTarget.open) { setConfirm(false); setError(""); }
        }}>
          <summary>
            <Settings2 size={16} aria-hidden /> <span>Настройки приглашения</span>
            <small>PIN и архив</small><ChevronDown size={15} aria-hidden />
          </summary>
          {confirm ? (
            <div className={s.confirm}>
              <p>Гостевые ссылки перестанут открываться. Ответы и черновик сохранятся.</p>
              <button type="button" className={s.danger} disabled={disabled} onClick={() => void archive()}>
                {disabled ? "Скрываем…" : "Скрыть от гостей"}
              </button>
              <button type="button" className={s.textAction} disabled={disabled} onClick={() => { setConfirm(false); setError(""); }}>Отмена</button>
            </div>
          ) : (
            <div className={s.management}>
              {publication}
              <button type="button" disabled={disabled} className={s.textAction} onClick={() => setConfirm(true)}>
                <EyeOff size={16} aria-hidden /> Снять с публикации
              </button>
            </div>
          )}
        </details>
      ) : publication}
      {error && <p className={s.error} role="alert">{error}</p>}
    </section>
  );
}
