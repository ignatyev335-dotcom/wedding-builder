import { ArrowUpRight } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { DemoInvitation, type DemoOptions } from "./demo-invitation";
import { visibleTheme } from "@/features/admin/server/template-layout";
import { isFolkCollectionTheme, selectableEditorialThemes } from "@/features/onboarding/lib/editorial-themes";
import styles from "./page.module.css";
import { FolkMusicSamples } from "./folk-music-samples";

type Props = { params: Promise<{ theme: string }>; searchParams: Promise<DemoOptions> };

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
