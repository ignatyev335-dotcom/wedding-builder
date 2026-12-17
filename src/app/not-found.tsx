import Link from "next/link";

export default function NotFound() {
  return (
    <main style={{ display: "grid", placeItems: "center", padding: "32px", minHeight: "100svh", background: "var(--vowly-brand-linen)", color: "var(--vowly-brand-ink)", hyphens:"none" }}>
      <section style={{ width: "min(100%, 560px)", textAlign: "center", fontFamily: "var(--studio-sans)" }}>
        <Link href="/" style={{ font: "2.35rem Georgia,serif", letterSpacing: "-.07em" }}>пара зовёт.</Link>
        <p style={{ margin: "2rem 0 1rem", color: "var(--vowly-brand-muted)", fontSize: ".8rem", letterSpacing: ".15em" }}>404 / ПАРА ЗОВЁТ</p>
        <h1 style={{ font: "clamp(2rem,4vw,3rem)/1.15 var(--studio-display)" }}>Страница не найдена</h1>
        <p style={{ margin: "1.1rem 0 1.65rem", lineHeight: 1.55 }}>Если вы открывали приглашение, попросите организатора прислать актуальную ссылку.</p>
        <Link href="/" style={{ display: "inline-flex", alignItems: "center", background: "var(--vowly-brand-olive)", color: "white", padding: "12px 20px", minHeight: 44, borderRadius:12 }}>На главную Пара зовёт</Link>
      </section>
    </main>
  );
}
