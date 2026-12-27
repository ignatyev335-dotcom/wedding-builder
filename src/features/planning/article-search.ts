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

function pageNumber(params: Filters, pages: number) {
  const requested = Number(first(params.page));
  return Math.max(1, Math.min(pages, Number.isInteger(requested) ? requested : 1));
}

export function articleCanonical(count: number, params: Filters) {
  const root = "https://parazovet.ru/articles";
  if (first(params.q) || first(params.topic)) return root;
  const page = pageNumber(params, Math.ceil(count / pageSize));
  return page > 1 ? root + "?page=" + page : root;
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
      article.search?.title, article.search?.description,
      ...article.sections.flatMap(s => [s.title, ...s.paragraphs, s.example])].join(" "));
    return terms.every(term => text.includes(term));
  });
  const pages = Math.ceil(matches.length / pageSize);
  const page = pageNumber(params, pages);
  const items = matches.slice((page - 1) * pageSize, page * pageSize);
  const pageLinks = Array.from({ length: pages }, (_, i) => {
    const params = new URLSearchParams();
    if (q) params.set("q", q);
    if (topic) params.set("topic", topic);
    if (i) params.set("page", String(i + 1));
    return { number: i + 1, href: params.size ? "/articles?" + params : "/articles" };
  });
  return { items, total: matches.length, pages, page, pageLinks, q, topic, topics };
}

export function journalSearch(entries: Article[], params: Filters) {
  const canonical = articleCanonical(entries.length, params);
  const page = Number(new URL(canonical).searchParams.get("page") ?? 1);
  const start = (page - 1) * pageSize;
  const examples = entries.slice(start, start + 2).map(item => item.title).join(" · ");
  return {
    canonical,
    title: "Подготовка к свадьбе" + (page > 1 ? " — статьи, страница " + page : " — советы и статьи") + " · Пара зовёт",
    description: page > 1 ? examples :
      "Как пригласить гостей, рассчитать бюджет свадьбы и составить программу дня. Советы для пары, примеры сообщений и ответы на вопросы о подготовке.",
  };
}
