import type { MetadataRoute } from "next";
import { articles, tools } from "@/features/planning/catalog";
import { selectableEditorialThemes } from "@/features/onboarding/lib/editorial-themes";

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: "https://parazovet.ru/" },
    { url: "https://parazovet.ru/articles" },
    { url: "https://parazovet.ru/tools" },
    ...articles.map(({ slug, modified }) => ({
      url: "https://parazovet.ru/articles/" + slug,
      lastModified: modified,
    })),
    ...tools.map(({ slug }) => ({ url: "https://parazovet.ru/tools/" + slug })),
    ...selectableEditorialThemes.map(({ slug }) => ({ url: "https://parazovet.ru/demo/" + slug })),
  ];
}
