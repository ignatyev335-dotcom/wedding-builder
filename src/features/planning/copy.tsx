"use client";

import { useState } from "react";
import { Copy as Icon } from "lucide-react";
import s from "./planning.module.css";

export function Copy({ text, label = "Скопировать текст" }: { text: string; label?: string }) {
  const [status, setStatus] = useState("");
  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setStatus("Скопировано");
    } catch {
      setStatus("Скопируйте вручную");
    }
  }
  return <div className={s.copy}>
    <button onClick={copy} type="button"><Icon size={16}/> {label}</button>
    <span role="status">{status}</span>
    {status === "Скопируйте вручную" && <textarea aria-label="Текст для копирования" readOnly value={text} onFocus={e => e.target.select()}/>}
  </div>;
}
