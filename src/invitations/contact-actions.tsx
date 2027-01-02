"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { MessageCircle, Phone } from "lucide-react";
import type { Invitation } from "./contract";
import s from "./contact-actions.module.css";

// Fit the longest word, not the whole line. A first and last name may occupy two lines.
export function ContactName({ children }: { children: string }) {
  const name = useRef<HTMLSpanElement>(null);
  const longest = Math.max(0, ...children.split(/\s+/).map(word => word.length));
  useEffect(() => {
    const node = name.current;
    const heading = node?.parentElement;
    if (!node || !heading || longest < 7) return;
    let width = 0;
    let size = 0;
    let stopped = false;
    const fit = () => {
      if (stopped || !node.isConnected) return;
      node.style.removeProperty("font-size");
      const css = getComputedStyle(heading);
      width = heading.clientWidth;
      size = parseFloat(css.fontSize);
      const available = width - parseFloat(css.paddingLeft) - parseFloat(css.paddingRight);
      if (available <= 0) return;
      // Min-content measures the rendered typeface, even inside a scaled preview.
      node.style.width = "min-content";
      node.style.display = "block";
      node.style.overflowWrap = "normal";
      const longestWord = node.offsetWidth;
      node.style.removeProperty("width");
      node.style.removeProperty("display");
      node.style.removeProperty("overflow-wrap");
      if (longestWord > available) {
        node.style.fontSize = Math.min(size, Math.max(18, size * available * .96 / longestWord)) + "px";
      }
    };
    // A fitted word can change the observed heading's line count in WebKit.
    let pending = 0;
    const observer = new ResizeObserver(() => {
      if (heading.clientWidth === width && parseFloat(getComputedStyle(heading).fontSize) === size) return;
      cancelAnimationFrame(pending);
      pending = requestAnimationFrame(fit);
    });
    observer.observe(heading);
    fit();
    document.fonts.ready.then(fit);
    return () => {
      stopped = true;
      cancelAnimationFrame(pending);
      observer.disconnect();
      node.style.removeProperty("font-size");
    };
  }, [children, longest]);
  return <span ref={name} className={s.name} data-long-name={longest >= 12 || undefined}>{children}</span>;
}

type Props = {
  demo?: boolean;
  contact: Invitation["contact"];
  call?: ReactNode;
  message?: ReactNode;
  className?: string;
};

export function ContactActions({contact, demo, call, message, className = ""}: Props) {
  const [hint, setHint] = useState("");
  const { text, phone } = contact;
  const showActions = demo || !!phone?.trim();
  if (!showActions && !text) return null;
  function action(scheme: "tel" | "sms", label: string, icon: ReactNode) {
    const props = { className:s.action, "aria-label":label, title:label };
    return demo ? <button {...props} type="button" onClick={()=>setHint(scheme==="tel"
      ? "В приглашении откроется набор номера координатора."
      : "В приглашении откроется СМС координатору.")}>{icon}</button>
      : <a {...props} href={scheme+":"+phone?.trim()}>{icon}</a>;
  }
  return <div className={s.row+" "+className} data-contact-actions="">
    {text && <div className={s.note} data-coordinator-text=""><span>{text}</span></div>}
    {showActions && action("tel", "Позвонить координатору", call ?? <Phone size={23} strokeWidth={1.7} aria-hidden/>)}
    {showActions && action("sms", "Написать координатору", message ?? <MessageCircle size={25} strokeWidth={1.7} aria-hidden/>)}
    {hint && <p role="status">{hint}</p>}
  </div>;
}
