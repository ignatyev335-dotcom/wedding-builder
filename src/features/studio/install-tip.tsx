"use client";

import { useEffect, useRef, useState } from "react";
import { Share, EllipsisVertical, SquarePlus, Check, X } from "lucide-react";
import s from "./install-tip.module.css";

type InstallEvent = Event & { prompt(): Promise<unknown> };
const key = "parazovet:install-after";
let dismissed = false;

export function InstallTip({ anonymous, visible = true }: { anonymous: boolean; visible?: boolean }) {
  const request = useRef<InstallEvent | null>(null);
  const next = useRef<HTMLButtonElement>(null);
  const [platform, setPlatform] = useState<"ios" | "android" | null>(null);
  const [step, setStep] = useState(0);

  function close() {
    dismissed = true;
    setPlatform(null);
    try { localStorage.setItem(key, String(Date.now() + 30 * 86400000)); } catch { /* session only */ }
  }

  useEffect(() => {
    const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) ||
      (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
    const mode = matchMedia("(display-mode: standalone)");
    if (dismissed || window.top !== window || mode.matches ||
        ("standalone" in navigator && navigator.standalone) ||
        (!ios && !/Android/.test(navigator.userAgent))) return;
    try { if (Number(localStorage.getItem(key)) > Date.now()) return; } catch { return; }

    function capture(event: Event) {
      if (dismissed) return;
      event.preventDefault();
      request.current = event as InstallEvent;
    }
    // Capture Android’s one-shot event while the couple is still editing.
    const frame = window.requestAnimationFrame(() => {
      if (!dismissed && !mode.matches) setPlatform(ios ? "ios" : "android");
    });
    window.addEventListener("beforeinstallprompt", capture);
    window.addEventListener("appinstalled", close);
    mode.addEventListener("change", close);
    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener("beforeinstallprompt", capture);
      window.removeEventListener("appinstalled", close);
      mode.removeEventListener("change", close);
    };
  }, []);

  if (!visible || !platform) return null;
  function showStep(value: number) {
    setStep(value);
    window.requestAnimationFrame(() => next.current?.focus());
  }
  async function install() {
    const event = request.current;
    if (!event) return showStep(1);
    request.current = null;
    try { await event.prompt(); close(); }
    catch { showStep(1); }
  }

  const ios = platform === "ios";
  const steps = ios ? [
    [Share, "Поделиться", "В Safari нажмите значок со стрелкой. Если его нет на панели, откройте меню «…»."],
    [SquarePlus, "На экран «Домой»", "Прокрутите список действий и выберите этот пункт. Если его нет, откройте «Изменить действия»."],
    [Check, "Добавить", "Включите «Открывать как веб-приложение», если есть такой пункт, и нажмите «Добавить»."],
  ] as const : [
    [EllipsisVertical, "Меню Chrome", "Откройте эту страницу в Chrome и нажмите три точки в верхнем углу."],
    [SquarePlus, "Добавить на главный экран", "Найдите этот пункт в меню. Иногда он называется «Установить приложение»."],
    [Check, "Подтвердить", "Нажмите «Установить» или «Создать ярлык» и подтвердите добавление."],
  ] as const;
  const [Icon, label, detail] = steps[step - 1] ?? steps[0];

  return <aside className={s.tip} aria-label="Добавить на экран Домой">
    <button className={s.close} type="button" aria-label="Закрыть подсказку" onClick={close}><X size={20}/></button>
    {step === 0 ? (
      <button className={s.open} ref={next} type="button" onClick={install}>
        <span aria-hidden className={s.icon}/>
        <span><strong>{ios ? "На экран «Домой»" : "На главный экран"}</strong>
          <small>{anonymous ? "Сначала сохраните проект в аккаунте" : "Быстрый доступ к ответам гостей"}</small>
        </span>
      </button>
    ) : <>
      <strong>Как добавить ярлык</strong>
      <div aria-live="polite" aria-atomic="true">
        <div className={s.example}><Icon size={24} aria-hidden="true"/><b>{label}</b>
          <span>{step} / {steps.length}</span>
        </div>
        <p>{detail}</p>
      </div>
      <div className={s.controls}>
        <button type="button" onClick={() => showStep(step - 1)}>Назад</button>
        <button ref={next} className={s.action} type="button" onClick={() => step === steps.length ? close() : showStep(step + 1)}>
          {step === steps.length ? "Понятно" : "Далее"}
        </button>
      </div>
    </>}
  </aside>;
}
