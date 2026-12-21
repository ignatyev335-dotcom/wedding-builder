"use client";

import { useEffect, useRef, useState } from "react";
import { Share, X } from "lucide-react";
import s from "./install-tip.module.css";

type InstallEvent = Event & { prompt(): Promise<unknown> };
const key = "parazovet:install-after";
let dismissed = false;

export function InstallTip({ anonymous }: { anonymous: boolean }) {
  const request = useRef<InstallEvent | null>(null);
  const [platform, setPlatform] = useState<"ios" | "android" | null>(null);
  const [instructions, setInstructions] = useState(false);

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
    const timer = window.setTimeout(() => {
      if (!dismissed && !mode.matches) setPlatform(ios ? "ios" : "android");
    }, 5500);
    window.addEventListener("beforeinstallprompt", capture);
    window.addEventListener("appinstalled", close);
    mode.addEventListener("change", close);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("beforeinstallprompt", capture);
      window.removeEventListener("appinstalled", close);
      mode.removeEventListener("change", close);
    };
  }, []);

  if (!platform) return null;
  async function install() {
    const event = request.current;
    if (!event) return setInstructions(true);
    request.current = null;
    try { await event.prompt(); close(); }
    catch { setInstructions(true); }
  }

  return <aside className={s.tip} aria-label="Добавить на экран Домой">
    <button className={s.close} type="button" aria-label="Закрыть подсказку" onClick={close}><X size={20}/></button>
    <strong>Пара зовёт на экране «Домой»</strong>
    {instructions ? <>
      {platform === "ios" ? <p>В Safari нажмите <Share size={16}/> «Поделиться», затем «На экран Домой». Если есть переключатель «Открывать как веб-приложение», включите его и нажмите «Добавить».</p>
        : <p>Откройте страницу в Chrome. В меню ⋮ выберите «Добавить на главный экран», затем «Установить» или «Создать ярлык».</p>}
      <button className={s.action} type="button" onClick={close}>Понятно</button>
    </> : <>
      <p>Открывайте приглашения и ответы гостей одним касанием.</p>
      {anonymous && <p>Сначала привяжите черновик к аккаунту в личном кабинете. Ярлык не сохраняет доступ.</p>}
      <button className={s.action} type="button" onClick={install}>{platform === "ios" ? "Как добавить" : "Добавить на экран"}</button>
    </>}
  </aside>;
}
