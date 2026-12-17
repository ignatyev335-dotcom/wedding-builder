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
  return [{ theme: "red-window" }, {theme: "villa-toscana"}, {theme:"firebird"}];
}
export default async function AfterWeddingDemo({params}: {params: Promise<{theme: string}>}) {
  const { theme } = await params;
  if (theme !== "red-window" && theme !== "villa-toscana" && theme !== "firebird") notFound();
  const design = getEditorialTheme(theme);
  if (!design) notFound();
  const selectable = selectableEditorialThemes.includes(design);
  const data = makeEditorialDemo(design);
  return (
    <div className={theme === "firebird" ? styles.photoDemo : undefined}>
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
        postWeddingHeroImage: theme === "firebird" ? "/vowly/firebird/after.webp" : data.coverPhoto,
        postWeddingThankYouText: theme === "firebird"
          ? "Теперь в нашей книге есть ваши рецепты, а в альбоме тот самый вечер. Спасибо за танцы до темноты и за каждое объятие!"
          : "Спасибо, что были рядом: за ваши объятия, танцы и истории за большим столом. Оставили здесь кадры, к которым хочется возвращаться.",
      }} />
    </div>
  );
}
