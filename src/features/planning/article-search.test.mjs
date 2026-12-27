import test from "node:test";
import assert from "node:assert/strict";
import { findArticles } from "./article-search.ts";
const articles = [
  { slug: "kak-obyasnit-dress-kod", topic: "Стиль", title: "Дресс‑код", sections: [{ paragraphs: ["Зелёный"] }] },
  { slug: "svadba-bez-tsvetov", topic: "Цветы", title: "Букет", sections: [{ paragraphs: ["Доставка"] }] },
];

test("Russian search handles punctuation, spelling and combined topic filters", () => {
  const search = params => findArticles(articles, params).items.map(a => a.slug);
  assert.deepEqual(search({ q: " ДРЕССкод зелёный " }), ["kak-obyasnit-dress-kod"]);
  assert.deepEqual(search({ q: "дресс-код ЗЕЛЕНЫЙ", topic: "Стиль" }), ["kak-obyasnit-dress-kod"]);
  assert.deepEqual(search({ q: "букет", topic: "Стиль" }), []);
  assert.deepEqual(search({ q: "доставка" }), ["svadba-bez-tsvetov"]);
});

test("500 articles paginate without repeats, filters apply before slicing", () => {
  const entries = Array.from({ length: 500 }, (_, i) => ({ ...articles[i % 2], slug: String(i) }));
  const page = params => findArticles(entries, params);
  assert.equal(page({}).pages, 42);
  assert.equal(page({ page: "999" }).items.length, 8);
  assert.equal(page({ page: "-1" }).page, 1);
  assert.equal(page({ topic: "Стиль", page: "2" }).items[0].slug, "24");
  assert.deepEqual(Array.from({ length: 42 }, (_, i) => page({ page: String(i + 1) }).items).flat(), entries);
});

test("a magazine headline still matches the practical wording readers search for", () => {
  const story = { ...articles[1], title: "Утром уже в отпуск", search: {
    title: "Куда деть цветы после свадьбы", description: "Доставка букетов домой",
  } };
  const page = findArticles([story], { q: "цветы домой" });
  assert.deepEqual(page.items, [story]);
  assert.equal(page.items[0].title, "Утром уже в отпуск");
});
