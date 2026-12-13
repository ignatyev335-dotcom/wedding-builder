"use client";

import { LockKeyhole } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";

import type { ThemeCode } from "@/entities/wedding/model";

export function PrivateWeddingGate({
  slug,
  theme,
  pinLength = 4,
}: {
  slug: string;
  theme: ThemeCode;
  pinLength?: 4 | 6;
}) {
  const router = useRouter();
  const [pin, setPin] = useState("");
  const [error, setError] = useState("");
  const [isChecking, setIsChecking] = useState(false);

  const unlock = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsChecking(true);
    setError("");

    try {
      const response = await fetch(`/api/wedding/${encodeURIComponent(slug)}/unlock`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pin }),
      });
      const data = (await response.json()) as { error?: string };

      if (!response.ok) {
        throw new Error(data.error || "Не удалось проверить код.");
      }

      router.refresh();
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "Не удалось проверить код.",
      );
    } finally {
      setIsChecking(false);
    }
  };

  return (
    <main className={`private-wedding-gate gate-theme-${theme.toLowerCase()}`}>
      <form onSubmit={unlock}>
        <span><LockKeyhole size={19} /></span>
        <small>Закрытое приглашение</small>
        <h1>Этот праздник только для своих</h1>
        <p>Введите код из приглашения, чтобы открыть сайт.</p>
        <label>
          <span>PIN-код</span>
          <input
            required
            inputMode="numeric"
            pattern={`[0-9]{${pinLength}}`}
            maxLength={pinLength}
            value={pin}
            placeholder={"•".repeat(pinLength)}
            onChange={(event) =>
              setPin(event.target.value.replace(/\D/g, "").slice(0, pinLength))
            }
          />
        </label>
        <button type="submit" disabled={pin.length !== pinLength || isChecking}>
          {isChecking ? "Проверяем..." : "Открыть приглашение"}
        </button>
        {error && <strong role="alert">{error}</strong>}
      </form>
    </main>
  );
}
