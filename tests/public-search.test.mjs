import test from "node:test";
import assert from "node:assert/strict";
import { articles } from "../src/features/planning/catalog.ts";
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
    assert.deepEqual(schema.image, article.image ? ["https://parazovet.ru" + article.image.src] : undefined);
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
