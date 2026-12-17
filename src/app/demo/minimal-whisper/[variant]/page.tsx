import Link from "next/link";
import { notFound } from "next/navigation";

import { PublicInvitation } from "@/features/constructor/ui/public-invitation";
import { makeEditorialDemo } from "@/features/onboarding/lib/editorial-demo";
import { getEditorialTheme } from "@/features/onboarding/lib/editorial-themes";
import styles from "../../[theme]/page.module.css";

const photo = "/vowly/whisper/portrait.webp";
export const metadata = { title: "Minimal Whisper — фотообложки | Пара зовёт" };
export function generateStaticParams() { return [{ variant: "photo" }, { variant: "frame" }]; }

export default async function WhisperDemoVariant({ params }: { params: Promise<{ variant: string }> }) {
  const { variant } = await params;
  if (variant !== "frame" && variant !== "photo") notFound();
  const theme = getEditorialTheme("minimal-whisper");
  if (!theme) notFound();
  const sample = makeEditorialDemo(theme);
  return <>
    <header className={styles.bar}>
      <Link href="/#templates" className={styles.back}>К шаблонам</Link>
      <span className={styles.note}>Пример · Minimal Whisper</span>
      <Link href="/create?theme=minimal-whisper" className={styles.use}>Выбрать стиль</Link>
    </header>
    <nav className={styles.whisperChoices} aria-label="Обложки Minimal Whisper">
      <Link href="/demo/minimal-whisper">Без фото</Link>
      <Link aria-current={variant === "photo" ? "page" : undefined} href="/demo/minimal-whisper/photo">Большое фото</Link>
      <Link aria-current={variant === "frame" ? "page" : undefined} href="/demo/minimal-whisper/frame">Фото в арке</Link>
    </nav>
    <PublicInvitation initialData={{ ...sample, heroImageDesktop: photo, heroImageMobile: photo,
      coverPhoto: photo, coverLayout: variant === "frame" ? "BELOW" : undefined }} personalizedGuest={null}/>
  </>;
}
