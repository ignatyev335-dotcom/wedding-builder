import Link from "next/link";
import { notFound } from "next/navigation";

import { PublicInvitation } from "@/features/constructor/ui/public-invitation";
import { makeEditorialDemo } from "@/features/onboarding/lib/editorial-demo";
import { getEditorialTheme, selectableEditorialThemes } from "@/features/onboarding/lib/editorial-themes";
import styles from "../../[theme]/page.module.css";

const photo = "/vowly/whisper/portrait.webp";
export const metadata = { title: "Минимализм — фотообложки | Пара зовёт" };
const variants = ["photo", "frame", "plain", "after-wedding"];
export function generateStaticParams() { return variants.map(variant => ({ variant })); }

export default async function WhisperDemoVariant({ params }: { params: Promise<{ variant: string }> }) {
  const { variant } = await params;
  if (!variants.includes(variant)) notFound();
  const theme = getEditorialTheme("minimal-whisper");
  if (!theme || !selectableEditorialThemes.includes(theme)) notFound();
  const sample = makeEditorialDemo(theme);
  const image = variant === "plain" ? null : photo;
  return <>
    <header className={styles.bar}>
      <Link href="/#templates" className={styles.back}>К шаблонам</Link>
      <span className={styles.note}>Пример · Минимализм</span>
      <Link href="/create?theme=minimal-whisper" className={styles.use}>Выбрать стиль</Link>
    </header>
    <nav className={styles.whisperChoices} aria-label="Обложки Минимализм">
      <Link aria-current={variant === "plain" ? "page" : undefined} href="/demo/minimal-whisper/plain">Без фото</Link>
      <Link aria-current={variant === "photo" ? "page" : undefined} href="/demo/minimal-whisper/photo">Большое фото</Link>
      <Link aria-current={variant === "frame" ? "page" : undefined} href="/demo/minimal-whisper/frame">Фото в арке</Link>
    </nav>
    <PublicInvitation initialData={{ ...sample, heroImageDesktop: image, heroImageMobile: image,
      postWeddingMode: variant === "after-wedding", postWeddingThankYouText: "Наш день остался в фотографиях. Делимся ими с вами.",
      coverPhoto: image, coverLayout: variant === "frame" ? "BELOW" : undefined }} personalizedGuest={null}/>
  </>;
}
