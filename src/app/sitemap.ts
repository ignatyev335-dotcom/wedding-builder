import type { MetadataRoute } from "next";
import { selectableEditorialThemes } from "@/features/onboarding/lib/editorial-themes";

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: "https://parazovet.ru/" },
    ...selectableEditorialThemes.map(({ slug }) => ({ url: "https://parazovet.ru/demo/" + slug })),
  ];
}
