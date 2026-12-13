"use client";

import { ArrowRight, Lock, Mail } from "lucide-react";
import { useState, useSyncExternalStore } from "react";

import { AuthProviderButtons } from "@/features/auth/ui/auth-provider-buttons";

type PasswordAuthResponse = {
  redirectTo?: string;
  error?: string;
};

const subscribe = () => () => {};

export function LoginForm({ returnTo = null, yandexAvailable = false }: {
  returnTo?: string | null;
  yandexAvailable?: boolean;
}) {
  const ready = useSyncExternalStore(subscribe, () => true, () => false);
  const [identity, setIdentity] = useState("");
  const [password, setPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");

  const submitPasswordAuth = async (event: React.FormEvent) => {
    event.preventDefault();
    setIsLoading(true);
    setError("");

    try {
      const response = await fetch("/api/auth/password", {
        method: "POST",
        headers: { "Content-Type": "application/json; charset=utf-8" },
        body: JSON.stringify({ identity, password, mode: "login" }),
      });
      const payload = (await response.json()) as PasswordAuthResponse;

      if (!response.ok) {
        throw new Error(payload.error || "Не удалось войти.");
      }

      window.location.assign(returnTo ?? (payload.redirectTo?.startsWith("/admin/") ? payload.redirectTo : "/dashboard"));
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "Не удалось войти. Попробуйте еще раз.",
      );
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="login-card">
      <form method="post" onSubmit={submitPasswordAuth}>
        <label>
          <span>Почта или телефон</span>
          <div>
            <Mail size={17} />
            <input
              required
              type="text"
              autoComplete="username"
              autoCapitalize="none"
              spellCheck={false}
              value={identity}
              placeholder="hello@example.ru или +7 999 123-45-67"
              onChange={(event) => setIdentity(event.target.value)}
            />
          </div>
        </label>

        <label>
          <span>Пароль</span>
          <div>
            <Lock size={17} />
            <input
              required
              type="password"
              autoComplete="current-password"
              minLength={8}
              value={password}
              placeholder="Минимум 8 символов"
              onChange={(event) => setPassword(event.target.value)}
            />
          </div>
        </label>

        <button
          className="login-submit"
          type="submit"
          disabled={!ready || isLoading || password.length < 8}
        >
          {isLoading ? "Входим…" : "Войти в личный кабинет"}
          <ArrowRight size={17} />
        </button>
      </form>

      {error ? <p className="login-error" role="alert">{error}</p> : null}
      <AuthProviderButtons redirectTo={returnTo ?? "/dashboard"} yandexAvailable={yandexAvailable} />
      <p className="login-legal">
        Почта или телефон используются для входа в аккаунт.
      </p>
    </div>
  );
}
