import { ArrowLeft, ArrowUpRight } from "lucide-react";
import type { CSSProperties } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { DemoInvitation } from "./demo-invitation";
import { visibleTheme } from "@/features/admin/server/template-layout";
import { isFolkCollectionTheme, isPhotoTheme, selectableEditorialThemes } from "@/features/onboarding/lib/editorial-themes";
import styles from "./page.module.css";
import { FolkMusicSamples } from "./folk-music-samples";

type Props = { params: Promise<{ theme: string }>; searchParams: Promise<{ cover?: string|string[] }> };

export function generateStaticParams() {
  return selectableEditorialThemes.map(({ slug }) => ({ theme: slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const theme = await visibleTheme((await params).theme.replace(/^vowly-/, ""));
  if (!theme) return { robots: { index: false } };
  const title = theme.slug === "more-na-dvoih"
    ? "Приглашение на свадьбу в морском стиле «Море на двоих» | Пара зовёт"
    : `Свадебное приглашение «${theme.name}» | Пара зовёт`;
  const description = `${theme.note}. Посмотрите пример приглашения «${theme.name}» и создайте своё с фотографией, программой дня и анкетой для гостей.`;
  const url = "https://parazovet.ru/demo/" + theme.slug;
  return { title, description, alternates: { canonical: url }, openGraph: { title, description, url, locale: "ru_RU" } };
}

export default async function EditorialDemoPage({ params, searchParams }: Props) {
  const theme = await visibleTheme((await params).theme.replace(/^vowly-/, ""));
  if (!theme) notFound();
  const folk = isFolkCollectionTheme(theme.code);

  return (
    <div data-folk-demo={folk ? "" : undefined}>
      <header className={folk ? `${styles.bar} ${styles.folkBar}` : styles.bar} style={{ "--demo-ink": theme.color } as CSSProperties}>
        <Link href="/#templates" className={styles.back}><ArrowLeft size={16} aria-hidden="true" /> На главную</Link>
        <span className={styles.note}>Пример · {theme.name} · {theme.code === "WHISPER" || theme.slug === "svadebnaya-vecherinka" || theme.slug === "mayskaya-siren" || theme.slug === "golubaya-gortenziya" || theme.slug === "siniy-chas" || theme.slug === "barhatny-sezon" || theme.slug === "sladko" || theme.slug === "na-povtore" || theme.slug === "svet" || theme.slug === "eshche-kadr" ? "С фото или без" : isPhotoTheme(theme.code) ? "С вашим фото" : "Без портрета"}</span>
        <a href={`/create?theme=${theme.slug}`} className={styles.use}>
          Создать своё <ArrowUpRight size={16} aria-hidden="true" />
        </a>
      </header>
      {theme.code === "WHISPER" && <nav className={styles.whisperChoices} aria-label="Обложки Минимализм">
        <Link href="/demo/minimal-whisper/plain">Без фото</Link>
        <Link aria-current="page" href="/demo/minimal-whisper">Большое фото</Link>
        <Link href="/demo/minimal-whisper/frame">Фото в арке</Link>
      </nav>}
      <DemoInvitation theme={theme} coverOptions={searchParams}/>
      {folk && <aside className={styles.folkCustomize} data-folk-customize="" aria-labelledby="folk-customize-title">
        <div>
          <h2 id="folk-customize-title">{theme.name}</h2>
          <p>Шаблон из архива. Ранее созданные приглашения можно редактировать в личном кабинете.</p>
        </div>
        <div className={styles.folkActions}>
          {theme.code === "FOLK" && <Link href="/demo/red-window/after-wedding" className={styles.after}>Как выглядит после свадьбы <ArrowUpRight size={15} aria-hidden="true" /></Link>}
          <Link href="/#templates" className={styles.after}>Другие шаблоны <ArrowUpRight size={15} aria-hidden="true" /></Link>
        </div>
      </aside>}
      {folk && <FolkMusicSamples/>}
      {theme.code === "VILLA_TOSCANA" && <aside className={styles.villaCustomize} aria-label="Демонстрационные варианты Villa Toscana">
        <div><h2>Письмо из Тосканы</h2><p>Шаблон из архива. Ранее созданные приглашения можно редактировать в личном кабинете.</p></div>
        <div className={styles.folkActions}>
          <Link href="/#templates" className={styles.use}>Другие шаблоны <ArrowUpRight size={16} aria-hidden="true"/></Link>
          <Link href="/demo/villa-toscana/after-wedding" className={styles.after}>Как выглядит после свадьбы <ArrowUpRight size={15} aria-hidden="true"/></Link>
        </div>
      </aside>}
    </div>
  );
}
