import test from "node:test";
import assert from "node:assert/strict";
import { articles, tools } from "../src/features/planning/catalog.ts";
import { journalSearch } from "../src/features/planning/article-search.ts";
import { articleSearch, homeSearch, jsonLd } from "../src/features/search/public-search.ts";

test("homepage names the service and explains the free offer", () => {
  assert.match(homeSearch.title, /приглашение на свадьбу онлайн бесплатно/i);
  assert.match(homeSearch.description, /ответы гостей/);
  const site = JSON.parse(jsonLd(homeSearch.schema));
  assert.equal(site["@type"], "WebSite");
  assert.equal(site.name, "Пара зовёт");
  assert.equal(site.url, "https://parazovet.ru/");
});

test("each article uses its own canonical URL, text, date and available cover", () => {
  assert.ok(articles.length);
  for (const article of articles) {
    const { canonical, schema } = articleSearch(article);
    assert.equal(canonical, "https://parazovet.ru/articles/" + article.slug);
    assert.equal(schema.mainEntityOfPage, canonical);
    assert.equal(schema.headline, article.title);
    assert.equal(schema.description, article.intro);
    assert.equal(schema.datePublished, article.published);
    assert.equal(schema.articleSection, article.topic);
    assert.equal(schema.author["@type"], "Organization");
    assert.equal(schema.author.name, "Пара зовёт");
    assert.equal(schema.author.url, homeSearch.schema.url);
    assert.deepEqual(schema.publisher, schema.author);
    assert.equal(schema.dateModified, article.modified);
    if (article.modified) assert.ok(article.modified >= article.published);
    assert.deepEqual(schema.image, article.image ? ["https://parazovet.ru" + article.image.src] : undefined);
  }
});

test("the first invitation example survives a photo at the end of the opening section", () => {
  const story = articles.find(item => item.slug === "guests-when-to-invite");
  assert.match(story.sections[0].example, /14 августа мы женимся в Туле/);
  assert.equal(story.sections.filter(section => section.example).length, 2);
});

test("a real revision updates its own timestamp without dating unrelated articles", () => {
  const story = articles.find(item => item.slug === "guests-when-to-invite");
  assert.equal(articleSearch(story).schema.dateModified, "2026-12-28");
  const untouched = articles.find(item => item.slug === "dinner-guest-count");
  assert.ok(!("dateModified" in JSON.parse(jsonLd(articleSearch(untouched).schema))));
});

test("search copy can differ from the journal without replacing the visible headline", () => {
  const story = { ...articles[0], search: undefined };
  const fallback = articleSearch(story);
  assert.equal(fallback.title, story.title + " · Пара зовёт");
  assert.equal(fallback.description, story.intro);
  const search = { title: "Имя гостя в приглашении", description: "Полное имя или короткое?" };
  const result = articleSearch({ ...story, search });
  assert.equal(result.title, search.title + " · Пара зовёт");
  assert.equal(result.description, search.description);
  assert.equal(result.schema.headline, story.title);
  assert.equal(result.canonical, fallback.canonical);
});

test("each article has distinct search copy", () => {
  const pages = articles.map(articleSearch);
  for (const key of ["title", "description"]) {
    const values = pages.map(page => page[key]?.trim());
    assert.ok(values.every(Boolean));
    assert.equal(new Set(values).size, pages.length);
  }
});

test("article text cannot break out of a structured data script", () => {
  const title = "</script><script>alert(1)</script>";
  const { schema } = articleSearch({ ...articles[0], title, image: undefined });
  const result = jsonLd(schema);
  assert.ok(!result.includes("<"));
  assert.equal(JSON.parse(result).headline, title);
  assert.equal("image" in JSON.parse(result), false);
});

test("the invitation constructor and each wedding tool have a specific search intent", () => {
  assert.match(homeSearch.description, /конструктор свадебных приглашений/i);
  assert.equal(new Set(tools.map(t => t.heading)).size, tools.length);
  for (const tool of tools) assert.match(tool.heading, /свад[ье]/i);
});

test("each wedding tool has a matching article that points back to it", () => {
  for (const { slug } of tools) {
    const article = articles.find(item => item.tool === slug);
    assert.ok(article, "Missing article for " + slug);
    if (slug === "drinks") assert.equal(article.slug, "igristoe-na-vstreche");
  }
});

test("journal metadata describes the displayed page without reflecting visitor queries", () => {
  const count = Math.ceil(articles.length / 12);
  const pages = Array.from({ length: count }, (_, i) => journalSearch(articles, { page: String(i + 1) }));
  for (const key of ["title", "description", "canonical"]) {
    assert.equal(new Set(pages.map(item => item[key])).size, count);
  }
  assert.deepEqual(journalSearch(articles, { page: "9999" }), pages.at(-1));
  assert.deepEqual(journalSearch(articles, { page: "2", q: "private-name" }), pages[0]);
  assert.deepEqual(journalSearch(articles, { topic: "Гости" }), pages[0]);
});
