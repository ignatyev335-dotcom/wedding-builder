"use client";

import { ArrowRight, Mail } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { useHydrated } from "@/lib/use-hydrated";
import { AuthProviderButtons } from "./auth-provider-buttons";
import { LoginForm } from "./login-form";
import s from "@/app/login/studio-login.module.css";

type Reply = { challenge?: string; ticket?: string; redirectTo?: string; error?: string };

export function EmailLogin({ returnTo, yandex }: { returnTo: string | null; yandex: boolean }) {
  const ready = useHydrated();
  const [password, setPassword] = useState(false);
  const [identity, setIdentity] = useState("");
  const [challenge, setChallenge] = useState("");
  const [code, setCode] = useState("");
  const [ticket, setTicket] = useState("");
  const [deadline, setDeadline] = useState(0);
  const [wait, setWait] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const codeField = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!deadline) return;
    const tick = () => {
      const remaining = Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
      setWait(remaining);
      if (!remaining) setDeadline(0);
    };
    const timer = window.setInterval(tick, 1000);
    document.addEventListener("visibilitychange", tick);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", tick);
    };
  }, [deadline]);

  function countdown(seconds: number) {
    setDeadline(seconds ? Date.now() + seconds * 1000 : 0);
    setWait(seconds);
  }
  useEffect(() => {
    if (challenge && !ticket && !busy) codeField.current?.focus();
  }, [challenge, ticket, busy]);

  function reset() {
    setChallenge("");
    setTicket("");
    setCode("");
    setError("");
    countdown(0);
  }

  async function submit(action: "request" | "verify" | "accept", digits = code) {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      const body = action === "accept" ? { identity, challenge, ticket, acceptedTerms: true }
        : action === "verify" ? { identity, challenge, code: digits } : { identity };
      const res = await fetch(action === "request" ? "/api/auth/request-code" : "/api/auth/verify-code", {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body),
      });
      const reply: Reply = await res.json();
      if (!res.ok) {
        if (res.status === 409 || (ticket && res.status === 401)) reset();
        if (action === "verify") setCode("");
        if (res.status === 429) countdown(Number(res.headers.get("Retry-After")) || 0);
        setError(reply.error || "Не удалось войти. Попробуйте ещё раз.");
      } else if (reply.challenge) {
        setIdentity(identity.trim());
        setChallenge(reply.challenge);
        countdown(60);
        setCode("");
      } else if (reply.ticket) {
        setTicket(reply.ticket);
        setCode("");
      } else if (reply.redirectTo === "/dashboard") {
        window.location.assign(returnTo ?? "/dashboard");
      }
    } catch {
      setError("Нет связи с сайтом. Проверьте подключение и повторите попытку.");
    } finally {
      setBusy(false);
    }
  }

  const waiting = wait > 0 ? (wait > 60 ? Math.ceil(wait / 60) + " мин" : wait + " с") : "";
  return <div className={s.email}>
    {password ? <LoginForm mode="login" returnTo={returnTo} initialIdentity={identity} onIdentityChange={setIdentity} /> :
      <div className="login-card">
        <form method="post" aria-busy={!ready || busy} onSubmit={event => {
          event.preventDefault();
          void submit(ticket ? "accept" : challenge ? "verify" : "request");
        }}>
          {!challenge ? <div className={s.field}>
            <label htmlFor="identity">Электронная почта</label>
            <div className={s.control}>
              <Mail size={18} aria-hidden />
              <input id="identity" name="identity" type="email" autoComplete="email" required maxLength={200}
                placeholder="name@example.ru" autoCapitalize="none" spellCheck={false} readOnly={busy}
                value={identity} onChange={event => { setIdentity(event.target.value); countdown(0); setError(""); }} />
            </div>
            <small>Пришлём код для входа или регистрации.</small>
          </div> : <>
            <div className={s.address} role="status">
              {ticket ? "Создаём кабинет для " : "Отправили код на "}<strong>{identity}</strong>
              <button type="button" className={s.textButton} disabled={busy} onClick={reset}>Изменить почту</button>
            </div>
            {ticket ? <label className={s.consent}>
              <input type="checkbox" name="acceptedTerms" required />
              <span>Даю согласие на <a href="/privacy" target="_blank" rel="noopener noreferrer">обработку персональных данных</a>.</span>
            </label> : <div className={s.field}>
              <label htmlFor="login-code">Код из письма</label>
              <div className={s.control}>
                <input ref={codeField} id="login-code" className={s.digits} type="text" inputMode="numeric"
                  autoComplete="one-time-code" pattern="[0-9]{6}" placeholder="000000" required readOnly={busy}
                  value={code} onChange={event => {
                    const value = event.target.value.replace(/\D/g, "").slice(0, 6);
                    setCode(value);
                    setError("");
                    if (value.length === 6) void submit("verify", value);
                  }} />
              </div>
              <small>Код действует 10 минут. Нет письма? Загляните в «Спам».</small>
            </div>}
          </>}
          {error && <p className="login-error" role="alert">{error}</p>}
          <button type="submit" className="login-submit" disabled={!ready || busy || (!challenge && !!wait) || (!!challenge && !ticket && code.length < 6)}>
            {busy ? "Одну минуту…" : ticket ? "Создать кабинет" : challenge ? "Войти" : wait ? "Повторить через " + waiting : "Получить код"}
            <ArrowRight size={17} aria-hidden />
          </button>
          {challenge && !ticket && <button type="button" className={s.textButton} disabled={busy || !!wait}
            onClick={() => void submit("request")}>{wait ? "Новый код через " + waiting : "Отправить код ещё раз"}</button>}
        </form>
      </div>}
    {!challenge && yandex && <AuthProviderButtons redirectTo={returnTo ?? "/dashboard"} />}
    {!challenge && <button className={s.textButton} type="button" disabled={!ready || busy} onClick={() => {
      reset();
      setPassword(!password);
    }}>{password ? "Войти по коду из письма" : "Войти с паролем"}</button>}
  </div>;
}
