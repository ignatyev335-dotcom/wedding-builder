type Page = Pick<Document, "visibilityState" | "addEventListener" | "removeEventListener">;
type Browser = Pick<Window, "setInterval" | "clearInterval" | "setTimeout" | "clearTimeout" | "addEventListener" | "removeEventListener">;

// Only the visible workspace needs fresh data. A foreground action or another
// invite must be able to invalidate a read before it can replace the new board.
export function watchCrewSync(
  refresh: (signal: AbortSignal) => Promise<void>,
  failed: () => void,
  immediate: boolean,
  { page, browser }: { page: Page; browser: Browser } = { page: document, browser: window },
) {
  let pending: { controller: AbortController; timeout: number } | null = null;
  let active = true;
  function interrupt() {
    if (!pending) return;
    browser.clearTimeout(pending.timeout);
    pending.controller.abort();
    pending = null;
  }
  function check() {
    if (!active || pending || page.visibilityState !== "visible") return;
    const controller = new AbortController();
    const timeout = browser.setTimeout(() => {
      if (pending?.controller !== controller) return;
      interrupt();
      failed();
    }, 15_000);
    pending = { controller, timeout };
    void refresh(controller.signal).catch(() => {
      if (!controller.signal.aborted) failed();
    }).finally(() => {
      browser.clearTimeout(timeout);
      if (pending?.controller === controller) pending = null;
    });
  }
  function visibility() {
    if (page.visibilityState === "visible") check();
    else interrupt();
  }

  const interval = browser.setInterval(check, 5000);
  const wake = ["focus", "online", "pageshow"] as const;
  for (const event of wake) browser.addEventListener(event, check);
  page.addEventListener("visibilitychange", visibility);
  if (immediate) check();
  return {
    interrupt,
    stop() {
      active = false;
      interrupt();
      browser.clearInterval(interval);
      for (const event of wake) browser.removeEventListener(event, check);
      page.removeEventListener("visibilitychange", visibility);
    },
  };
}
