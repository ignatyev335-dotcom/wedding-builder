import { homeSearch, jsonLd } from "@/features/search/public-search";
import { publishedCatalogue } from "@/features/admin/server/template-layout";
import type { Metadata } from "next";
import { Landing } from "@/features/landing/landing";
import { defaultProductVisualConfig, getProductVisualConfig } from "@/features/platform-visual/config";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: homeSearch.title,
  verification: { yandex: "d0280a3817075613" },
  alternates: { canonical: "https://parazovet.ru/" },
  openGraph: {
    title: homeSearch.title,
    description: homeSearch.description,
    siteName: homeSearch.schema.name,
    url: "https://parazovet.ru/",
    images: ["https://parazovet.ru/vowly/landing/veil.webp"],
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
