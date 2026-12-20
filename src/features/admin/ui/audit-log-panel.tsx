import { FileClock } from "lucide-react";

import s from "./workspace.module.css";

export type AdminAuditLogRow = {
  id: string;
  actorEmail: string | null;
  action: string;
  targetType: string;
  targetId: string | null;
  description: string;
  createdAt: string;
};

const oldActions = /^(?:user\.plan|promo(?:code)?\.|monetization\.|settings?\.|email_template\.|cms\.|track\.|theme\.|font\.|media\.)/i;
const sections: Record<string, string> = {
  Analytics: "Аналитика", Telegram: "Telegram", User: "Клиенты", WeddingSite: "Приглашения", InvitationTemplate: "Каталог", SystemSetting: "Тексты сервиса",
};

export function AuditLogPanel({ logs }: { logs: AdminAuditLogRow[] }) {
  return <section className={s.paper} aria-label="Записи журнала">
    {logs.length ? logs.map(log => {
      const earlier = oldActions.test(log.action) || /^(?:PromoCode|MonetizationFeature|EmailTemplate|PlatformContent)$/i.test(log.targetType);
      return <article className={s.auditRow} key={log.id}>
        <FileClock size={17} aria-hidden="true"/>
        <div className={s.ledgerLabel}>
          <strong>{earlier ? "Действие в прежней версии панели" : log.description || "Изменение в панели"}</strong>
          <small>{log.actorEmail ?? "Система"}{!earlier && sections[log.targetType] ? " · " + sections[log.targetType] : ""}</small>
        </div>
        <time>{log.createdAt}</time>
      </article>;
    }) : <p className={s.empty}>В журнале пока нет записей.</p>}
  </section>;
}
