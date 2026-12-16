import { ArrowLeft, ArrowUpRight } from "lucide-react";
import type { CSSProperties } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { PublicInvitation } from "@/features/constructor/ui/public-invitation";
import { makeEditorialDemo } from "@/features/onboarding/lib/editorial-demo";
import { editorialThemes, getEditorialTheme, isFolkCollectionTheme, isPhotoTheme } from "@/features/onboarding/lib/editorial-themes";
import styles from "./page.module.css";
import { FolkMusicSamples } from "./folk-music-samples";

type Props = { params: Promise<{ theme: string }> };

export function generateStaticParams() {
  return editorialThemes.map(({ slug }) => ({ theme: slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const theme = getEditorialTheme((await params).theme.replace(/^vowly-/, ""));
  return { title: theme ? `${theme.name} — пример приглашения | Vowly` : "Примеры приглашений | Vowly" };
}

export default async function EditorialDemoPage({ params }: Props) {
  const theme = getEditorialTheme((await params).theme.replace(/^vowly-/, ""));
  if (!theme) notFound();
  const folk = isFolkCollectionTheme(theme.code);

  return (
    <div className={isPhotoTheme(theme.code) && !folk && theme.code !== "WHISPER" && theme.code !== "VILLA_TOSCANA" ? styles.photoDemo : undefined} data-folk-demo={folk ? "" : undefined}>
      <header className={folk ? `${styles.bar} ${styles.folkBar}` : styles.bar} style={{ "--demo-ink": theme.color } as CSSProperties}>
        <Link href="/#templates" className={styles.back}><ArrowLeft size={16} aria-hidden="true" /> К шаблонам</Link>
        <span className={styles.note}>Пример · {theme.name} · {theme.code === "WHISPER" || theme.code === "VILLA_TOSCANA" ? "С фото или без" : isPhotoTheme(theme.code) ? "С вашим фото" : "Без портрета"}</span>
        <Link href={`/create?theme=${theme.slug}`} className={styles.use}>Выбрать стиль <ArrowUpRight size={16} aria-hidden="true" /></Link>
      </header>
      {theme.code === "WHISPER" && <nav className={styles.whisperChoices} aria-label="Обложки Minimal Whisper">
        <Link aria-current="page" href="/demo/minimal-whisper">Без фото</Link>
        <Link href="/demo/minimal-whisper/photo">Большое фото</Link>
        <Link href="/demo/minimal-whisper/frame">Фото в арке</Link>
      </nav>}
      <PublicInvitation initialData={makeEditorialDemo(theme)} personalizedGuest={null} />
      {folk && <aside className={styles.folkCustomize} data-folk-customize="" aria-labelledby="folk-customize-title">
        <div>
          <h2 id="folk-customize-title">Добавьте своё фото</h2>
          <p>Укажите имена и дату, загрузите снимок и напишите приглашение. Палитра, календарь и таймер уже подобраны под этот шаблон.</p>
        </div>
        <div className={styles.folkActions}>
          <Link href={`/create?theme=${theme.slug}`} className={styles.use}>Создать своё приглашение <ArrowUpRight size={16} aria-hidden="true" /></Link>
          {theme.code === "FOLK" && <Link href="/demo/red-window/after-wedding" className={styles.after}>Как выглядит после свадьбы <ArrowUpRight size={15} aria-hidden="true" /></Link>}
          <Link href="/#templates" className={styles.after}>Другие шаблоны <ArrowUpRight size={15} aria-hidden="true" /></Link>
        </div>
      </aside>}
      {folk && <FolkMusicSamples/>}
      {theme.code === "VILLA_TOSCANA" && <aside className={styles.folkCustomize} aria-label="Демонстрационные варианты Villa Toscana">
        <div><h2>Письмо из Тосканы</h2><p>В примере в каменной арке открыт вид на Тоскану. В своём приглашении можно загрузить портрет.</p></div>
        <div className={styles.folkActions}>
          <Link href="/create?theme=villa-toscana" className={styles.use}>Создать своё приглашение <ArrowUpRight size={16} aria-hidden="true"/></Link>
          <Link href="/demo/villa-toscana/after-wedding" className={styles.after}>Как выглядит после свадьбы <ArrowUpRight size={15} aria-hidden="true"/></Link>
        </div>
      </aside>}
    </div>
  );
}
