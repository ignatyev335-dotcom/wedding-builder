import assert from "node:assert/strict";
import test from "node:test";
import { articles } from "./catalog.ts";
import { findArticles } from "./article-search.ts";

test("published issues have distinct addresses, complete copy and navigable topics", () => {
  const slugs = new Set();
  const titles = new Set();
  for (const article of articles) {
    const { slug, title, sections, topic, intro, lead, published } = article;
    assert.match(slug, /^[a-z0-9]+(?:-[a-z0-9]+)*$/);
    assert.ok(!slugs.has(slug), slug);
    if (topic === "История и обычаи") {
      assert.ok(article.research?.length, slug);
      for (const url of article.research) assert.equal(new URL(url).protocol, "https:", slug);
    }
    slugs.add(slug);
    const key = title.toLowerCase().replace(/[^\p{L}\d]/gu, "");
    assert.ok(!titles.has(key), title);
    titles.add(key);
    assert.match(published, /^\d{4}-\d{2}-\d{2}$/);
    assert.ok([title, topic, intro, lead].every(s => s.trim()), slug);
    assert.ok(intro.length <= 220 && intro !== lead, slug);
    assert.ok(sections.length >= 2, slug);
    assert.equal(new Set(sections.map(s => s.title)).size, sections.length, slug);
    for (const section of sections) {
      assert.ok(section.title.trim() && section.paragraphs.length, slug);
      assert.ok(section.paragraphs.every(p => p.trim()), slug);
    }
  }
  const { topics } = findArticles(articles, {});
  for (const topic of topics) {
    const { pages } = findArticles(articles, { topic });
    const results = Array.from({ length: pages }, (_, i) =>
      findArticles(articles, { topic, page: String(i + 1) }).items).flat();
    assert.deepEqual(results, articles.filter(a => a.topic === topic));
  }
});
