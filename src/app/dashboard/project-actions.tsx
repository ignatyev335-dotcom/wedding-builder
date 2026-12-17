"use client";

import { ArrowRight, ArrowUpRight, Check, ChevronDown, Copy, EyeOff, Pencil } from "lucide-react";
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

const publicationCopy = {
  draft: ["К публикации", "Пока приглашение видите только вы."],
  clean: ["Скопировать ссылку", "Правки появляются на сайте после сохранения."],
  dirty: ["Скопировать ссылку", "По ссылке пока прежняя версия. Правки появятся, когда вы измените само приглашение."],
  archived: ["Опубликовать снова", "Гостевые ссылки закрыты. Черновик и ответы сохранены."],
  unverified: ["Проверить публикацию", "Не удалось подтвердить, что ссылка открывается у гостей."],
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
  const needsPhoto = !premiumLocked && coverRequired && stage !== "clean";
  const [action, explanation] = publicationCopy[stage];
  const note = premiumLocked
    ? live ? "Гости видят прежнюю версию. Новый премиум-дизайн доступен только в предпросмотре."
      : "Этот дизайн можно примерить бесплатно. Для публикации выберите «Фотостудию»."
    : needsPhoto
    ? live ? "Гости видят прежнюю версию. Добавьте фото, чтобы правки появились на сайте."
      : "Для публикации добавьте своё фото или выберите дизайн без фотографии."
    : explanation;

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

  const clipboard = (
    <button type="button" className={s.primary} onClick={copyLink}
      disabled={disabled} aria-live="polite">
      {copy === "done" ? <Check size={16} aria-hidden /> : <Copy size={16} aria-hidden />}
      {copy === "done" ? "Скопировано" : action}
    </button>
  );

  return (
    <section className={s.sharing} id="sharing" data-publication-stage={stage} aria-label="Ссылка и доступ">
      {needsPhoto && <p className={s.stageNote}>{note}</p>}
      <div className={s.actionRow}>
        {live ? clipboard : (
          <Link className={s.primary} href={needsPhoto ? builder + "?tab=design&section=cover" : premiumLocked ? builder + "?tab=design&section=templates" : publishUrl} prefetch={false}>
            {needsPhoto ? "Добавить фото" : premiumLocked ? "К выбору дизайна" : action} <ArrowRight size={17} aria-hidden />
          </Link>
        )}
        <Link className={s.edit} href={builder} prefetch={false}>
          <Pencil size={15} aria-hidden /> Редактировать
        </Link>
      </div>
      <div className={s.linkRow}>
        <a className={s.textAction} href={live ? path : path + "?preview=1"} target="_blank" rel="noopener noreferrer">
          {live ? "Открыть сайт" : "Предпросмотр"} <ArrowUpRight size={15} aria-hidden />
        </a>
        {live && needsPhoto && (
          <Link className={s.textAction} href={builder + "?tab=design&section=cover"} prefetch={false}>Добавить фото</Link>
        )}
        {(live || needsPhoto) && (
          <Link className={s.textAction} href={publishUrl} prefetch={false}>
            {live ? "Публикация и PIN" : "К публикации"}
          </Link>
        )}
      </div>
      {!needsPhoto && <p className={s.stageNote}>{note}</p>}
      {live && copy === "manual" && (
        <label className={s.manualLink}>
          Выделите и скопируйте ссылку
          <input readOnly value={window.location.origin + path} onFocus={(event) => event.currentTarget.select()} />
        </label>
      )}
      {(live || stage === "unverified") && (
        <details className={s.settings} onToggle={(event) => {
          if (!event.currentTarget.open) { setConfirm(false); setError(""); }
        }}>
          <summary>Настройки приглашения <ChevronDown size={16} aria-hidden /></summary>
          {confirm ? (
            <div className={s.confirm}>
              <p>Гостевые ссылки перестанут открываться. Ответы и черновик сохранятся.</p>
              <button type="button" className={s.danger} disabled={disabled} onClick={() => void archive()}>
                {disabled ? "Скрываем…" : "Скрыть от гостей"}
              </button>
              <button type="button" className={s.textAction} disabled={disabled} onClick={() => setConfirm(false)}>Отмена</button>
            </div>
          ) : (
            <button type="button" disabled={disabled} className={s.textAction} onClick={() => setConfirm(true)}>
              <EyeOff size={16} aria-hidden /> Снять с публикации
            </button>
          )}
        </details>
      )}
      {error && <p className={s.error} role="alert">{error}</p>}
    </section>
  );
}
