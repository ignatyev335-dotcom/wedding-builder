import { homeSearch, jsonLd } from "@/features/search/public-search";
import { publishedCatalogue } from "@/features/admin/server/template-layout";
import type { Metadata } from "next";
import { Landing } from "@/features/landing/landing";
import { installMetadata } from "@/features/studio/install";
import { defaultProductVisualConfig, getProductVisualConfig } from "@/features/platform-visual/config";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  ...installMetadata,
  title: homeSearch.title,
  verification: { yandex: "d0280a3817075613" },
  alternates: { canonical: "https://parazovet.ru/" },
  openGraph: {
    type: "website",
    title: "Пара зовёт · Свадебные приглашения онлайн",
    description: "Выберите дизайн, добавьте свои фотографии и отправьте гостям одну ссылку. Создание приглашения и сбор ответов бесплатны.",
    siteName: homeSearch.schema.name,
    url: "https://parazovet.ru/",
    images: [{ url: "https://parazovet.ru/para-zovet.jpg", width: 1200, height: 630,
      type: "image/jpeg", alt: "Пара зовёт. Свадебные приглашения онлайн" }],
    locale: "ru_RU",
  },
  description: homeSearch.description,
};

export default async function HomePage() {
  const visual = await getProductVisualConfig().catch(() => defaultProductVisualConfig);
  const defaults = defaultProductVisualConfig.landing;
  const copy = Object.fromEntries(Object.entries(visual.landing).filter(([field, value]) =>
    typeof value === "string" && value !== defaults[field as keyof typeof defaults],
  ));
  return <>
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(homeSearch.schema) }} />
    <Landing copy={copy} catalogue={await publishedCatalogue().catch(() => ({}))} />
  </>;
}
