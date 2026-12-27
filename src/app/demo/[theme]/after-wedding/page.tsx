import { notFound } from "next/navigation";

import { DemoInvitation } from "../demo-invitation";
import { visibleTheme } from "@/features/admin/server/template-layout";
import { selectableEditorialThemes } from "@/features/onboarding/lib/editorial-themes";
import styles from "../page.module.css";

export async function generateMetadata({params}: {params: Promise<{theme: string}>}) {
  const { theme } = await params;
  return { title: `${(await visibleTheme(theme))?.name ?? "Приглашение"} после свадьбы | Пара зовёт`,
    robots: { index: false, follow: true } };
}
export function generateStaticParams() {
  return selectableEditorialThemes.map(({slug}) => ({theme:slug}));
}
export default async function AfterWeddingDemo({params}: {params: Promise<{theme: string}>}) {
  const { theme } = await params;
  const design = await visibleTheme(theme);
  if (!design) notFound();
  return (
    <div className={styles.photoDemo}>
      <DemoInvitation theme={design} after/>
    </div>
  );
}
