"use client";

import { ArrowRight, Check, ChevronDown } from "lucide-react";
import { useRef, useState, useEffect } from "react";
import { useHydrated } from "@/lib/use-hydrated";
import s from "./support.module.css";

export function SupportForm() {
  const ready = useHydrated();
  const confirmation = useRef<HTMLHeadingElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [receipt, setReceipt] = useState("");
  useEffect(() => {
    if (receipt) confirmation.current?.focus();
  }, [receipt]);

  if (receipt) return <section className={s.sent} role="status">
    <Check size={32} aria-hidden />
    <h2 ref={confirmation} tabIndex={-1}>Обращение <span>№ {receipt}</span> отправлено</h2>
    <p>Ответим на указанную почту. Если будете писать ещё раз, укажите номер обращения.</p>
    <a href="/dashboard">В личный кабинет <ArrowRight size={17} aria-hidden /></a>
  </section>;

  return <form method="post" aria-busy={!ready || busy} onSubmit={async event => {
    event.preventDefault();
    if (!ready || busy) return;
    const form = new FormData(event.currentTarget);
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/support", {
        method: "POST", headers: { "content-type": "application/json" },
        body: JSON.stringify({ ...Object.fromEntries(form), consent: form.has("consent") }),
      });
      const data = await response.json();
      if (response.ok && data.receipt) setReceipt(data.receipt);
      else setError(data.error || "Не удалось отправить обращение. Попробуйте позже.");
    } catch {
      setError("Нет подтверждения отправки. Проверьте соединение и попробуйте ещё раз.");
    } finally { setBusy(false); }
  }}>
    <noscript>Чтобы отправить сообщение, включите JavaScript в браузере.</noscript>
    <fieldset disabled={!ready || busy}>
      <label>Почта для ответа
        <input type="email" name="email" required autoComplete="email" autoCapitalize="none" spellCheck={false} maxLength={200} placeholder="name@example.ru" />
      </label>
      <label>Тема
        <span className={s.topic}>
          <select name="topic" required defaultValue="">
            <option value="" disabled>Выберите тему</option>
            <option value="login">Вход и регистрация</option>
            <option value="editor">Редактор и публикация</option>
            <option value="guests">Гости и ответы</option>
            <option value="other">Другой вопрос</option>
          </select>
          <ChevronDown size={18} aria-hidden />
        </span>
      </label>
      <label>Что случилось?
        <textarea name="message" rows={5} minLength={5} maxLength={2000} required
          placeholder="Например, после загрузки фотографии…" />
        <small>Не указывайте пароли, коды, личные ссылки и данные гостей.</small>
      </label>
      <label className={s.consent}><input type="checkbox" name="consent" required />
        <span>Даю согласие на <a href="/privacy#support" target="_blank" rel="noopener noreferrer">обработку данных</a> для ответа на обращение.</span>
      </label>
      {error && <p role="alert">{error}</p>}
      <button type="submit" disabled={!ready || busy}>{busy ? "Отправляем…" : "Отправить обращение"} <ArrowRight size={18} aria-hidden /></button>
    </fieldset>
  </form>;
}
