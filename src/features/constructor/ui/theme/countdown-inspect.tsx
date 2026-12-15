"use client";

import { useEffect, useRef, useState, type PointerEvent, type ReactNode } from "react";
import type { LanguageCode } from "@/entities/wedding/model";
import s from "./countdown-inspect.module.css";

const angleLabel: Record<LanguageCode, string> = {
  RU: "Другой ракурс",
  EN: "Another angle",
  ZH: "换个角度",
};
const motionPreference = "(prefers-reduced-motion: reduce)";

export function CountdownInspect({ children, language }: { children: ReactNode; language: LanguageCode }) {
  const [turned, setTurned] = useState(false);
  const object = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const reduction = useRef<MediaQueryList | null>(null);
  const position = useRef({ x: 0, y: 0 });
  const frame = useRef(0);

  function reset() {
    if (frame.current) cancelAnimationFrame(frame.current);
    frame.current = 0;
    object.current?.style.setProperty("--orbit-x", "0deg");
    object.current?.style.setProperty("--orbit-y", "0deg");
  }

  useEffect(() => {
    const preference = window.matchMedia(motionPreference);
    reduction.current = preference;
    preference.addEventListener("change", reset);
    return () => {
      preference.removeEventListener("change", reset);
      if (frame.current) cancelAnimationFrame(frame.current);
    };
  }, []);

  function follow(event: PointerEvent<HTMLDivElement>) {
    // Touch scroll is always native. No pointer is captured and the card picker
    // uses still proofs, so inspecting an object can never interrupt a rail.
    if (turned || event.pointerType !== "mouse" || event.buttons || reduction.current?.matches !== false) return;
    position.current.x = event.clientX;
    position.current.y = event.clientY;
    if (frame.current) return;
    frame.current = requestAnimationFrame(() => {
      frame.current = 0;
      const bounds = stage.current?.getBoundingClientRect();
      if (!bounds || !bounds.width || !bounds.height) return;
      const normalized = (n: number) => Math.max(-1, Math.min(1, n * 2 - 1));
      const x = normalized((position.current.x - bounds.left) / bounds.width);
      const y = normalized((position.current.y - bounds.top) / bounds.height);
      object.current?.style.setProperty("--orbit-x", `${(-y * 9).toFixed(2)}deg`);
      object.current?.style.setProperty("--orbit-y", `${(x * 12).toFixed(2)}deg`);
    });
  }

  return (
    <div className={s.inspector} data-clock-inspect>
      <div className={s.stage} ref={stage} data-clock-stage
        onPointerMove={follow} onPointerLeave={reset} onPointerCancel={reset}>
        <div className={s.object} ref={object} data-clock-object data-clock-angle={turned ? "other" : "front"}>
          {children}
        </div>
      </div>
      <button className={s.angle} type="button" aria-pressed={turned} onClick={() => {
        reset();
        setTurned(value => !value);
      }}>
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor"
          strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M7 8.5 12 5l5 3.5v7L12 19l-5-3.5v-7Z"/>
          <path d="m7 8.5 5 3.5 5-3.5M12 12v7M2.5 10a9.7 9.7 0 0 1 4.2-6.1M2.5 10l.4-4M2.5 10l3.7-1.6M21.5 14a9.7 9.7 0 0 1-4.2 6.1M21.5 14l-.4 4m.4-4-3.7 1.6"/>
        </svg>
        {angleLabel[language]}
      </button>
    </div>
  );
}
