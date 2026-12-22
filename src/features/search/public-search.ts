import type { articles } from "../planning/catalog";

const origin = "https://parazovet.ru";
const siteName = "Пара зовёт";

export const homeSearch = {
  title: "Создать приглашение на свадьбу онлайн бесплатно · Пара зовёт",
  description: "Создайте свадебное приглашение с фото, музыкой и программой дня. Отправьте одну ссылку и соберите ответы гостей. Создание и публикация бесплатны.",
  schema: {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: siteName,
    url: origin + "/",
    inLanguage: "ru",
  },
};

export function articleSearch({ slug, title, intro, published, image }: typeof articles[number]) {
  const canonical = origin + "/articles/" + slug;
  return {
    canonical,
    schema: {
      "@context": "https://schema.org",
      "@type": "Article",
      headline: title,
      description: intro,
      mainEntityOfPage: canonical,
      datePublished: published,
      inLanguage: "ru",
      isPartOf: { "@type": "WebSite", name: siteName, url: origin + "/" },
      image: image ? [origin + image.src] : undefined,
    },
  };
}

export function jsonLd(schema: object) {
  return JSON.stringify(schema).replace(/</g, "\\u003c");
}
