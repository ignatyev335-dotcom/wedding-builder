import assert from "node:assert/strict";
import test from "node:test";
import * as search from "../src/features/planning/article-search.ts";

const root = "https://parazovet.ru/articles";

test("article canonical follows the displayed page and drops tracking parameters", () => {
  const entries = Array.from({ length: 500 }, () => ({ topic: "Wedding" }));
  for (const [page, expected] of [[undefined, 1], ["1", 1], ["2", 2], ["42", 42],
    ["999", 42], ["-2", 1], ["2.5", 1], ["bad", 1], [["3", "5"], 3]]) {
    const params = { page, utm_source: "test" };
    assert.equal(search.findArticles(entries, params).page, expected);
    assert.equal(search.articleCanonical(entries.length, params),
      expected === 1 ? root : root + "?page=" + expected);
  }
  assert.equal(search.articleCanonical(0, { page: "2" }), root);
});

test("filtered article lists keep the main canonical", () => {
  assert.equal(search.articleCanonical(500, { page: "2", q: "dress" }), root);
  assert.equal(search.articleCanonical(500, { page: "2", topic: "Wedding" }), root);
});

test("every page of the journal has a direct link, including the last partial page", () => {
  for (const count of [0, 1, 12, 13, 500, 1000]) {
    const entries = Array.from({ length: count }, () => ({ topic: "Wedding" }));
    const { pageLinks } = search.findArticles(entries, {});
    assert.equal(pageLinks.length, Math.ceil(count / 12));
    pageLinks.forEach(({ number, href }, i) => {
      assert.equal(number, i + 1);
      assert.equal(new URL(href, root).href, i ? root + "?page=" + (i + 1) : root);
    });
  }
});

test("page links preserve the search and topic but discard tracking parameters", () => {
  const topic = "Тосты и речи";
  const q = "мама & папа";
  const entries = Array.from({ length: 13 }, () => ({ topic, title: q, sections: [] }));
  const { pageLinks } = search.findArticles(entries, { q, topic, utm_source: "test" });
  assert.equal(pageLinks.length, 2);
  assert.deepEqual(Object.fromEntries(new URL(pageLinks[1].href, root).searchParams), { q, topic, page: "2" });
});
