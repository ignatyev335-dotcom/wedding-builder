import assert from "node:assert/strict";
import test from "node:test";
import { getOrganic } from "../scripts/seo-report.mjs";
import { checkPage, checkMap, isPublicUrl } from "../scripts/seo-watch.mjs";

test("planner and articles are public, guest and private routes are not", () => {
  const root = "https://parazovet.ru/";
  for (const path of ["", "articles", "articles/dress-kod", "tools", "tools/drinks", "demo/in-frame"])
    assert.ok(isPublicUrl(root + path));
  for (const path of ["wedding/private", "admin", "tools/a/b", "articles?token=x", "demo/", "create"])
    assert.ok(!isPublicUrl(root + path));
});

test("organic goals count visits, never expose Yandex records or secrets", async () => {
  const values = await getOrganic("private", async (url, opts) => {
    assert.equal(opts.redirect, "error");
    assert.equal(opts.headers.Authorization, "OAuth private");
    assert.equal(url.searchParams.get("ids"), "115224346");
    assert.match(url.searchParams.get("filters"), /organic.*isRobot/);
    assert.match(url.searchParams.get("metrics"), /goal735632169visits/);
    return Response.json({ data: [{ dimensions: [{ name: "2026-12-20" }], metrics: [5, 2], secret: "private" }] });
  });
  assert.deepEqual(values, [{ day: "2026-12-20", visits: 5, starts: 2 }]);
  await assert.rejects(getOrganic("private", async () => Response.json({})));
  await assert.rejects(getOrganic("private", async () => new Response("private", {status: 403})), /^Error: metrica 403$/);
});

test("watch only checks expected public URLs, missing demos and private additions are incidents", () => {
  const expected = ["https://parazovet.ru/", "https://parazovet.ru/demo/in-frame"];
  assert.deepEqual(checkMap(expected, expected), []);
  const errors = checkMap([expected[0], expected[0], expected[0] + "wedding/secret"], expected);
  assert.equal(errors.length, 3);
  assert.doesNotMatch(JSON.stringify(errors), /secret/);
});

test("missing canonical, noindex or missing create link must fail a public page", () => {
  const url = "https://parazovet.ru/";
  const good = { title: "Свадебные приглашения", canonical: url, description: "Демо", robots: "index", create: true };
  assert.deepEqual(checkPage(url, good), []);
  assert.equal(checkPage(url, { ...good, canonical: "", robots: "NoIndex, nofollow", create: false }).length, 3);
});
