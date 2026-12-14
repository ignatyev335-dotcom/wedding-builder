import { ArrowLeft, ArrowUpRight } from "lucide-react";
import type { CSSProperties } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { PublicInvitation } from "@/features/constructor/ui/public-invitation";
import { makeEditorialDemo } from "@/features/onboarding/lib/editorial-demo";
import { editorialThemes, getEditorialTheme, isPhotoTheme } from "@/features/onboarding/lib/editorial-themes";
import styles from "./page.module.css";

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

  return (
    <div className={isPhotoTheme(theme.code) && theme.code !== "FOLK" ? styles.photoDemo : undefined}>
      <header className={styles.bar} style={{ "--demo-ink": theme.color } as CSSProperties}>
        <Link href="/#templates" className={styles.back}><ArrowLeft size={16} aria-hidden="true" /> К шаблонам</Link>
        <span className={styles.note}>Пример · {theme.name} · {isPhotoTheme(theme.code) ? "С вашим фото" : "Без портрета"}</span>
        <Link href={`/create?theme=${theme.slug}`} className={styles.use}>Выбрать стиль <ArrowUpRight size={16} aria-hidden="true" /></Link>
      </header>
      <PublicInvitation initialData={makeEditorialDemo(theme)} personalizedGuest={null} />
      {theme.code === "FOLK" && <aside className={styles.folkCustomize} data-folk-customize="" aria-labelledby="folk-customize-title">
        <div>
          <h2 id="folk-customize-title">Настройте под себя</h2>
          <p>Оставьте резное окно и поменяйте то, что хочется: шрифт имён, расположение текста, календарь и таймер. Их можно выбирать независимо друг от друга.</p>
        </div>
        <div className={styles.folkActions}>
          <Link href={`/create?theme=${theme.slug}`} className={styles.use}>Создать своё приглашение <ArrowUpRight size={16} aria-hidden="true" /></Link>
          <Link href="/demo/red-window/after-wedding" className={styles.after}>Как выглядит после свадьбы <ArrowUpRight size={15} aria-hidden="true" /></Link>
        </div>
      </aside>}
    </div>
  );
}
