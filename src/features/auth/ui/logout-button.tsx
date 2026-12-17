"use client";

import { useRouter } from "next/navigation";
import { LogOut } from "lucide-react";

export function LogoutButton() {
  const router = useRouter();
  return (
    <button
      className="logout-button"
      type="button"
      onClick={async () => {
        const response = await fetch("/api/auth/logout", { method: "POST" });
        if (response.ok) {
          router.replace("/");
          router.refresh();
        }
      }}
    >
      <LogOut size={15} />
      Выйти
    </button>
  );
}
