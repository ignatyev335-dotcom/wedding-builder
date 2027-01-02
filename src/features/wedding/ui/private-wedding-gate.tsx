"use client";

import { LockKeyhole } from "lucide-react";
import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";

import type { ThemeCode } from "@/entities/wedding/model";

const messages = {
  mismatch: "Код не подошёл. Сверьте цифры и попробуйте ещё раз.",
  later: "Слишком много попыток. Попробуйте позже.",
  network: "Проверьте соединение и попробуйте ещё раз.",
  unavailable: "Сейчас не удалось проверить код. Попробуйте чуть позже.",
};

export function PrivateWeddingGate({
  slug, theme, pinLength = 4, crew = false,
}: {
  slug: string;
  theme: ThemeCode;
  pinLength?: 4 | 6;
  crew?: boolean;
}) {
  const router = useRouter();
  const field = useRef<HTMLInputElement>(null);
  const [pin, setPin] = useState("");
  const [error, setError] = useState<keyof typeof messages | null>(null);
  const [isChecking, setIsChecking] = useState(false);
  const [opening, transition] = useTransition();
  const busy = isChecking || opening;

  async function unlock(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || pin.length !== pinLength) return;
    setIsChecking(true);
    setError(null);
    try {
      const response = await fetch(`/api/wedding/${encodeURIComponent(slug)}/unlock`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pin }),
      });
      if (response.status === 401) {
        setError("mismatch");
        field.current?.focus();
        field.current?.select();
      } else if (response.status === 429) {
        setError("later");
      } else if (response.ok && (await response.json().catch(() => null))?.unlocked === true) {
        transition(() => router.refresh());
      } else {
        setError("unavailable");
      }
    } catch {
      setError("network");
    } finally {
      setIsChecking(false);
    }
  }

  return (
    <main className={`private-wedding-gate gate-theme-${theme.toLowerCase()}`}>
      <form method="post" onSubmit={unlock} aria-labelledby="gate-title" aria-busy={busy}>
        <span aria-hidden="true"><LockKeyhole size={21} strokeWidth={1.6} /></span>
        <h1 id="gate-title">{crew ? "План команды" : "Приглашение на свадьбу"}</h1>
        <p id="gate-hint">
          {crew ? "Для доступа к задачам введите код от организатора." :
            "Введите код, который вам прислали молодожёны."}
        </p>
        <label>
          <span>PIN-код <i aria-hidden="true">{pinLength === 4 ? "4 цифры" : "6 цифр"}</i></span>
          <input
            ref={field}
            required
            inputMode="numeric"
            autoComplete="off"
            pattern={`[0-9]{${pinLength}}`}
            maxLength={pinLength}
            value={pin}
            readOnly={busy}
            aria-describedby={error ? "gate-hint gate-error" : "gate-hint"}
            aria-invalid={error === "mismatch"}
            placeholder={"•".repeat(pinLength)}
            onChange={event => {
              setError(null);
              setPin(event.currentTarget.value.replace(/\D/g, "").slice(0, pinLength));
            }}
          />
        </label>
        <button type="submit" disabled={pin.length !== pinLength || busy}>
          {isChecking ? "Проверяем…" : opening ? "Открываем…" : crew ? "Открыть план" : "Открыть приглашение"}
        </button>
        {error && <strong role="alert" id="gate-error">{messages[error]}</strong>}
        <small>{crew ? "Нет кода? Напишите организатору." : "Нет кода? Попросите его у пары."}</small>
      </form>
    </main>
  );
}
