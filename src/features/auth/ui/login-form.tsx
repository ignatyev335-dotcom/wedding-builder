"use client";

import { ArrowRight, Eye, EyeOff, Lock, Mail } from "lucide-react";
import { useState } from "react";

import { useHydrated } from "@/lib/use-hydrated";
import { AuthProviderButtons } from "@/features/auth/ui/auth-provider-buttons";
import styles from "@/app/login/studio-login.module.css";

type PasswordAuthResponse = {
  redirectTo?: string;
  error?: string;
};

export function LoginForm({ mode, returnTo = null, yandexAvailable = false, initialIdentity, onIdentityChange }: {
  mode: "login" | "register";
  returnTo?: string | null;
  yandexAvailable?: boolean;
  initialIdentity?: string;
  onIdentityChange?: (email: string) => void;
}) {
  const ready = useHydrated();
  const register = mode === "register";
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");

  const submitPasswordAuth = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isLoading) return;
    const fields = new FormData(event.currentTarget);
    const identity = String(fields.get("identity") ?? "").trim();
    const password = String(fields.get("password") ?? "");
    if (register && !fields.has("acceptedTerms")) {
      setError("Для регистрации нужно принять условия.");
      return;
    }
    setIsLoading(true);
    setError("");

    try {
      const response = await fetch("/api/auth/password", {
        method: "POST",
        headers: { "Content-Type": "application/json; charset=utf-8" },
        body: JSON.stringify(register ? { mode, identity, password, acceptedTerms: true } : { mode, identity, password }),
      });
      const payload = (await response.json()) as PasswordAuthResponse;

      if (!response.ok || payload.error) {
        setError(payload.error || (register ? "Не удалось создать аккаунт." : "Не удалось войти."));
        setIsLoading(false);
        return;
      }

      window.location.assign(payload.redirectTo === "/admin/dashboard" ? payload.redirectTo : returnTo ?? "/dashboard");
    } catch {
      setError("Не удалось связаться с «Пара зовёт». Попробуйте ещё раз.");
      setIsLoading(false);
    }
  };

  return (
    <div className="login-card">
      <form method="post" onSubmit={submitPasswordAuth} aria-busy={isLoading}>
        <div className={styles.field}>
          <label htmlFor="identity">Электронная почта</label>
          <div className={styles.control}>
            <Mail size={18} aria-hidden="true" />
            <input
              id="identity"
              name="identity"
              required
              type="email"
              inputMode="email"
              defaultValue={initialIdentity}
              onChange={event => onIdentityChange?.(event.currentTarget.value)}
              maxLength={200}
              autoComplete={register ? "email" : "username"}
              autoCapitalize="none"
              spellCheck={false}
              placeholder="name@example.ru"
            />
          </div>
        </div>

        <div className={styles.field}>
          <label htmlFor="password">{register ? "Придумайте пароль" : "Пароль"}</label>
          <div className={styles.control}>
            <Lock size={18} aria-hidden="true" />
            <input
              id="password"
              name="password"
              required
              type={showPassword ? "text" : "password"}
              autoComplete={register ? "new-password" : "current-password"}
              autoCapitalize="none"
              spellCheck={false}
              minLength={8}
              maxLength={200}
              aria-describedby={register ? "password-hint" : undefined}
            />
            <button type="button" className={styles.reveal} aria-controls="password"
              onClick={() => setShowPassword(value => !value)}>
              {showPassword ? <EyeOff size={19} aria-hidden="true" /> : <Eye size={19} aria-hidden="true" />}
              <span className="sr-only">{showPassword ? "Скрыть пароль" : "Показать пароль"}</span>
            </button>
          </div>
          {register && <small id="password-hint">От 8 до 200 символов</small>}
        </div>

        {register && (
          <label className={styles.consent}>
            <input type="checkbox" name="acceptedTerms" required />
            <span>
              Даю согласие на{" "}
              <a href="/privacy" target="_blank" rel="noopener noreferrer">обработку персональных данных</a>.
            </span>
          </label>
        )}
        {error && <p className="login-error" role="alert">{error}</p>}
        <button className="login-submit" type="submit" disabled={!ready || isLoading}>
          {register ? (isLoading ? "Создаём аккаунт…" : "Создать аккаунт") : (isLoading ? "Входим…" : "Войти в личный кабинет")}
          <ArrowRight size={17} aria-hidden="true" />
        </button>
      </form>

      {yandexAvailable && <AuthProviderButtons redirectTo={returnTo ?? "/dashboard"} />}
    </div>
  );
}
