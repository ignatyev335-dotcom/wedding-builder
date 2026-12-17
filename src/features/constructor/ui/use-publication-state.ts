"use client";

import { useEffect, useRef, useState } from "react";

type Status = "DRAFT" | "PUBLISHED" | "ARCHIVED";
export type PublicationState = {
  status: Status;
  hasUnpublishedChanges: boolean;
  publishedAt: string | null;
  publicPath: string | null;
  draftVersion: string;
  coverRequired?: boolean;
  premiumLocked?: boolean;
};

function isPublicationState(value: unknown): value is PublicationState {
  if (!value || typeof value !== "object") return false;
  const data = value as Partial<PublicationState>;
  return (data.status === "DRAFT" || data.status === "PUBLISHED" || data.status === "ARCHIVED")
    && typeof data.hasUnpublishedChanges === "boolean"
    && typeof data.draftVersion === "string"
    && (data.publishedAt === null || typeof data.publishedAt === "string")
    && (data.publicPath === null || (typeof data.publicPath === "string" && /^\/wedding\/[^/?#]+$/.test(data.publicPath)));
}

export function usePublicationState(
  siteId: string | undefined, draftVersion: string | undefined, enabled: boolean,
  initial: PublicationState | null = null,
) {
  const [stored, setStored] = useState<{ id: string; data: PublicationState | null; failed: boolean } | null>(
    () => siteId && initial ? { id: siteId, data: initial, failed: false } : null,
  );
  const [tick, setTick] = useState(0);
  const generation = useRef(0);
  const current = stored?.id === siteId ? stored : null;

  useEffect(() => {
    if (!enabled || !siteId || siteId === "quiz-draft") return;
    let active: AbortController | null = null;
    const read = () => {
      if (document.hidden) return;
      active?.abort();
      const controller = new AbortController();
      active = controller;
      const ticket = ++generation.current;
      void fetch("/api/wedding-sites/" + encodeURIComponent(siteId) + "/publication-state", {
        cache: "no-store", credentials: "same-origin", redirect: "error",
        signal: AbortSignal.any([controller.signal, AbortSignal.timeout(12_000)]),
      }).then(async response => {
        if (!response.ok) throw new Error();
        const data: unknown = await response.json();
        if (!isPublicationState(data)) throw new Error();
        if (!controller.signal.aborted && ticket === generation.current) setStored({ id: siteId, data, failed: false });
      }).catch(() => {
        if (!controller.signal.aborted && ticket === generation.current) setStored(current => ({
          id: siteId, data: current?.id === siteId ? current.data : null, failed: true,
        }));
      });
    };
    read();
    document.addEventListener("visibilitychange", read);
    window.addEventListener("focus", read);
    window.addEventListener("online", read);
    return () => {
      active?.abort();
      document.removeEventListener("visibilitychange", read);
      window.removeEventListener("focus", read);
      window.removeEventListener("online", read);
    };
  },[siteId,draftVersion,enabled,tick]);

  return {
    result: current?.data ?? null,
    failed: current?.failed ?? false,
    refresh: () => { generation.current++; setTick(n => n + 1); },
    confirm: (data: PublicationState) => {
      generation.current++;
      if (siteId) setStored({ id: siteId, data, failed: false });
      setTick(n => n + 1);
    },
  };
}
