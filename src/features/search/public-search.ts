import type { articles } from "../planning/catalog";

const origin = "https://parazovet.ru";
const siteName = "Пара зовёт";
const editorialTeam = { "@type": "Organization", name: siteName, url: origin + "/" };

export const homeSearch = {
  title: "Создать приглашение на свадьбу онлайн бесплатно · Пара зовёт",
  description: "Конструктор свадебных приглашений онлайн. Добавьте фото, музыку и программу дня, бесплатно опубликуйте сайт и соберите ответы гостей по ссылке.",
  schema: {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: siteName,
    url: origin + "/",
    inLanguage: "ru",
  },
};

export function articleSearch({ slug, title, intro, topic, published, modified, image, search }: typeof articles[number]) {
  const canonical = origin + "/articles/" + slug;
  return {
    canonical,
    title: (search?.title ?? title) + " · " + siteName,
    description: search?.description ?? intro,
    schema: {
      "@context": "https://schema.org",
      "@type": "Article",
      headline: title,
      articleSection: topic,
      author: editorialTeam,
      publisher: editorialTeam,
      description: intro,
      mainEntityOfPage: canonical,
      datePublished: published,
      dateModified: modified,
      inLanguage: "ru",
      isPartOf: { "@type": "WebSite", name: siteName, url: origin + "/" },
      image: image ? [origin + image.src] : undefined,
    },
  };
}

export function jsonLd(schema: object) {
  return JSON.stringify(schema).replace(/</g, "\\u003c");
}
