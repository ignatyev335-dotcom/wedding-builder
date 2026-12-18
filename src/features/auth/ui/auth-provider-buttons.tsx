"use client";

import { signIn } from "next-auth/react";
import { useState } from "react";

export function AuthProviderButtons({ redirectTo }: { redirectTo: string }) {
  const [pending, setPending] = useState(false);
  const [failed, setFailed] = useState(false);
  async function begin() {
    setPending(true);
    setFailed(false);
    try {
      await signIn("yandex", { redirectTo });
    } catch {
      setPending(false);
      setFailed(true);
    }
  }
  return <section className="auth-provider-section">
    <div className="auth-divider"><span>или</span></div>
    <div className="auth-provider-buttons">
      <button className="auth-provider-button yandex" type="button" disabled={pending} onClick={begin}>
        <span aria-hidden="true">Я</span>
        <i>{pending ? "Переходим в Яндекс…" : "Продолжить с Яндекс ID"}</i>
      </button>
    </div>
    {failed && <p role="alert" className="login-error">Яндекс ID не ответил. Попробуйте ещё раз.</p>}
  </section>;
}
