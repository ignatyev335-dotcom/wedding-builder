import Link from "next/link";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Данные и настройки · Vowly" };

export default function DataPage() {
  const heading = { font: "clamp(1.5rem,3vw,2rem)/1.2 var(--studio-display)", marginTop: "1rem" };
  return (
    <main style={{ background: "var(--vowly-brand-linen)", color: "var(--vowly-brand-ink)", minHeight: "100svh", padding: "clamp(22px,6vw,82px)", fontFamily: "var(--studio-sans)", hyphens: "none" }}>
      <div style={{ maxWidth: 700, margin: "0 auto", display: "grid", gap: "1.1rem", lineHeight: 1.65 }}>
        <Link href="/" style={{ color: "var(--vowly-brand-olive-dark)" }}>← Vowly</Link>
        <h1 style={{ font: "clamp(2rem,4vw,3rem)/1.15 var(--studio-display)" }}>Данные в Vowly</h1>
        <p>Создать и опубликовать приглашение можно без аккаунта. Черновики и ответы гостей хранятся на сервере. До публикации приглашение видно только владельцу и администраторам сайта.</p>
        <p>После публикации данные приглашения по ссылке видят гости. Если нужен закрытый доступ, включите PIN в редакторе и передайте его гостям отдельно.</p>
        <p>Ответы гостя из анкеты получает организатор свадьбы. При переходе в календарь, на карту или во внешний сервис действуют правила этого сервиса.</p>
        <h2 style={heading}>Доступ без аккаунта</h2>
        <p>Без аккаунта редактировать приглашение можно только в этом браузере. Доступ подтверждает защищённый cookie сроком до года. Не удаляйте cookie и не используйте приватную вкладку: при потере сеанса восстановить гостевой доступ нельзя. На общем устройстве любой, кто пользуется этим же браузером, сможет открыть ваши проекты.</p>
        <h2 style={heading}>После входа в аккаунт</h2>
        <p>Если у вас уже есть аккаунт, при входе в него гостевые приглашения из этого браузера перейдут в ваш кабинет. Вы сможете редактировать их на других устройствах. Если вы включали уведомления в Telegram без аккаунта, после входа их нужно подключить заново.</p>
      </div>
    </main>
  );
}
