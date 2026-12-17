import type { Metadata } from "next";
import { Landing } from "@/features/landing/landing";
import { defaultProductVisualConfig, getProductVisualConfig } from "@/features/platform-visual/config";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Свадебное приглашение онлайн · Пара зовёт",
  description: "Создайте свадебное приглашение, отправьте ссылку и соберите ответы гостей. Выберите оформление из коллекции Пара зовёт и сразу откройте редактор.",
};

export default async function HomePage() {
  const visual = await getProductVisualConfig().catch(() => defaultProductVisualConfig);
  const defaults = defaultProductVisualConfig.landing;
  const copy = Object.fromEntries(Object.entries(visual.landing).filter(([field, value]) =>
    typeof value === "string" && value !== defaults[field as keyof typeof defaults],
  ));
  return <Landing copy={copy} />;
}
