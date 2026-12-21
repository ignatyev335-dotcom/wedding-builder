import { ArrowLeft, ArrowUpRight } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";

import { PublicInvitation } from "@/features/constructor/ui/public-invitation";
import { makeEditorialDemo } from "@/features/onboarding/lib/editorial-demo";
import { getEditorialTheme, selectableEditorialThemes } from "@/features/onboarding/lib/editorial-themes";
import styles from "../page.module.css";

export const dynamicParams = false;
export async function generateMetadata({params}: {params: Promise<{theme: string}>}) {
  const { theme } = await params;
  return { title: `${getEditorialTheme(theme)?.name ?? "Приглашение"} после свадьбы | Пара зовёт`,
    robots: { index: false, follow: true } };
}
export function generateStaticParams() {
  return selectableEditorialThemes.map(({slug}) => ({theme:slug}));
}
export default async function AfterWeddingDemo({params}: {params: Promise<{theme: string}>}) {
  const { theme } = await params;
  const design = getEditorialTheme(theme);
  if (!design || !selectableEditorialThemes.includes(design)) notFound();
  const selectable = selectableEditorialThemes.includes(design);
  const data = makeEditorialDemo(design);
  return (
    <div className={styles.photoDemo}>
      <header className={`${styles.bar} ${theme === "red-window" ? styles.folkBar : ""}`}>
        <Link href={`/demo/${theme}`} className={styles.back}><ArrowLeft size={16} aria-hidden="true"/> До свадьбы</Link>
        <span className={styles.note}>Пример · {design.name} · После свадьбы</span>
        <Link href={selectable ? `/create?theme=${theme}` : "/#templates"} className={styles.use}>
          {selectable ? "Выбрать стиль" : "К шаблонам"} <ArrowUpRight size={16} aria-hidden="true"/>
        </Link>
      </header>
      <PublicInvitation personalizedGuest={null} initialData={{
        ...data,
        siteId: theme !== "red-window" ? "quiz-draft" : "demo-folk-after",
        postWeddingMode: true,
        postWeddingHeroImage: theme==="svet" ? "/invitations/svet/wedding.webp"
          : theme==="veter" ? "/invitations/wind/wedding.webp"
          : theme==="in-frame" ? "/vowly/landing/cover-2027.webp"
          : theme==="bumazhnaya-skazka" ? "/invitations/paper/wedding.webp" : theme==="zemlyanika" ? "/invitations/zemlyanika/table.webp"
          : theme==="vspyshka" ? "/invitations/flash/kiss.webp"
          : theme==="oranzhereya" ? "/invitations/orangerie/walk.webp"
          : theme==="more-na-dvoih" ? "/invitations/sea/kiss.webp"
          : theme==="limoni-amalfi" ? "/invitations/amalfi/lake.webp"
          : theme==="evening-fields" ? "/invitations/fields/lake.webp"
          : theme==="vecher-v-opere" ? "/invitations/opera/gallery.webp" : theme === "firebird" ? "/vowly/firebird/after.webp" : data.coverPhoto,
        postWeddingThankYouText: theme==="svet" ? "Всё ещё слышим, как вы поёте хором. Спасибо за этот вечер и за ваши объятия!"
          : theme==="veter" ? "Мы снова слушаем ваши пластинки и вспоминаем этот вечер." : theme === "bumazhnaya-skazka" ? "До сих пор находим в карманах лепестки. Спасибо за объятия на крыльце и танцы до утра! Марина и Лев" : theme === "firebird"
          ? "Теперь в нашей книге есть ваши рецепты, а в альбоме тот самый вечер. Спасибо за танцы до темноты и за каждое объятие!"
          : "Спасибо, что были рядом: за ваши объятия, танцы и истории за большим столом. Оставили здесь кадры, к которым хочется возвращаться.",
      }} />
    </div>
  );
}
