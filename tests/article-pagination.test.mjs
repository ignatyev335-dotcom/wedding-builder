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
