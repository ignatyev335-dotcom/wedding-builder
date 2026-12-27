"use client";

import { useEffect, useRef, type ReactNode } from "react";
import styles from "./page.module.css";

export function DemoNavigation({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const navigation = ref.current;
    if (!navigation) return;
    // Ignore rubber-band overscroll at either end of the document.
    const position = () => Math.max(0, Math.min(window.scrollY, document.documentElement.scrollHeight - window.innerHeight));
    let previous = position();
    function onScroll() {
      const current = position();
      if (current === previous) return;
      navigation?.toggleAttribute("data-hidden", current > previous);
      previous = current;
    }
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return <div ref={ref} className={styles.navigation}>{children}</div>;
}
