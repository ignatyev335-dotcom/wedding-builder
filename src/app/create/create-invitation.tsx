"use client";

import { ArrowRight, ArrowUpRight } from "lucide-react";
import Link from "next/link";
import { LemonCard } from "@/invitations/limonaia/card";
import { MeadowCard } from "@/invitations/meadow/card";
import { SvetCard } from "@/invitations/svet/card";
import { WindCard } from "@/invitations/wind/card";
import { PaperCard } from "@/invitations/paper/card";
import { SummerCard } from "@/invitations/zemlyanika/card";
import { FlashCard } from "@/invitations/flash/card";
import { OrangerieCard } from "@/invitations/orangerie/card";
import { SeaCard } from "@/invitations/sea/card";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";

import type { ProductVisualConfig } from "@/features/platform-visual/config";
import { ProductPreviewBridge } from "@/features/platform-visual/ui/product-preview-bridge";
import { WeddingDateField } from "@/features/constructor/ui/wedding-date-field";

import {
  blankDraft, projectPayload, readHandoff, type CreationDraft,
} from "./draft";
import s from "./workspace.module.css";

// Prevent native pre-hydration submissions: names and dates must never become URL parameters.
const subscribe = () => () => {};
const hydrated = () => true;
const serverRender = () => false;
const exampleGroom = "Михаил";
const exampleBride = "Анна";

export function CreateInvitation({ initialTheme, signedIn, resume, copy, preview }: {
  copy: Partial<Omit<ProductVisualConfig["quiz"], "sections">>; preview: boolean;
  initialTheme: CreationDraft["theme"]; signedIn: boolean; resume: boolean;
}) {
  const [draft, setDraft] = useState(() => preview
    ? { ...blankDraft(), theme: initialTheme }
    : blankDraft(initialTheme));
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

  // A return link from an older version may restore a draft, never submit it.
  const resumed = useRef(false);
  useEffect(() => {
    if (!resume || resumed.current) return;
    const frame = requestAnimationFrame(() => {
      resumed.current = true;
      let saved;
      try {
        saved = readHandoff(window.sessionStorage);
      } catch {
        saved = null;
      }
      window.history.replaceState(window.history.state, "", "/create?theme=" + (saved?.draft.theme ?? initialTheme));
      if (!saved) {
        setError("Черновик для входа не найден или устарел. Введите имена и дату ещё раз.");
        setBusy(false);
        return;
      }
      setDraft(saved.draft);
      setBusy(false);
    });
    return () => cancelAnimationFrame(frame);
  }, [initialTheme, resume]);

  return (
    <main className={s.page} data-testid="studio-create" data-create-ready={ready}>
      {preview && <ProductPreviewBridge screen="quiz" />}
      <header className={s.bar}>
        <Link className={s.logo} href="/" aria-label="Пара зовёт, на главную">пара зовёт.</Link>
        <Link className={s.navLink} href="/dashboard">Личный кабинет <ArrowUpRight size={16} /></Link>
      </header>
      <noscript>Включите JavaScript, чтобы заполнить приглашение.</noscript>
      <form method="post" className={s.create} aria-busy={inactive} onSubmit={(event) => {
        event.preventDefault();
        if (!preview && !inactive) void create(draft);
      }}>
        <header className={s.startHeading} data-product-section="basis">
          <p className={s.eyebrow} data-product-field="quiz.badge">{copy.badge || "Новое приглашение"}</p>
          <h1 className={s.title} data-product-field="quiz.stepOneTitle">{copy.stepOneTitle || <>Ваша <i>свадьба</i></>}</h1>
          <p className={s.minor} data-product-field="quiz.stepOneDescription">{copy.stepOneDescription || "Введите имена, дату и время. Дальше выберете оформление и добавите фото."}</p>
        </header>

        <aside className={s.stationery} data-illustrated={draft.theme==="svet"||draft.theme==="veter"||draft.theme==="bumazhnaya-skazka"||draft.theme==="zemlyanika"||draft.theme==="vspyshka"||draft.theme==="oranzhereya"||draft.theme==="more-na-dvoih"||draft.theme==="limoni-amalfi"||draft.theme==="evening-fields"||undefined} aria-label="Ваши имена на приглашении">
          {draft.theme==="svet" ? <SvetCard first={draft.partnerOneName.trim()||exampleGroom} second={draft.partnerTwoName.trim()||exampleBride}/> :
          draft.theme==="veter" ? <WindCard first={draft.partnerOneName.trim()||exampleGroom} second={draft.partnerTwoName.trim()||exampleBride}/> :
          draft.theme==="bumazhnaya-skazka" ? <PaperCard first={draft.partnerOneName.trim()||exampleGroom} second={draft.partnerTwoName.trim()||exampleBride} photo="/invitations/paper/portrait.webp"/> :
          draft.theme==="zemlyanika" ? <SummerCard first={draft.partnerOneName.trim()||exampleGroom}
            second={draft.partnerTwoName.trim()||exampleBride} photo="/invitations/zemlyanika/cover.webp"/> :
          draft.theme==="vspyshka" ? <FlashCard first={draft.partnerOneName.trim()||exampleGroom}
            second={draft.partnerTwoName.trim()||exampleBride} photo="/invitations/flash/couple.webp"/> :
          draft.theme==="oranzhereya" ? <OrangerieCard first={draft.partnerOneName.trim()||exampleGroom}
            second={draft.partnerTwoName.trim()||exampleBride} photo="/invitations/orangerie/couple.webp"/> :
          draft.theme==="limoni-amalfi" ? <LemonCard first={draft.partnerOneName.trim()||exampleGroom}
            second={draft.partnerTwoName.trim()||exampleBride} photo="/invitations/limonaia/cover.webp"/> :
          draft.theme==="evening-fields" ? <MeadowCard first={draft.partnerOneName.trim()||exampleGroom}
            second={draft.partnerTwoName.trim()||exampleBride} photo="/invitations/meadow/cover.webp"/> :
          draft.theme==="more-na-dvoih" ? <SeaCard first={draft.partnerOneName.trim()||exampleGroom}
            second={draft.partnerTwoName.trim()||exampleBride} photo="/invitations/sea/cover.webp"/> : <>
          <span>Приглашение на свадьбу</span>
          <strong>{draft.partnerOneName.trim() || exampleGroom}<i>и</i>{draft.partnerTwoName.trim() || exampleBride}</strong>
          <time>{draft.weddingDate ? draft.weddingDate.split("-").reverse().join(" · ") + "   /   " + draft.ceremonyTime : "День нашей свадьбы"}</time>
          </>}
        </aside>

        <fieldset className={s.form} disabled={inactive}>
          <legend className={s.sr}>Имена и дата свадьбы</legend>
          <div className={s.names}>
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
              <input type="time" name="ceremonyTime" required value={draft.ceremonyTime}
                onChange={event => update({ceremonyTime:event.currentTarget.value})}/>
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
