"use client";

import { LogOut } from "lucide-react";
import { signOut } from "next-auth/react";
import { useRouter } from "next/navigation";
import { useState } from "react";

import s from "./workspace.module.css";

export function AdminLogoutButton() {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState(false);
  async function leave() {
    setPending(true);
    setError(false);
    try {
      const response = await fetch("/api/admin/logout", { method: "POST" });
      if (!response.ok) throw new Error("Sign-out failed");
      await signOut({ redirect: false }).catch(() => undefined);
      router.replace("/admin");
      router.refresh();
    } catch {
      setError(true);
      setPending(false);
    }
  }
  return <div className={s.logoutWrap}>
    <button className={s.logout} type="button" disabled={pending} onClick={() => void leave()}>
      <LogOut size={15} aria-hidden="true"/> {pending ? "Выходим…" : "Выйти"}
    </button>
    {error && <span role="alert">Не удалось выйти</span>}
  </div>;
}
