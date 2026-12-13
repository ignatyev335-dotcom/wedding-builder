"use client";

import { ArrowRight, ArrowUpRight, Check, ChevronDown, ChevronLeft, ChevronRight } from "lucide-react";
import Link from "next/link";
import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";

import type { ProductVisualConfig } from "@/features/platform-visual/config";
import { ProductPreviewBridge } from "@/features/platform-visual/ui/product-preview-bridge";
import { InvitationCover } from "@/features/constructor/ui/theme/invitation-cover";
import { editorialThemes, getEditorialTheme, isPhotoTheme } from "@/features/onboarding/lib/editorial-themes";

import {
  blankDraft, preferences, projectPayload, readHandoff, type CreationDraft,
} from "./draft";
import s from "./workspace.module.css";

// Prevent native pre-hydration submissions: names and dates must never become URL parameters.
const subscribe = () => () => {};
const hydrated = () => true;
const serverRender = () => false;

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
  const advanced = useRef<HTMLDetailsElement>(null);
  const rail = useRef<HTMLDivElement>(null);
  const theme = getEditorialTheme(draft.theme) ?? editorialThemes[0];
  const index = editorialThemes.findIndex((item) => item.slug === theme.slug);

  // The covers form a single mobile strip. Start at the chosen template,
  // and keep keyboard selections in view without scrolling the whole page.
  useLayoutEffect(() => {
    const list = rail.current;
    const current = list?.querySelector<HTMLInputElement>("input:checked")?.parentElement;
    if (!list || !current || list.scrollWidth <= list.clientWidth) return;
    list.scrollLeft = current.offsetLeft - (list.clientWidth - current.offsetWidth) / 2;
  }, [theme.slug]);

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
      if (advanced.current && (saved.draft.ceremonyTime !== "17:00" || preferences.some(([key]) => saved.draft[key]))) {
        advanced.current.open = true;
      }
      setBusy(false);
    });
    return () => cancelAnimationFrame(frame);
  }, [initialTheme, resume]);

  return (
    <main className={s.page} data-testid="studio-create" data-create-ready={ready}>
      {preview && <ProductPreviewBridge screen="quiz" />}
      <header className={s.bar}>
        <Link className={s.logo} href="/" aria-label="Vowly, на главную">vowly</Link>
        <Link className={s.navLink} href="/dashboard">Мои приглашения <ArrowUpRight size={16} /></Link>
      </header>
      <noscript>Включите JavaScript, чтобы заполнить приглашение.</noscript>
      <form method="post" className={s.create} aria-busy={inactive} onSubmit={(event) => {
        event.preventDefault();
        if (!preview && !inactive) void create(draft);
      }}>
        <div className={s.gallery}>
          <div data-product-section="basis">
            {(copy.badge || preview) && <p className={s.minor} data-product-field="quiz.badge">{copy.badge || "Vowly"}</p>}
            <h1 className={s.title} data-product-field="quiz.stepOneTitle">{copy.stepOneTitle || "Новое приглашение"}</h1>
            {(copy.stepOneDescription || preview) && <p className={s.minor} data-product-field="quiz.stepOneDescription">{copy.stepOneDescription || "Имена и дата появятся на обложке."}</p>}
          </div>
          <fieldset disabled={inactive} className={s.templates} data-product-section="style">
            <legend className={s.sr}>{copy.styleTitle || "Выберите обложку"}</legend>
            <div className={s.collectionHeading}>
              <span data-product-field="quiz.styleTitle">{copy.styleTitle || "Выберите обложку"}</span>
              <div className={s.pager}>
                <button type="button" aria-label="Предыдущая обложка"
                  onClick={() => update({ theme: editorialThemes[(index + editorialThemes.length - 1) % editorialThemes.length].slug })}>
                  <ChevronLeft size={17} />
                </button>
                <span aria-live="polite">{index + 1} из {editorialThemes.length}</span>
                <button type="button" aria-label="Следующая обложка"
                  onClick={() => update({ theme: editorialThemes[(index + 1) % editorialThemes.length].slug })}>
                  <ChevronRight size={17} />
                </button>
              </div>
            </div>
            {(copy.styleDescription || preview) && <p className={s.minor} data-product-field="quiz.styleDescription">{copy.styleDescription || "Стиль можно сменить в редакторе."}</p>}
            <div className={s.choices} ref={rail}>
              {editorialThemes.map((item) => (
                <label key={item.slug} className={s.choice} data-photo-required={isPhotoTheme(item.code)}>
                  <input type="radio" name="theme" value={item.slug}
                    checked={draft.theme === item.slug} onChange={() => update({ theme: item.slug })} />
                  <span className={s.cover} aria-hidden="true">
                    <InvitationCover compact theme={item.code}
                      partnerOneName={draft.partnerOneName.trim() || "Анна"}
                      partnerTwoName={draft.partnerTwoName.trim() || "Михаил"}
                      weddingDate={draft.weddingDate || "2027-08-14"}
                      photo={previews[item.slug]} />
                    <span className={s.mark}><Check size={16} strokeWidth={2.25} /></span>
                  </span>
                  <span className={s.choiceLabel}>{item.name}
                    {!isPhotoTheme(item.code) && <small>Без фото</small>}
                  </span>
                </label>
              ))}
            </div>
          </fieldset>
          <p aria-live="polite" className={s.photoNote} data-photo-required={isPhotoTheme(theme.code)}>
            {isPhotoTheme(theme.code)
              ? "Свою фотографию вы добавите в редакторе перед публикацией."
              : "Этот шаблон можно опубликовать без фотографии."}
          </p>
          <a className={s.demo} href={"/demo/" + theme.slug} target="_blank" rel="noopener noreferrer">
            Посмотреть пример «{theme.name}» <ArrowUpRight size={16} />
          </a>
        </div>

        <fieldset className={s.form} disabled={inactive}>
          <legend className={s.sr}>Имена и дата свадьбы</legend>
          <div className={s.names}>
            <label className={s.field}>
              Первое имя
              <input autoComplete="off" name="partnerOneName" required minLength={2} maxLength={60}
                value={draft.partnerOneName} placeholder="Анна"
                onChange={(event) => update({ partnerOneName: event.target.value })} />
            </label>
            <label className={s.field}>
              Второе имя
              <input autoComplete="off" name="partnerTwoName" required minLength={2} maxLength={60}
                value={draft.partnerTwoName} placeholder="Михаил"
                onChange={(event) => update({ partnerTwoName: event.target.value })} />
            </label>
          </div>
          <label className={s.field}>
            Дата свадьбы
            <input name="weddingDate" type="date" required value={draft.weddingDate}
              max="9999-12-31" onChange={(event) => update({ weddingDate: event.target.value })} />
          </label>
          <details className={s.options} ref={advanced} data-product-section="features" open={preview || undefined}>
            <summary><span data-product-field="quiz.featuresTitle">{copy.featuresTitle || "Дополнительно"}</span> <ChevronDown size={16} /></summary>
            <div className={s.extra}>
              {(copy.featuresDescription || preview) && <p className={s.minor} data-product-field="quiz.featuresDescription">{copy.featuresDescription || "Эти параметры необязательны."}</p>}
              <label className={s.field}>
                Время церемонии
                <input type="time" name="ceremonyTime" value={draft.ceremonyTime} step={60}
                  onChange={(event) => update({ ceremonyTime: event.target.value })}
                  onBlur={() => { if (!draft.ceremonyTime) update({ ceremonyTime: "17:00" }); }} />
              </label>
              {preferences.map(([key, label]) => (
                <label className={s.check} key={key}>
                  <input type="checkbox" name={key} checked={draft[key]}
                    onChange={(event) => update({ [key]: event.target.checked })} />
                  <span>{label}</span>
                </label>
              ))}
              <p className={s.minor}>Дресс-код настраивается в редакторе. Язык персональной ссылки можно выбрать при добавлении гостя.</p>
            </div>
          </details>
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
            {!signedIn && <p>Без аккаунта доступ к редактору останется только в этом браузере. Не удаляйте cookie.</p>}
          </div>
        </fieldset>
      </form>
    </main>
  );
}
