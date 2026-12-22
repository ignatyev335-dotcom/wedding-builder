import { ArrowLeft, ArrowUpRight } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";

import { DemoInvitation } from "../demo-invitation";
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
  return (
    <div className={styles.photoDemo}>
      <header className={`${styles.bar} ${theme === "red-window" ? styles.folkBar : ""}`}>
        <Link href={`/demo/${theme}`} className={styles.back}><ArrowLeft size={16} aria-hidden="true"/> До свадьбы</Link>
        <span className={styles.note}>Пример · {design.name} · После свадьбы</span>
        <Link href={selectable ? `/create?theme=${theme}` : "/#templates"} className={styles.use}>
          {selectable ? "Выбрать стиль" : "К шаблонам"} <ArrowUpRight size={16} aria-hidden="true"/>
        </Link>
      </header>
      <DemoInvitation theme={design} after/>
    </div>
  );
}
