import assert from "node:assert/strict";
import { chromium } from "playwright";

// Use the real origin guard while serving only the local build. Never reach the counter or the builder.
const local = new URL(process.argv[2]);
assert.ok(local.protocol === "http:" && ["localhost", "127.0.0.1"].includes(local.hostname));
const origin = "https://parazovet.ru";
const browser = await chromium.launch({ executablePath: process.env.VOWLY_CHROMIUM_PATH });
try {
  const page = await browser.newPage({ viewport: { width: 390, height: 840 } });
  let loads = 0;
  await page.route("**/*", async route => {
    const url = new URL(route.request().url());
    if (url.hostname === "mc.yandex.ru" && url.pathname === "/metrika/tag.js") {
      loads++;
      return route.fulfill({ contentType: "application/javascript", body: "/* test stub */" });
    }
    if (url.origin !== origin || route.request().method() !== "GET" ||
      url.pathname.startsWith("/api/") || url.pathname === "/create") return route.abort();
    const response = await route.fetch({ url: local.origin + url.pathname + url.search, maxRedirects: 0 });
    return route.fulfill({ response });
  });

  await page.goto(origin + "/articles/guests-rsvp");
  const consent = page.getByRole("button", { name: "Разрешить все" });
  await consent.waitFor();
  assert.equal(loads, 0);
  await consent.click();
  const verifyHit = async path => {
    await page.waitForFunction(() => window.ym?.a?.some(row => row[1] === "hit"));
    const hits = await page.evaluate(() => window.ym.a.filter(row => row[1] === "hit").map(row => row[2]));
    assert.deepEqual(hits, [origin + path]);
  };
  await verifyHit("/articles/guests-rsvp");
  await page.goto(origin + "/tools/venues");
  await verifyHit("/tools/venues");
  await page.goto(origin + "/demo/v-tsvetu");
  await verifyHit("/demo/v-tsvetu");
  const demoLoads = loads;
  for (const suffix of ["/after-wedding", "/preview", "?cover=photo"]) {
    await page.goto(origin + "/demo/v-tsvetu" + suffix);
    await page.locator("[data-invitation-ready=true]").waitFor();
    assert.equal(loads, demoLoads, "no analytics outside the canonical example");
    assert.equal(await consent.count(), 0);
  }
  await page.goto(origin);
  await verifyHit("/");
  const goals = await page.evaluate(() => {
    const calls = [];
    window.ym = (...args) => calls.push(args);
    document.querySelector("#trial").requestSubmit();
    return calls.filter(row => row[1] === "reachGoal");
  });
  assert.deepEqual(goals, [[115224346, "reachGoal", "start_invitation"]]);
} finally {
  await browser.close();
}
