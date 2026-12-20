import type { articles } from "./catalog";

type Article = typeof articles[number];
export type Filters = Record<string, string | string[] | undefined>;
const pageSize = 12;

function first(value: Filters[string]) {
  return (Array.isArray(value) ? value[0] : value)?.trim() ?? "";
}

function normalize(text: string) {
  return text.toLowerCase().replaceAll("ё", "е")
    .replace(/дресс[\s‑–-]*код/g, "дресскод")
    .replace(/[^\p{L}\p{N}]+/gu, " ").trim();
}

export function findArticles(entries: Article[], params: Filters) {
  const q = first(params.q).slice(0, 100);
  const topics = [...new Set(entries.map(a => a.topic))].sort((a, b) => a.localeCompare(b, "ru"));
  const selected = first(params.topic);
  const topic = topics.includes(selected) ? selected : "";
  const terms = normalize(q).split(" ").filter(Boolean);
  const matches = entries.filter(article => {
    if (topic && topic !== article.topic) return false;
    if (!terms.length) return true;
    const text = normalize([article.title, article.topic, article.intro, article.lead,
      ...article.sections.flatMap(s => [s.title, ...s.paragraphs, s.example])].join(" "));
    return terms.every(term => text.includes(term));
  });
  const pages = Math.ceil(matches.length / pageSize);
  const requested = Number(first(params.page));
  const page = Math.max(1, Math.min(pages, Number.isInteger(requested) ? requested : 1));
  const items = matches.slice((page - 1) * pageSize, page * pageSize);
  return { items, total: matches.length, pages, page, q, topic, topics };
}
