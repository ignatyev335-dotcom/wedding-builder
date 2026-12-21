"use client";

import { ArrowRight, Eye, EyeOff } from "lucide-react";
import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";
import { useState, useSyncExternalStore, type FormEvent } from "react";

import s from "./workspace.module.css";

// Both login paths require their client handlers before the first submission.
const idle = () => () => {};
function useLoginReady() {
  return useSyncExternalStore(idle, () => true, () => false);
}

export function YandexAdminLogin() {
  const ready = useLoginReady();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState(false);
  async function begin() {
    setPending(true);
    setError(false);
    try {
      await signIn("yandex", { redirectTo: "/admin/continue" });
    } catch {
      setError(true);
      setPending(false);
    }
  }
  return <div className={s.loginForm}>
    <button type="button" onClick={begin} disabled={!ready || pending}>
      {pending ? "Открываем Яндекс…" : "Войти с Яндекс ID"}<ArrowRight size={18} aria-hidden />
    </button>
    {error && <p className={s.loginError} role="alert">Не удалось открыть Яндекс. Повторите вход.</p>}
  </div>;
}

export function AdminLoginForm() {
  const ready = useLoginReady();
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const fields = new FormData(event.currentTarget);
    setPending(true);
    setError("");
    try {
      const response = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: fields.get("email"), password: fields.get("password") }),
      });
      if (response.status === 401) throw new Error("Проверьте почту и пароль администратора.");
      if (!response.ok) throw new Error("Не удалось войти. Попробуйте ещё раз.");
      router.replace("/admin/dashboard");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Не удалось войти.");
      setPending(false);
    }
  }

  return (
    <form className={s.loginForm} method="post" onSubmit={submit} aria-busy={pending}>
      <label>Почта администратора
        <input type="email" name="email" autoComplete="username" autoCapitalize="none" spellCheck={false} required/>
      </label>
      <div className="grid gap-1.5">
        <label htmlFor="admin-password">Пароль</label>
        <div className="relative">
          <input id="admin-password" type={showPassword ? "text" : "password"} name="password"
            autoComplete="current-password" autoCapitalize="none" spellCheck={false} maxLength={200}
            style={{ paddingRight: 48 }} required/>
          <button type="button" aria-controls="admin-password" className="absolute right-0 top-0"
            style={{ width: 46, minHeight: 46, padding: 0, justifyContent: "center", background: "transparent", border: 0, color: "var(--green)" }}
            onClick={() => setShowPassword(value => !value)}>
            {showPassword ? <EyeOff size={19} aria-hidden="true"/> : <Eye size={19} aria-hidden="true"/>}
            <span className="sr-only">{showPassword ? "Скрыть пароль" : "Показать пароль"}</span>
          </button>
        </div>
      </div>
      {error && <p className={s.loginError} role="alert">{error}</p>}
      <button type="submit" disabled={!ready || pending}>
        {pending ? "Проверяем доступ…" : "Войти"}<ArrowRight size={18} aria-hidden="true"/>
      </button>
    </form>
  );
}
