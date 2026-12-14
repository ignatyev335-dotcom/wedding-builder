"use client";

import { ArrowRight } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

import s from "./workspace.module.css";

export function AdminLoginForm() {
  const router = useRouter();
  const [pending, setPending] = useState(false);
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
      if (response.status === 401) throw new Error("Проверь почту и пароль администратора.");
      if (!response.ok) throw new Error("Не удалось войти. Попробуй ещё раз.");
      router.replace("/admin/dashboard");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Не удалось войти.");
      setPending(false);
    }
  }

  return (
    <form className={s.loginForm} onSubmit={submit}>
      <label>Почта администратора<input type="email" name="email" autoComplete="username" required/></label>
      <label>Пароль<input type="password" name="password" autoComplete="current-password" required/></label>
      {error && <p className={s.loginError} role="alert">{error}</p>}
      <button type="submit" disabled={pending}>
        {pending ? "Проверяем доступ…" : "Войти"}<ArrowRight size={18} aria-hidden="true"/>
      </button>
    </form>
  );
}
