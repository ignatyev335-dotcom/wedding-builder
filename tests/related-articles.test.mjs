import test from "node:test";
import assert from "node:assert/strict";
import { articles } from "../src/features/planning/catalog.ts";
import { readingGroups, relatedArticles } from "../src/features/planning/related-articles.ts";

test("reading links point to other published articles without repetition", () => {
  const valid = new Set(articles.map(item => item.slug));
  for (const group of readingGroups) {
    assert.equal(new Set(group).size, group.length);
    for (const slug of group) assert.ok(valid.has(slug), slug);
  }
  for (const article of articles) {
    const links = relatedArticles(articles, article);
    assert.ok(links.length >= 1 && links.length <= 3, article.slug);
    assert.ok(!links.includes(article));
    assert.equal(new Set(links).size, links.length);
    assert.ok(links.every(link => valid.has(link.slug)));
  }
});

test("invitation examples are discoverable from related reading and can be copied", () => {
  const samples = articles.find(item => item.slug === "tekst-priglasheniya-s-yumorom");
  assert.ok(samples?.sections.filter(section => section.example).length >= 4);
  const from = articles.find(item => item.slug === "ty-vy");
  assert.ok(relatedArticles(articles, from).includes(samples));
  assert.deepEqual(relatedArticles([from], from), []);
});
