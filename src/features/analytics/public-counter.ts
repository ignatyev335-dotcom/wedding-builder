import { counterId, origin, sourceOrigin } from "./metrics";

type YM = ((...args: unknown[]) => void) & { a?: unknown[][]; l?: number };
declare global {
  interface Window { ym?: YM }
}

export function startCounter(view: string) {
  if (window.location.origin !== origin || window.top !== window.self) return;
  // Skip links with unrecognized parameters: the vendor script can also see location.href.
  const allowed = /^(utm_(source|medium|campaign|content|term)|yclid|gclid|_ym_debug)$/;
  if ([...new URLSearchParams(location.search).keys()].some(key => !allowed.test(key))) return;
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
  ym(counterId, "hit", view, { referer, title: view === origin + "/" ? "Пара зовёт" : "Пример приглашения" });
  function onClick(event: MouseEvent) {
    if (!(event.target instanceof Element)) return;
    const target = event.target.closest("a");
    if (target && target.origin === origin && target.pathname === "/create") {
      window.ym?.(counterId, "reachGoal", "start_invitation");
    }
  }
  document.addEventListener("click", onClick, true);
  return () => {
    document.removeEventListener("click", onClick, true);
    window.ym?.(counterId, "destruct");
  };
}
