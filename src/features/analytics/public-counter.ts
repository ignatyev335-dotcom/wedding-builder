import { counterId, origin, sourceOrigin } from "./metrics";

type YM = ((...args: unknown[]) => void) & { a?: unknown[][]; l?: number };
declare global {
  interface Window { ym?: YM }
}

const startEvent = "parazovet:start-invitation";

export function reportInvitationStart() {
  document.dispatchEvent(new Event(startEvent));
}

export function startCounter(view: string, title?: string) {
  if (location.origin !== origin || window.top !== window.self || view !== origin + location.pathname) return;
  // Skip links with unrecognized parameters: the vendor script can also see location.href.
  const allowed = /^(utm_(source|medium|campaign|content|term)|yclid|gclid|_ym_debug)$/;
  for (const [key, value] of new URLSearchParams(location.search)) {
    if (location.pathname === "/articles" && key === "page" && /^[1-9]\d{0,3}$/.test(value)) continue;
    if (!allowed.test(key)) return;
  }
  if (!window.ym) {
    const queue: YM = (...args) => { (queue.a ??= []).push(args); };
    queue.l = Date.now();
    window.ym = queue;
    const script = document.createElement("script");
    script.async = true;
    script.referrerPolicy = "origin";
    script.src = "https://mc.yandex.ru/metrika/tag.js?id=" + counterId;
    document.head.appendChild(script);
  }

  const referer = sourceOrigin(document.referrer);
  const ym = window.ym;
  ym(counterId, "init", {
    defer: true, webvisor: false, clickmap: false, trackLinks: false, trackHash: false,
    accurateTrackBounce: true, url: view, referrer: referer,
  });
  ym(counterId, "hit", view, { referer, title: title ?? (view === origin + "/" ? "Пара зовёт" : "Пример приглашения") });
  function onStart() {
    window.ym?.(counterId, "reachGoal", "start_invitation");
  }
  function onClick(event: MouseEvent) {
    if (!(event.target instanceof Element)) return;
    const target = event.target.closest("a");
    if (target && target.origin === origin && target.pathname === "/create") {
      onStart();
    }
  }
  document.addEventListener("click", onClick, true);
  document.addEventListener(startEvent, onStart);
  return () => {
    document.removeEventListener(startEvent, onStart);
    document.removeEventListener("click", onClick, true);
    window.ym?.(counterId, "destruct");
  };
}
