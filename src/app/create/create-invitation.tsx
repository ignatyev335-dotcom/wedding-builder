"use client";

import { ArrowRight, ArrowUpRight, Check, ChevronDown, Maximize2, X } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";

import type { ProductVisualConfig } from "@/features/platform-visual/config";
import { ProductPreviewBridge } from "@/features/platform-visual/ui/product-preview-bridge";
import { newPhotoStudioComposer } from "@/features/constructor/lib/photo-studio-defaults";
import { InvitationCover } from "@/features/constructor/ui/theme/invitation-cover";
import { catalogThemes, designCues } from "@/features/onboarding/lib/design-cues";
import { getEditorialTheme, isPhotoTheme, type EditorialTheme } from "@/features/onboarding/lib/editorial-themes";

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

const templateLabel = ({ code }: EditorialTheme) => code === "EDITORIAL" ? "Бесплатный" : "Авторский";

function FittingCover({ theme, draft, photo }: { theme: EditorialTheme; draft: CreationDraft; photo: string | null }) {
  const studio = theme.code === "EDITORIAL";
  return (
    <InvitationCover compact theme={theme.code} photo={photo}
      partnerOneName={draft.partnerOneName.trim() || exampleGroom}
      partnerTwoName={draft.partnerTwoName.trim() || exampleBride}
      weddingDate={draft.weddingDate || "2027-08-14"}
      composerDevice="mobile" coverFont={studio ? draft.coverFont : undefined}
      photoComposer={studio ? { ...newPhotoStudioComposer, palette: draft.photoPalette ?? newPhotoStudioComposer.palette } : undefined} />
  );
}

export function CreateInvitation({ initialTheme, signedIn, resume, copy, preview, previews }: {
  previews: Readonly<Record<string, string | null>>;
  copy: Partial<Omit<ProductVisualConfig["quiz"], "sections">>; preview: boolean;
  initialTheme: CreationDraft["theme"]; signedIn: boolean; resume: boolean;
}) {
  const [draft, setDraft] = useState(() => blankDraft(initialTheme));
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(resume);
  const ready = useSyncExternalStore(subscribe, hydrated, serverRender);
  const inactive = !ready || busy;
  const lock = useRef(false);
  const picker = useRef<HTMLDetailsElement>(null);
  const firstNameField = useRef<HTMLInputElement>(null);
  const enlarged = useRef<HTMLDialogElement>(null);
  const theme = getEditorialTheme(draft.theme) ?? catalogThemes[0];
  // Keep the one style from an old link selectable without advertising the archive.
  const requested = catalogThemes.includes(theme) ? getEditorialTheme(initialTheme) : theme;
  const archived = requested && !catalogThemes.includes(requested) ? requested : null;
  const choices = archived ? [...catalogThemes, archived] : catalogThemes;

  function update(patch: Partial<CreationDraft>) {
    setError("");
    setDraft((current) => ({ ...current, ...patch }));
  }

  async function create(values: CreationDraft) {
    if (lock.current) return;
    if (!navigator.cookieEnabled) {
      setError("Разрешите cookie для Vowly. Без них вы не сможете вернуться к редактированию.");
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
        window.location.replace("/builder/" + encodeURIComponent(result.id));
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
        <Link className={s.logo} href="/" aria-label="Vowly, на главную">vowly</Link>
        <Link className={s.navLink} href="/dashboard">Личный кабинет <ArrowUpRight size={16} /></Link>
      </header>
      <noscript>Включите JavaScript, чтобы заполнить приглашение.</noscript>
      <form method="post" className={s.create} aria-busy={inactive} onSubmit={(event) => {
        event.preventDefault();
        if (!preview && !inactive) void create(draft);
      }}>
        <header className={s.startHeading} data-product-section="basis">
          <p className={s.eyebrow} data-product-field="quiz.badge">{copy.badge || "Черновик приглашения"}</p>
          <h1 className={s.title} data-product-field="quiz.stepOneTitle">{copy.stepOneTitle || "Начните с ваших имён"}</h1>
          <p className={s.minor} data-product-field="quiz.stepOneDescription">{copy.stepOneDescription || "Посмотрите обложку со своими именами и датой. Остальное можно добавить в редакторе."}</p>
        </header>

        <aside className={s.fitting} aria-label="Пример приглашения" data-current-fitting={theme.slug}>
          <button type="button" className={s.fittingPortrait} aria-label="Увеличить пример"
            onClick={() => enlarged.current?.showModal()}>
            <FittingCover theme={theme} draft={draft} photo={previews[theme.slug]} />
            <span className={s.fittingZoom} aria-hidden><Maximize2 size={15}/></span>
          </button>
          <div className={s.fittingNotes}>
            <p className={s.eyebrow}>{templateLabel(theme)} шаблон</p>
            <p className={s.styleName}>{theme.name}</p>
            {theme.code !== "EDITORIAL" && <p className={s.cue}>{designCues[theme.code]}</p>}
            <p className={s.photoNote} data-photo-required={theme.code !== "VILLA_TOSCANA" && isPhotoTheme(theme.code)}>
              {theme.code === "EDITORIAL"
                ? "Фото для примера. Добавьте своё в редакторе."
                : theme.code === "VILLA_TOSCANA" ? "Добавьте свой портрет или оставьте тосканский пейзаж. Оформление уже подобрано."
                : isPhotoTheme(theme.code)
                  ? "Оформление не меняется. Добавьте своё фото и текст."
                  : "Оформление не меняется. Добавьте свой текст. Фото не нужно."}
            </p>
            <div className={s.fittingActions}>
              <button type="button" aria-controls="template-picker" onClick={() => {
                if (!picker.current) return;
                picker.current.open = true;
                picker.current.querySelector("summary")?.focus({ preventScroll: true });
                picker.current.scrollIntoView({ block: "start" });
              }}>Сменить шаблон</button>

              <a className={s.demo} href={"/demo/" + theme.slug} target="_blank" rel="noopener noreferrer">
                Открыть пример <ArrowUpRight size={16} aria-hidden />
              </a>
            </div>
          </div>
        </aside>

        <fieldset className={s.form + " " + s.startForm} disabled={inactive}>
          <legend className={s.sr}>Имена и дата свадьбы</legend>
          <div className={s.names}>
            <label className={s.field}>
              Имя жениха
              <input ref={firstNameField} autoComplete="off" name="partnerOneName" required minLength={2} maxLength={60}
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
          <label className={s.field}>
            Дата свадьбы
            <input name="weddingDate" type="date" required value={draft.weddingDate}
              max="9999-12-31" onChange={(event) => update({ weddingDate: event.target.value })} />
          </label>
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
            {!signedIn && <p>Без входа вы сможете редактировать приглашение только в этом браузере. Не удаляйте файлы cookie.</p>}
          </div>
        </fieldset>
        <details id="template-picker" ref={picker} className={s.stylePicker} data-create-style-picker data-product-section="style" open={preview || undefined}>
          <summary className={s.pickerSummary}>
            <span data-product-field="quiz.styleTitle">{copy.styleTitle || "Выберите шаблон"}</span>
            <ChevronDown size={18} aria-hidden />
          </summary>
          <fieldset disabled={inactive} className={s.templates}>
            <legend className={s.sr}>{copy.styleTitle || "Выберите шаблон"}</legend>
            <p className={s.pickerNote} data-product-field="quiz.styleDescription">
              {copy.styleDescription || "В Фотостудии вы выбираете палитру, календарь и таймер. У авторских шаблонов оформление не меняется."}
            </p>
            <div className={s.choices}>
              {choices.map((item) => (
                <label key={item.slug} className={s.choice} data-photo-required={item.code !== "VILLA_TOSCANA" && isPhotoTheme(item.code)}>
                  <input type="radio" name="theme" value={item.slug}
                    checked={draft.theme === item.slug} onChange={() => update({ theme: item.slug })} />
                  <span className={s.cover} aria-hidden="true">
                    <FittingCover theme={item} draft={draft} photo={previews[item.slug]} />
                    <span className={s.mark}><Check size={16} strokeWidth={2.25} /></span>
                  </span>
                  <span className={s.choiceLabel}>{item.name}
                    <small className={item.code === "EDITORIAL" ? s.freeLabel : undefined}>{templateLabel(item)}</small>
                    {archived === item && <small>Из архива</small>}
                    {item.code === "VILLA_TOSCANA" ? <small>С фото или без</small> : !isPhotoTheme(item.code) && <small>Без фото</small>}
                  </span>
                </label>
              ))}
            </div>
          </fieldset>
          <button type="button" className={s.backToNames} onClick={() => {
            if (picker.current) picker.current.open = false;
            firstNameField.current?.focus();
          }}>К именам и дате <ArrowRight size={16} aria-hidden /></button>
        </details>
      </form>
      <dialog ref={enlarged} className={s.fittingDialog} aria-labelledby="create-fitting-label">
        <div className={s.dialogBar}>
          <h2 id="create-fitting-label">Пример · {theme.name}</h2>
          <button type="button" aria-label="Закрыть пример" onClick={() => enlarged.current?.close()}><X size={21}/></button>
        </div>
        <FittingCover theme={theme} draft={draft} photo={previews[theme.slug]} />
      </dialog>
    </main>
  );
}
