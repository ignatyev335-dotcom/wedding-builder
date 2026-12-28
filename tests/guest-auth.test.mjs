import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

import { creationRetryAfter } from "../src/app/api/wedding-sites/creation-limit.ts";
import * as telegram from "../src/lib/auth/telegram-login-ticket.ts";

const source = path => readFileSync(new URL("../src/" + path, import.meta.url), "utf8");

test("guest projects have a bounded owner burst window but independent sessions", () => {
  const request = new Request("https://example.test/api/wedding-sites");
  for (let i=0; i<15; i++) assert.equal(creationRetryAfter(request, "a", 100), 0);
  assert.equal(creationRetryAfter(request, "a", 100), 60);
  assert.equal(creationRetryAfter(request, "b", 100), 0);
  assert.equal(creationRetryAfter(request, "a", 60_100), 0);
});

test("Caddy separates creation budgets without trusting forwarded chains", () => {
  const previous = process.env.TRUST_CADDY;
  process.env.TRUST_CADDY = "1";
  try {
    const request = ip => new Request("https://example.test", { headers: {
      "x-parazovet-client": ip, "x-forwarded-for": "192.0.2.99",
    } });
    for (let i = 0; i < 40; i++) assert.equal(creationRetryAfter(request("192.0.2.1"), undefined, 0), 0);
    assert.equal(creationRetryAfter(request("192.0.2.1"), undefined, 0), 60);
    assert.equal(creationRetryAfter(request("192.0.2.2"), undefined, 0), 0);
  } finally {
    if (previous === undefined) delete process.env.TRUST_CADDY;
    else process.env.TRUST_CADDY = previous;
  }
});

test("public signup requires a dedicated consent flow, never a generic OAuth callback", () => {
  const password = source("app/api/auth/password/route.ts");
  assert.match(password, /registrationSchema.safeParse/);
  const account = source("lib/auth/account.ts");
  assert.match(account, /acceptedTerms: z.literal\(true\)/);
  assert.match(account, /provider: "EMAIL", role: "USER"/);
  const auth = source("auth.ts");
  assert.match(auth, /async createUser\(\)\s*\{\s*throw/);
  assert.match(auth, /link\.userId !== user\.id/);
  for (const file of ["app/api/auth/request-code/route.ts", "app/api/auth/verify-code/route.ts",
    "app/api/telegram/webhook/route.ts", "app/api/auth/password/route.ts", "auth.ts"]) {
    assert.doesNotMatch(source(file), /\.user\.(?:create|upsert)\(/);
  }
  for (const route of ["request-code", "verify-code"]) {
    const legacy = source("app/api/auth/" + route + "/route.ts");
    assert.match(legacy, /role: "USER", passwordHash: null/);
    assert.doesNotMatch(legacy, /setAdminSessionCookie/);
  }
  assert.doesNotMatch(password + auth, /data: \{ role: "ADMIN" \}/);
});

test("Telegram alert tickets are one purpose only: an id alone cannot connect a chat or authorize login", () => {
  const id = "c".repeat(25);
  assert.equal(telegram.parseTelegramAlertToken("site_" + id), null);
  const first = telegram.createTelegramAlertToken();
  const second = telegram.createTelegramAlertToken();
  assert.ok(first.length <= 64 && first !== second);
  assert.equal(telegram.parseTelegramAlertToken("site_" + id + "_invalid"), null);
  const ticket = telegram.parseTelegramAlertToken(first);
  assert.ok(!first.includes(id));
  assert.notEqual(ticket.tokenHash, telegram.hashTelegramLoginToken(first));
  assert.equal(telegram.parseTelegramAlertToken(telegram.createTelegramLoginToken()), null);
  const endpoint = source("app/api/wedding-sites/[siteId]/telegram/route.ts");
  assert.match(endpoint, /userId: user\.id/);
  assert.doesNotMatch(endpoint, /\.user\.update/);
  const handler = source("app/api/telegram/webhook/route.ts");
  assert.match(handler, /ticket\.status !== "ALERT_PENDING"/);
  assert.match(handler, /telegramLoginTicket\.deleteMany/);
  assert.doesNotMatch(handler, /data:\s*\{\s*telegramId:\s*String\(telegramId\)/);
});
