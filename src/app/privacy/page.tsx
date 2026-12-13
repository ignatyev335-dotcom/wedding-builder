import Link from "next/link";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Данные и настройки · Vowly" };

export default function DataPage() {
  return (
    <main style={{ background: "#f6f0e5", color: "#2f1820", minHeight: "100svh", padding: "clamp(22px,6vw,82px)", fontFamily: "var(--studio-sans)" }}>
      <div style={{ maxWidth: 700, margin: "0 auto", display: "grid", gap: "1.1rem", lineHeight: 1.65 }}>
        <Link href="/" style={{ color: "#6b2738" }}>← Vowly</Link>
        <h1 style={{ font: "clamp(2rem,4vw,3rem)/1.15 var(--studio-display)" }}>Данные в Vowly</h1>
        <p>Почта или телефон помогают войти и открыть приглашения, которые вы создавали. До публикации черновик доступен только в кабинете и в личном предпросмотре.</p>
        <p>После публикации данные приглашения по ссылке видят гости. Если нужен закрытый доступ, включите PIN в редакторе и передайте его гостям отдельно.</p>
        <p>Ответы гостя из анкеты получает организатор свадьбы. При переходе в календарь, на карту или во внешний сервис действуют правила этого сервиса.</p>
        <p>Браузер сохраняет сеанс входа и локальные настройки. Если вы начали оформлять приглашение до входа, поля черновика могут временно оставаться на этом устройстве.</p>
      </div>
    </main>
  );
}
