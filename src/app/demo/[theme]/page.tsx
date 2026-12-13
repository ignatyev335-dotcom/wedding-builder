import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { PublicInvitation } from "@/features/constructor/ui/public-invitation";
import { makeEditorialDemo } from "@/features/onboarding/lib/editorial-demo";
import { editorialThemes, getEditorialTheme } from "@/features/onboarding/lib/editorial-themes";
import styles from "./page.module.css";

type Props = { params: Promise<{ theme: string }> };

export function generateStaticParams() {
  return editorialThemes.map(({ slug }) => ({ theme: slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const theme = getEditorialTheme((await params).theme);
  return { title: theme ? `${theme.name} — пример приглашения | Vowly` : "Примеры приглашений | Vowly" };
}

export default async function EditorialDemoPage({ params }: Props) {
  const theme = getEditorialTheme((await params).theme);
  if (!theme) notFound();

  return (
    <>
      <header className={styles.bar}>
        <Link href="/#templates" className={styles.back}>← К шаблонам</Link>
        <span className={styles.note}>Пример · {theme.name}</span>
        <Link href={`/create?theme=${theme.slug}`} className={styles.use}>Выбрать стиль</Link>
      </header>
      <PublicInvitation initialData={makeEditorialDemo(theme)} personalizedGuest={null} />
    </>
  );
}
