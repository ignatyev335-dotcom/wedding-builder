"use client";

import { ArrowRight, ArrowUpRight } from "lucide-react";
import Link from "next/link";
import { SiteHeader } from "@/features/landing/site-header";
import { CollectionCard } from "@/invitations/collection-card";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";

import type { ProductVisualConfig } from "@/features/platform-visual/config";
import { ProductPreviewBridge } from "@/features/platform-visual/ui/product-preview-bridge";
import { WeddingDateField, WeddingTimeField } from "@/features/constructor/ui/wedding-date-field";

import {
  blankDraft, projectPayload, readHandoff, takeFitting, type CreationDraft,
} from "./draft";
import s from "./workspace.module.css";

// Prevent native pre-hydration submissions: names and dates must never become URL parameters.
const subscribe = () => () => {};
const hydrated = () => true;
const serverRender = () => false;
const exampleGroom = "Даниил";
const exampleBride = "Алиса";

export function CreateInvitation({ initialTheme, signedIn, resume, copy, preview, covers }: {
  covers: Record<string,import("@/features/onboarding/lib/demo-content").DemoCover>;
  copy: Partial<Omit<ProductVisualConfig["quiz"], "sections">>; preview: boolean;
  initialTheme: CreationDraft["theme"]; signedIn: boolean; resume: boolean;
}) {
  const [draft, setDraft] = useState(() => preview
    ? { ...blankDraft(), theme: initialTheme }
    : blankDraft(initialTheme));
  const personal = Boolean(draft.partnerOneName.trim() || draft.partnerTwoName.trim());
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(resume);
  const ready = useSyncExternalStore(subscribe, hydrated, serverRender);
  const inactive = !ready || busy;
  const lock = useRef(false);

  function update(patch: Partial<CreationDraft>) {
    setError("");
    setDraft((current) => ({ ...current, ...patch }));
  }

  async function create(values: CreationDraft) {
    if (lock.current) return;
    if (!navigator.cookieEnabled) {
      setError("Разрешите cookie для «Пара зовёт». Без них вы не сможете вернуться к редактированию.");
      return;
    }
    const payload = projectPayload(values);
    if (!payload.success) {
      setError(payload.error.issues[0]?.message ?? "Проверьте имена и дату.");
      return;
    }
    lock.current = true;
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/wedding-sites", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload.data),
      });
      const result = await response.json() as { id?: string; error?: string };
      if (response.ok && typeof result.id === "string" && result.id) {
        window.location.replace("/builder/" + encodeURIComponent(result.id) + "?tab=design");
        return;
      }
      setError((response.status === 400 || response.status === 429) && result.error
        ? result.error : "Не удалось создать приглашение. Проверьте соединение и попробуйте ещё раз.");
    } catch {
      setError("Нет ответа от сервера. Проверьте в кабинете, появился ли черновик, прежде чем повторить попытку.");
    }
    lock.current = false;
    setBusy(false);
  }

  // Review the details transferred from the fitting before creating a draft.
  const resumed = useRef(false);
  useEffect(() => {
    if (preview || resumed.current) return;
    if (!resume && new URLSearchParams(location.search).get("theme") !== initialTheme) return;
    const frame = requestAnimationFrame(() => {
      resumed.current = true;
      if (!resume) {
        try {
          const saved = takeFitting(window.sessionStorage, initialTheme);
          if (saved) setDraft(saved);
        } catch { /* Storage is optional when arriving from a demo. */ }
        return;
      }
      let saved;
      try {
        saved = readHandoff(window.sessionStorage);
      } catch {
        saved = null;
      }
      window.history.replaceState(window.history.state, "", "/create?theme=" + (saved?.draft.theme ?? initialTheme));
      if (!saved) {
        setError("Не удалось восстановить данные примерки. Введите имена и дату ещё раз.");
        setBusy(false);
        return;
      }
      setDraft(saved.draft);
      setBusy(false);
    });
    return () => cancelAnimationFrame(frame);
  }, [initialTheme, resume, preview]);

  return (
    <main className={s.page} data-testid="studio-create" data-create-ready={ready}>
      {preview && <ProductPreviewBridge screen="quiz" />}
      <SiteHeader compact/>
      <noscript>Включите JavaScript, чтобы заполнить приглашение.</noscript>
      <form method="post" className={s.create} aria-busy={inactive} onSubmit={(event) => {
        event.preventDefault();
        if (!preview && !inactive) void create(draft);
      }}>
        <header className={s.startHeading} data-product-section="basis">
          <p className={s.eyebrow} data-product-field="quiz.badge">{copy.badge || "Новое приглашение"}</p>
          <h1 className={s.title} data-product-field="quiz.stepOneTitle">{copy.stepOneTitle || <>Имена <i>и дата</i></>}</h1>
          <p className={s.minor} data-product-field="quiz.stepOneDescription">{copy.stepOneDescription || "В редакторе можно сменить дизайн, добавить фото, музыку и программу дня."}</p>
        </header>

        <aside className={s.stationery} aria-label="Ваши имена на приглашении">
          <div className={s.card} data-editor-theme={draft.theme}>
            {covers[draft.theme] && <CollectionCard slug={draft.theme} cover={{...covers[draft.theme],
              ...(personal ? {first:draft.partnerOneName.trim(), second:draft.partnerTwoName.trim()} : {}),
              date:draft.weddingDate}}/>}
          </div>
          <div className={s.caption}>
            <span>Ваш дизайн</span>
            <strong>{covers[draft.theme]?.name}</strong>
            <Link href={"/demo/" + draft.theme} target="_blank" rel="noopener" prefetch={false}>
              Посмотреть пример <ArrowUpRight size={15}/>
            </Link>
          </div>
        </aside>

        <fieldset className={s.form} disabled={inactive}>
          <legend className={s.sr}>Имена и дата свадьбы</legend>
          <div className={s.names} data-long={Math.max(draft.partnerOneName.trim().length, draft.partnerTwoName.trim().length) > 13}>
            <label className={s.field}>
              Имя жениха
              <input autoComplete="off" name="partnerOneName" required minLength={2} maxLength={60}
                value={draft.partnerOneName} placeholder={exampleGroom}
                onChange={(event) => update({ partnerOneName: event.target.value })} />
            </label>
            <label className={s.field}>
              Имя невесты
              <input autoComplete="off" name="partnerTwoName" required minLength={2} maxLength={60}
                value={draft.partnerTwoName} placeholder={exampleBride}
                onChange={(event) => update({ partnerTwoName: event.target.value })} />
            </label>
          </div>
          <div className={s.when}>
            <label className={s.field}>
              Дата свадьбы
              <WeddingDateField required value={draft.weddingDate} onChange={weddingDate => update({ weddingDate })}/>
            </label>
            <label className={s.field}>
              Время
              <WeddingTimeField required value={draft.ceremonyTime} onChange={ceremonyTime => update({ceremonyTime})}/>
            </label>
          </div>
          <label className={s.check}>
            <input type="checkbox" name="acceptedTerms" required checked={draft.acceptedTerms}
              onChange={(event) => update({ acceptedTerms: event.target.checked })} />
            <span>Даю согласие на <a href="/privacy" target="_blank" rel="noopener noreferrer">обработку персональных данных</a> для создания приглашения.</span>
          </label>
          {error && <p className={s.error} role="alert">{error}</p>}
          <button className={s.primary} disabled={preview || inactive} type="submit" data-testid="create-invitation">
            {busy ? "Создаём приглашение…" : "Создать приглашение"}
            {!busy && <ArrowRight size={18} />}
          </button>
          <div className={s.hint} data-product-section="summary">
            {(copy.finalTitle || preview) && <strong data-product-field="quiz.finalTitle">{copy.finalTitle || "Дальше — редактор"}</strong>}
            <p data-product-field="quiz.finalDescription">{copy.finalDescription || "Гости увидят приглашение только после публикации."}</p>
            {!signedIn && <p>Без входа черновик доступен только в этом браузере.</p>}
            <a href="/terms" target="_blank" rel="noopener noreferrer">Условия использования</a>
          </div>
        </fieldset>
      </form>
    </main>
  );
}
