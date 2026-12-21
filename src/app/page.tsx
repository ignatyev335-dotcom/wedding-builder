import { publishedLayout } from "@/features/admin/server/template-layout";
import type { Metadata } from "next";
import { Landing } from "@/features/landing/landing";
import { defaultProductVisualConfig, getProductVisualConfig } from "@/features/platform-visual/config";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Свадебное приглашение онлайн · Пара зовёт",
  verification: { yandex: "d0280a3817075613" },
  alternates: { canonical: "https://parazovet.ru/" },
  openGraph: {
    title: "Пара зовёт · Свадебные приглашения онлайн",
    description: "Выберите дизайн, добавьте фото и отправьте гостям одну ссылку.",
    url: "https://parazovet.ru/",
    images: ["https://parazovet.ru/vowly/landing/veil.webp"],
    locale: "ru_RU",
  },
  description: "Создайте бесплатное свадебное приглашение с вашими фотографиями, музыкой и программой дня. Отправьте ссылку и соберите ответы гостей.",
};

export default async function HomePage() {
  const visual = await getProductVisualConfig().catch(() => defaultProductVisualConfig);
  const defaults = defaultProductVisualConfig.landing;
  const copy = Object.fromEntries(Object.entries(visual.landing).filter(([field, value]) =>
    typeof value === "string" && value !== defaults[field as keyof typeof defaults],
  ));
  return <Landing copy={copy} layout={await publishedLayout().catch(() => undefined)} />;
}
