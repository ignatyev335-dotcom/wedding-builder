"use client";

import { Loader2, Plus, Trash2 } from "lucide-react";
import { useState, type FormEvent } from "react";

import type { InvitationTemplateOption } from "@/entities/wedding/model";
import { isRetiredInvitationSample } from "@/entities/wedding/invitation-retired-samples";
import { CatalogCollection } from "./catalog-layout";
import s from "./catalog.module.css";

const styles = [
  { value: "classic", label: "Классический" },
  { value: "warm", label: "Тёплый" },
  { value: "modern", label: "Современный" },
  { value: "funny", label: "С юмором" },
  { value: "minimal", label: "Минимализм" },
] as const;

export function ContentCatalogPanel({ initialTemplates }: { initialTemplates: InvitationTemplateOption[] }) {
  const [templates, setTemplates] = useState(() => initialTemplates.filter(item => !isRetiredInvitationSample(item.content)));
  const [isSaving, setIsSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ text: string; error?: boolean }>();

  async function add(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSaving) return;
    const form = event.currentTarget;
    const data = Object.fromEntries(new FormData(form));
    if (typeof data.content === "string" && isRetiredInvitationSample(data.content)) {
      setNotice({ text: "Этот пример больше не показывается в конструкторе. Измените формулировку или добавьте свой текст.", error: true });
      return;
    }
    setIsSaving(true);
    setNotice(undefined);
    try {
      const response = await fetch("/api/admin/catalog/templates", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...data, isActive: true }),
      });
      const { template, error } = await response.json() as { template?: InvitationTemplateOption; error?: string };
      if (!response.ok || !template) throw new Error(error || "Не удалось добавить текст.");
      setTemplates(items => [template, ...items]);
      form.reset();
      setNotice({ text: "Текст добавлен в каталог." });
    } catch (error) {
      setNotice({ text: error instanceof Error ? error.message : "Не удалось добавить текст.", error: true });
    } finally {
      setIsSaving(false);
    }
  }

  async function remove(id: string) {
    if (deletingId || confirmId !== id) return;
    setDeletingId(id);
    setNotice(undefined);
    try {
      const response = await fetch("/api/admin/catalog/templates?id=" + encodeURIComponent(id), { method: "DELETE" });
      if (!response.ok) {
        const { error } = await response.json().catch(() => ({})) as { error?: string };
        throw new Error(error || "Не удалось удалить текст.");
      }
      setTemplates(items => items.filter(item => item.id !== id));
      setConfirmId(null);
      setNotice({ text: "Текст удалён из каталога." });
    } catch (error) {
      setNotice({ text: error instanceof Error ? error.message : "Не удалось удалить текст.", error: true });
    } finally {
      setDeletingId(null);
    }
  }

  return <CatalogCollection id="texts" title="Тексты приглашений"
    description="Добавляйте варианты, которые пары увидят в разделе «Готовые тексты».">
    <p role="status" className={s.notice} data-error={notice?.error || undefined}>{notice?.text}</p>
    <div className={s.columns}>
      <form className={s.editor} onSubmit={add}>
        <h3>Новый текст</h3>
        <label>Название<input name="title" minLength={2} maxLength={120} required /></label>
        <label>Стиль текста
          <select name="category" defaultValue="classic">
            {styles.map(({value, label}) => <option key={value} value={value}>{label}</option>)}
          </select>
        </label>
        <label>Текст приглашения
          <textarea name="content" rows={5} minLength={10} maxLength={3000} required aria-describedby="catalog-text-tip"/>
        </label>
        <small id="catalog-text-tip">Подстановка имён: {"{names}, {partnerOne}, {partnerTwo}."}</small>
        <button className={s.primary} type="submit" disabled={isSaving}>
          {isSaving ? <Loader2 className="animate-spin" size={16}/> : <Plus size={16} aria-hidden="true"/>}
          {isSaving ? "Сохраняем…" : "Добавить текст"}
        </button>
      </form>
      <section className={s.library} aria-label="Список готовых текстов">
        <h3>В каталоге <span>{templates.length}</span></h3>
        {templates.length === 0 && <p className={s.empty}>Готовых текстов пока нет.</p>}
        {templates.map(({ id, category, content, title }) => (
          <article className={s.entry} key={id}>
            <div className={s.entryHead}>
              <div><h4>{title}</h4>
                <span className={s.badge}>{styles.find(style => style.value === category)?.label ?? "Без стиля"}</span>
              </div>
              <button type="button" className={s.remove} aria-label={"Удалить " + title} title="Удалить из каталога"
                disabled={Boolean(deletingId) || confirmId === id} onClick={() => setConfirmId(id)}>
                <Trash2 size={16} aria-hidden="true"/>
              </button>
            </div>
            <p className={s.entryText}>{content}</p>
            {confirmId === id && <div className={s.confirm}>
              <p>Удалить текст из каталога?</p>
              <div className={s.actions}>
                <button type="button" className={s.danger} onClick={() => void remove(id)} disabled={Boolean(deletingId)}>
                  {deletingId === id ? "Удаляем…" : "Удалить"}
                </button>
                <button type="button" className={s.secondary} onClick={() => setConfirmId(null)} disabled={Boolean(deletingId)}>Отмена</button>
              </div>
            </div>}
          </article>
        ))}
      </section>
    </div>
  </CatalogCollection>;
}
