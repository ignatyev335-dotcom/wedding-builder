"use client";

import { useState } from "react";

export function CrewLink({ path }: { path: string }) {
  const [message, setMessage] = useState("");
  async function copy() {
    try {
      await navigator.clipboard.writeText(new URL(path, window.location.origin).href);
      setMessage("Ссылка скопирована.");
    } catch {
      setMessage("Откройте ссылку и скопируйте адрес вручную.");
    }
  }

  return (
    <aside>
      <p>План ниже показывает черновик. По ссылке команда увидит только опубликованную версию.</p>
      <p>
        <a href={path} target="_blank" rel="noreferrer">Проверить ссылку для команды</a>
        {" · "}
        <button type="button" onClick={copy}>Скопировать ссылку</button>
      </p>
      <small role="status">{message}</small>
    </aside>
  );
}
