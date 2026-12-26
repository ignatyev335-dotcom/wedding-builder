"use client";

import { useState, type ReactNode } from "react";
import { MessageCircle, Phone } from "lucide-react";
import type { Invitation } from "./contract";
import s from "./contact-actions.module.css";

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
