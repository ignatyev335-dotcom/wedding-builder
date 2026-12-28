import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import test from "node:test";

const src = new URL("../src/", import.meta.url);
const settings = new Map();
const actor = { id: "operator", email: "local@example.test" };
const fixture = globalThis.__telegramTest = {
  admin: null,
  db: {
    systemSetting: {
      findUnique: ({ where }) => settings.get(where.key),
      upsert: ({ create }) => ({ then: resolve => resolve(settings.set(create.key, create)) }),
    },
    weddingSite: { count: () => 1 },
    $transaction: changes => Promise.all(changes),
  },
  log: [],
};
const stubs = new Map([
  ["@/lib/prisma", "export const prisma = globalThis.__telegramTest.db"],
  ["@/lib/auth/admin-session", "export const getCurrentAdmin = () => globalThis.__telegramTest.admin"],
  ["@/features/admin/server/audit-log", "export const writeAdminAuditLog = data => globalThis.__telegramTest.log.push(data)"],
  ["./audit-log", "export const writeAdminAuditLog = data => globalThis.__telegramTest.log.push(data)"],
]);
registerHooks({
  resolve(name, context, next) {
    if (stubs.has(name)) return { shortCircuit: true, url: "data:text/javascript," + encodeURIComponent(stubs.get(name)) };
    if (name.startsWith("@/")) return { shortCircuit: true, url: new URL(name.slice(2) + ".ts", src).href };
    return next(name, context);
  },
});
process.env.AUTH_SECRET = crypto.randomUUID();
process.env.AUTH_URL = "https://local.example.test";
for (const key of Object.keys(process.env)) if (key.includes("TELEGRAM")) delete process.env[key];
const { POST } = await import("../src/app/api/admin/telegram/route.ts");
const { sendRsvpTelegramNotification: send } = await import("../src/features/notifications/server/send-rsvp-telegram.ts");
const token = "123456:" + crypto.randomUUID();
const request = (action, value, site = "same-origin") => POST(new Request(process.env.AUTH_URL, {
  method: "POST", headers: { "content-type": "application/json", "sec-fetch-site": site },
  body: JSON.stringify({ action, token: value }),
}));
let webhook = "";
let secret;
const messages = [];
const calls = [];
globalThis.fetch = async (url, opts) => {
  const method = new URL(url).pathname.split("/").pop();
  calls.push(method);
  const body = JSON.parse(opts.body);
  if (method === "setWebhook") {
    webhook = body.url;
    secret = body.secret_token;
  }
  if (method === "sendMessage") messages.push(body);
  const result = method === "getMe" ? { is_bot: true, username: "test_bot" } :
    method === "getWebhookInfo" ? { url: webhook, pending_update_count: 0 } : true;
  return Response.json({ ok: true, result });
};

test("only the admin can connect; malformed tokens and cross-site requests never reach Telegram", async () => {
  assert.equal((await request("connect", token)).status, 403);
  fixture.admin = actor;
  assert.equal((await request("connect", token, "cross-site")).status, 403);
  assert.equal((await request("check", token)).status, 400);
  assert.match((await (await request("connect", "bad")).json()).error, /BotFather/);
  assert.deepEqual(calls, []);
});

test("do not take over a bot serving another site", async () => {
  fixture.admin = actor;
  webhook = "https://elsewhere.test/updates";
  assert.match((await (await request("connect", token)).json()).error, /другому адресу/);
  assert.equal(settings.size, 0);
  assert.equal(calls.includes("setWebhook"), false);
});

test("setup, pause and resume: no secret in UI, audit log or notification", async () => {
  fixture.admin = actor;
  webhook = "";
  const result = await (await request("connect", token)).json();
  assert.equal(result.state.configured, true);
  assert.equal(result.state.couplesEnabled, false);
  assert.equal(webhook, process.env.AUTH_URL + "/api/telegram/webhook");
  assert.ok(secret.length >= 32);
  for (const value of [secret, token]) {
    assert.ok(!JSON.stringify([result, fixture.log, [...settings]]).includes(value));
  }
  assert.ok((await request("check")).ok);
  const site = { telegramAlerts: true, user: { telegramChatId: "local-chat" } };
  const guest = { status: "YES", name: "private-name" };
  assert.equal((await (await request("pause")).json()).state.paused, true);
  await send(site, guest);
  assert.equal((await (await request("resume")).json()).state.paused, false);
  await send(site, { status: "PENDING" });
  await send({ ...site, telegramAlerts: false }, guest);
  await send(site, guest);
  assert.equal(messages.length, 0);
  assert.equal((await (await request("enableCouples")).json()).state.couplesEnabled, true);
  assert.equal(await send(site, guest), "ok");
  assert.equal(messages.length, 1);
  assert.equal(messages[0].chat_id, "local-chat");
  assert.ok(!JSON.stringify(messages).includes(guest.name));
});

test("the availability history samples the public endpoint without a bot or user data", async t => {
  const { sampleTelegram, readTelegramSamples } = await import("@/features/notifications/server/telegram-monitor");
  let online = false;
  t.mock.method(globalThis, "fetch", async (url, opts) => {
    assert.equal(url, "https://api.telegram.org/");
    assert.equal(opts.method, "HEAD");
    if (!online) throw new Error(token);
    return new Response(null, { status: 302 });
  });
  const now = Date.now() - 300_000;
  await sampleTelegram(now);
  online = true;
  await sampleTelegram(now + 100);
  await sampleTelegram(now + 300_000);
  assert.deepEqual((await readTelegramSamples()).map(s => s.ok), [false, true]);
  assert.ok(!JSON.stringify([...settings]).includes(token));
  assert.equal(globalThis.fetch.mock.calls.length, 2);
});

test("operator can mute selected service messages but never the delivery test",async()=>{
  const save=muted=>POST(new Request(process.env.AUTH_URL,{method:"POST",
    headers:{"content-type":"application/json","sec-fetch-site":"same-origin"},
    body:JSON.stringify({action:"notifications",muted})}));
  fixture.admin=null;
  assert.equal((await save(["support"])).status,403);
  fixture.admin=actor;
  assert.equal((await save(["test"])).status,400);
  const response=await save(["draft","published"]);
  assert.equal(response.status,200);
  assert.deepEqual((await response.json()).state.muted,["draft","published"]);
  assert.deepEqual((await (await save([])).json()).state.muted,[]);
});
