import { SiteHeader } from "@/features/landing/site-header";
import Link from "next/link";

export default function NotFound() {
  return (
    <main style={{ paddingInline:"var(--pz-gutter)", minHeight:"100svh", background:"var(--pz-bg)", color:"var(--pz-ink)", hyphens:"none" }}>
      <SiteHeader/>
      <section style={{ width: "min(100%, 560px)", margin:"clamp(52px,12vh,130px) auto", textAlign: "center", fontFamily: "var(--studio-sans)" }}>
        <p style={{ margin: "2rem 0 1rem", color: "var(--pz-muted)", fontSize: ".8rem", letterSpacing: ".15em" }}>404</p>
        <h1 style={{ font: "550 clamp(2rem,4vw,3rem)/1.15 var(--pz-sans)", letterSpacing:"-.05em" }}>Страница не найдена</h1>
        <p style={{ margin: "1.1rem 0 1.65rem", lineHeight: 1.55 }}>Если вы открывали приглашение, попросите организатора прислать актуальную ссылку.</p>
        <Link href="/" style={{ display: "inline-flex", alignItems: "center", background: "var(--pz-accent)", color: "white", padding: "12px 20px", minHeight: 44, borderRadius:12 }}>На главную Пара зовёт</Link>
      </section>
    </main>
  );
}
