// Real page, calendar handlers and notification formatter, with no network or database.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { registerHooks } from "node:module";
import test from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import ts from "typescript";

const src = new URL("../src/", import.meta.url);
const fixture = globalThis.__deliveryFixture = {
  site: { id: "private-site-id", slug: "wedding-fixture", theme: "CLASSIC", pinCode: "0123" },
  guest: { magicToken: "private-guest-token" },
  invitation: {
    partnerOneName: "Аня", partnerTwoName: "Лев", weddingDate: "2028-01-01",
    ceremonyTime: "00:15", venueName: "Парк", venueAddress: "Улица, 5",
  },
};
const stubs = new Map([
  ["next/headers", "export const cookies = async () => ({ get: () => undefined })"],
  ["next/navigation", "export const useRouter = () => ({}), notFound = () => { throw Error('not found') }"],
  ["@/lib/auth/admin-session", "export const getCurrentAdmin = async () => null"],
  ["@/lib/auth/session", "export const getCurrentUser = async () => null"],
  ["@/lib/prisma", "export const prisma = { weddingSite: { findUnique: async () => globalThis.__deliveryFixture.site } }"],
  ["@/app/api/guests/_lib/access", "export const readGuestAccess = async () => globalThis.__deliveryFixture"],
  ["@/lib/system-settings", "export const getSystemSettingValue = async key => key === 'TELEGRAM_COUPLES_ENABLED' ? 'yes' : 'test-only'"],
]);
registerHooks({
  resolve(name, context, next) {
    if (stubs.has(name)) return { shortCircuit: true, url: "data:text/javascript," + encodeURIComponent(stubs.get(name)) };
    if (name === "next/server") return next("next/server.js", context);
    if (name === "./crew-link") return next("./crew-link.tsx", context);
    if (name.startsWith("@/")) {
      const ext = name.endsWith("private-wedding-gate") ? ".tsx" : ".ts";
      return { shortCircuit: true, url: new URL(name.slice(2) + ext, src).href };
    }
    return next(name, context);
  },
  load(url, context, next) {
    if (!url.startsWith(src.href) || !url.endsWith(".tsx")) return next(url, context);
    const { outputText } = ts.transpileModule(readFileSync(new URL(url), "utf8"), {
      fileName: url, compilerOptions: { jsx: ts.JsxEmit.ReactJSX, module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
    });
    return { shortCircuit: true, format: "module", source: outputText };
  },
});
const { default: CrewPage } = await import("../src/app/wedding/[slug]/crew/page.tsx");
const { GET } = await import("../src/app/api/guests/[magicToken]/calendar/route.ts");
const { sendRsvpTelegramNotification } = await import("@/features/notifications/server/send-rsvp-telegram");
const { RsvpSuccessActions } = await import("../src/features/constructor/ui/rsvp-success-actions.tsx");
const { canonicalInvitationLink } = await import("@/features/guests/guest-tools");

test("A common RSVP offers a private correction link on acceptance and decline, without auto-sharing", () => {
  const props = {
    slug: "first-site", magicToken: "private-token", language: "RU", onEdit() {}, onAnother() {},
  };
  for (const attending of [true, false]) {
    const markup = renderToStaticMarkup(createElement(RsvpSuccessActions, { ...props, attending }));
    assert.match(markup, /Скопировать личную ссылку/);
    assert.match(markup, /Изменить ответ/);
    assert.match(markup, /Добавить ещё гостя/);
    assert.ok(!markup.includes("?guest="));
    assert.equal(markup.includes("Google Calendar"), attending);
    assert.doesNotMatch(markup,/Apple Wallet/);
    if (!attending) assert.ok(!markup.includes(props.magicToken));
  }
  const link = canonicalInvitationLink("https://example.test", props.slug, props.magicToken);
  assert.equal(link, "https://example.test/wedding/first-site?guest=private-token");
});

test("Wallet is offered only for accepted invitations when a signer is available", () => {
  for (const villa of [true,false]) {
    for (const attending of [true,false]) {
      for (const walletAvailable of [false,true]) {
        const markup=renderToStaticMarkup(createElement(RsvpSuccessActions, {
          magicToken:"private-token", language:"RU", onEdit() {}, villa, attending, walletAvailable,
        }));
        assert.equal(markup.includes("Apple Wallet"),attending && walletAvailable);
        assert.equal(markup.includes("Google Calendar"),attending);
      }
    }
  }
});

test("Personal links edit the existing invitation only; success controls respect the chosen language", () => {
  for (const [language, label] of [["EN", "Edit response"], ["ZH", "修改回复"]]) {
    const markup = renderToStaticMarkup(createElement(RsvpSuccessActions, {
      magicToken: "private-token", attending: true, slug: "first-site", language, onEdit() {},
    }));
    assert.ok(markup.includes(label), markup);
    assert.doesNotMatch(markup, /[А-Яа-яЁё]|Copy private link|Add another guest|复制专属链接|添加另一位宾客/);
  }
});

test("Crew PIN gate uses each invitation's code length without disclosing its value", async () => {
  for (const pin of ["0123", "012345"]) {
    fixture.site.pinCode = pin;
    const gate = await CrewPage({
      params: Promise.resolve({ slug: fixture.site.slug }),
      searchParams: Promise.resolve({ key: "a".repeat(43) }),
    });
    const markup = renderToStaticMarkup(gate);
    assert.ok(markup.includes('maxLength="' + pin.length + '"'), markup);
    assert.ok(markup.includes('pattern="[0-9]{' + pin.length + '}"'));
    assert.match(markup, /План команды/);
    assert.ok(markup.includes('method="post"'));
    assert.ok(!markup.includes("Открыть приглашение"));
    assert.ok(!JSON.stringify(gate.props).includes(pin));
  }
});

const calendar = (provider = "") => {
  const magicToken = fixture.guest.magicToken;
  return GET(new Request("https://example.test/api/guests/" + magicToken + "/calendar" + provider), {
    params: Promise.resolve({ magicToken }),
  });
};

test("ICS and Google use the same Moscow instant, including the previous UTC year and leap day", async () => {
  for (const [day, time, start, end] of [
    ["2028-01-01", "00:15", "20271231T211500Z", "20280101T210000Z"],
    ["2028-02-29", "17:00", "20280229T140000Z", "20280229T210000Z"],
    ["2028-03-01", "02:59", "20280229T235900Z", "20280301T210000Z"],
    ["2028-12-31", "23:59", "20281231T205900Z", "20281231T210000Z"],
  ]) {
    Object.assign(fixture.invitation, { weddingDate: day, ceremonyTime: time });
    const ics = await (await calendar()).text();
    assert.ok(ics.includes("DTSTART:" + start + "\r\n"), ics);
    assert.ok(ics.includes("DTEND:" + end + "\r\n"));
    const google = new URL((await calendar("?provider=google")).headers.get("location"));
    assert.equal(google.searchParams.get("dates"), start + "/" + end);
    for (const output of [ics, decodeURIComponent(google.href)]) {
      assert.ok(!output.includes(fixture.site.id));
      assert.ok(!output.includes(fixture.guest.magicToken));
      assert.ok(output.includes("https://example.test/wedding/wedding-fixture"));
    }
  }
});

test("Repeat imports of a rescheduled wedding have a stable, opaque, site-specific UID", async () => {
  const uid = async () => (await (await calendar()).text()).match(/^UID:(.+)$/m)?.[1];
  const initial = await uid();
  assert.ok(initial && !initial.includes(fixture.site.id));
  fixture.invitation.weddingDate = "2030-07-21";
  fixture.guest.magicToken = "another-private-token";
  assert.equal(await uid(), initial);
  fixture.site.id = "different-site-id";
  assert.notEqual(await uid(), initial);
});

test("ICS preserves long multilingual addresses and escapes multiline text", async () => {
  const address = "Русский / 中文 / 🌿 ".repeat(10);
  fixture.invitation.venueAddress = address + "\r\nЗал 2; 3";
  const ics = await (await calendar()).text();
  for (const line of ics.split("\r\n")) assert.ok(Buffer.byteLength(line) <= 75, line);
  const lines = ics.replaceAll("\r\n ", "").split("\r\n");
  assert.ok(lines.includes("LOCATION:Парк\\, " + address + "\\nЗал 2\\; 3"));
});

test("Telegram sends a generic RSVP notification only to the enabled organizer", async (t) => {
  const messages = [];
  t.mock.method(globalThis, "fetch", async (_url, init) => {
    messages.push(JSON.parse(init.body));
    return Response.json({ ok: true });
  });
  const site = { telegramAlerts: true, user: { telegramChatId: "test-chat" } };
  const sensitive = { name: "test-name", partnerName: "test-partner", alcoholPreferences: '["WINE"]',
    transportPreference: "TRANSFER", needsTransport: true, isCouple: true };
  for (const status of ["ACCEPTED", "DECLINED", "PENDING"]) {
    await sendRsvpTelegramNotification(site, { ...sensitive, status });
  }
  await sendRsvpTelegramNotification({ ...site, telegramAlerts: false }, { ...sensitive, status: "ACCEPTED" });
  assert.equal(messages.length, 2);
  assert.deepEqual(messages[0], messages[1]);
  assert.equal(messages[0].chat_id, "test-chat");
  assert.match(messages[0].text, /Получен ответ на приглашение/);
  assert.doesNotMatch(messages[0].text, /test-name|test-partner|WINE|TRANSFER/);
});

test("Failed Telegram requests never log the raw error or recipient data", async (t) => {
  t.mock.method(globalThis, "fetch", async () => { throw Error("test-sensitive-detail"); });
  const warn = t.mock.method(console, "warn", () => {});
  const error = t.mock.method(console, "error", () => {});
  await sendRsvpTelegramNotification({ telegramAlerts: true, user: { telegramChatId: "test-chat" } }, {
    name: "test-name", status: "DECLINED", alcoholPreferences: "[]",
  });
  const messages = [...warn.mock.calls, ...error.mock.calls].flatMap(call => call.arguments).map(String);
  assert.doesNotMatch(messages.join(" "), /test-sensitive-detail|test-chat|test-name/);
});
