import { ArrowLeft, ArrowUpRight } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { PublicInvitation } from "@/features/constructor/ui/public-invitation";
import { makeEditorialDemo } from "@/features/onboarding/lib/editorial-demo";
import { getEditorialTheme } from "@/features/onboarding/lib/editorial-themes";
import styles from "../page.module.css";

export const dynamicParams = false;
export const metadata: Metadata = {
  title: "Красное окно после свадьбы | Vowly",
  robots: { index: false, follow: true },
};
export function generateStaticParams() {
  return [{ theme: "red-window" }];
}

export default async function AfterWeddingDemo({params}: {params: Promise<{theme: string}>}) {
  const { theme } = await params;
  if (theme !== "red-window") notFound();
  const folk = getEditorialTheme(theme);
  if (!folk) notFound();
  const data = makeEditorialDemo(folk);
  return (
    <>
      <header className={`${styles.bar} ${styles.folkBar}`}>
        <Link href="/demo/red-window" className={styles.back}><ArrowLeft size={16} aria-hidden="true"/> До свадьбы</Link>
        <span className={styles.note}>Пример · Красное окно · После свадьбы</span>
        <Link href="/create?theme=red-window" className={styles.use}>Выбрать стиль <ArrowUpRight size={16} aria-hidden="true"/></Link>
      </header>
      <PublicInvitation personalizedGuest={null} initialData={{
        ...data,
        siteId: "demo-folk-after",
        postWeddingMode: true,
        postWeddingHeroImage: data.coverPhoto,
        postWeddingThankYouText: "Спасибо, что были рядом: за ваши объятия, танцы и истории за большим столом. Оставили здесь кадры, к которым хочется возвращаться.",
      }} />
    </>
  );
}
