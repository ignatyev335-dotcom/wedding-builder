"use client";

import { ArchiveRestore, Loader2, Power, Trash2 } from "lucide-react";
import { useState } from "react";

export function SiteAdminActions({
  siteId, couple, onPending,
  isArchived,
  onStatusChange,
  onRemove,
}: {
  onPending: (saving: boolean) => void;
  siteId: string;
  couple: string;
  isArchived: boolean;
  onStatusChange: (siteId: string, status: "DRAFT" | "ARCHIVED") => void;
  onRemove: (siteId: string) => void;
}) {
  const [isLoading, setIsLoading] = useState(false);
  const [message, setMessage] = useState("");

  const updateStatus = async () => {
    if (!window.confirm(isArchived
      ? "Вернуть «" + couple + "» в черновики? Гости не увидят приглашение до повторной публикации."
      : "Убрать «" + couple + "» в архив? Ссылка перестанет открываться у гостей. Ответы сохранятся.")) return;
    onPending(true);
    setIsLoading(true);
    setMessage("");
    try {
      const response = await fetch(`/api/admin/sites/${siteId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ active: isArchived }),
      });
      const result = (await response.json()) as {
        status?: "DRAFT" | "ARCHIVED";
        error?: string;
      };
      if (!response.ok || !result.status) {
        throw new Error(result.error || "Не удалось изменить статус.");
      }
      onStatusChange(siteId, result.status);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Не удалось изменить статус.");
    } finally {
      onPending(false);
      setIsLoading(false);
    }
  };

  const remove = async () => {
    if (!window.confirm("Удалить приглашение «" + couple + "» вместе с ответами гостей? Это действие нельзя отменить.")) {
      return;
    }
    onPending(true);
    setIsLoading(true);
    setMessage("");
    try {
      const response = await fetch(`/api/admin/sites/${siteId}`, {
        method: "DELETE",
      });
      const result = (await response.json().catch(() => ({}))) as {
        error?: string;
      };
      if (!response.ok) {
        throw new Error(result.error || "Не удалось удалить сайт.");
      }
      onRemove(siteId);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Не удалось удалить сайт.");
    } finally {
      onPending(false);
      setIsLoading(false);
    }
  };

  return (
    <div>
      <button type="button" disabled={isLoading} onClick={() => void updateStatus()}>
        {isLoading ? (
          <Loader2 className="animate-spin" size={14} />
        ) : isArchived ? (
          <ArchiveRestore size={14} />
        ) : (
          <Power size={14} />
        )}
        {isArchived ? "В черновики" : "В архив"}
      </button>
      {isArchived && <button className="is-danger" type="button" disabled={isLoading} onClick={() => void remove()}>
        {isLoading ? <Loader2 className="animate-spin" size={14} /> : <Trash2 size={14} />}
        Удалить
      </button>}
      {message && <small role="alert" className="text-red-600">{message}</small>}
    </div>
  );
}
