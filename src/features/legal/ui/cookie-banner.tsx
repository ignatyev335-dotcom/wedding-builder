"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSyncExternalStore } from "react";

const cookieConsentKey = "vowly-cookie-consent";
const cookieConsentEvent = "vowly-cookie-consent-change";

function subscribe(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener(cookieConsentEvent, callback);

  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(cookieConsentEvent, callback);
  };
}

function getSnapshot() {
  try { return localStorage.getItem(cookieConsentKey) === "accepted"; } catch { return true; }
}

export function CookieBanner() {
  const pathname = usePathname();
  const isAccepted = useSyncExternalStore(subscribe, getSnapshot, () => true);

  if (isAccepted || pathname !== "/") {
    return null;
  }

  return (
    <aside className="cookie-banner" aria-label="Уведомление о cookie">
      <div>
        <p>Cookie сохраняют доступ к приглашению. <Link href="/privacy#cookies">Подробнее</Link></p>
      </div>
      <button
        type="button"
        onClick={() => {
          try { localStorage.setItem(cookieConsentKey, "accepted"); } catch { /* Storage disabled. */ }
          window.dispatchEvent(new Event(cookieConsentEvent));
        }}
      >
        Понятно
      </button>
    </aside>
  );
}
