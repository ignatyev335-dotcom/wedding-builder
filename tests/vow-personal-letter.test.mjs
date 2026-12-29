import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { registerHooks } from "node:module";
import test from "node:test";
import ts from "typescript";

// Inspect the real server page's client props and metadata, including what
// Prisma would read before a valid personal link has passed the PIN gate.
const root = new URL("../src/", import.meta.url);
const jar = globalThis.__letterCookies = new Map();
const stubs = new Map([
  ["@/lib/prisma", "export const prisma = globalThis.__letterDb"],
  ["next/headers", "export const cookies = async () => globalThis.__letterCookies"],
  ["next/navigation", "export const notFound = () => { throw Error('not found') }"],
  ["@/lib/auth/admin-session", "export const getCurrentAdmin = async () => null"],
  ["@/lib/auth/session", "export const getCurrentUser = async () => ({ id: 'owner' })"],
  ["@/features/wedding/server/publication", `
    export const readPreviewInvitation = async () => ({});
    export const readPublishedInvitation = async site => site.publishedSnapshot.invitation;`],
  ["@/features/constructor/ui/public-invitation", "export const PublicInvitation = () => null"],
  ["@/features/wedding/ui/private-wedding-gate", "export const PrivateWeddingGate = () => null"],
]);
registerHooks({
  resolve(s, context, next) {
    if (stubs.has(s)) return { shortCircuit: true, url: "data:text/javascript," + encodeURIComponent(stubs.get(s)) };
    if (s.startsWith("@/")) return { shortCircuit: true, url: new URL(s.slice(2) + ".ts", root).href };
    return next(s, context);
  },
  load(url, context, next) {
    if (!url.startsWith(root.href) || !url.endsWith(".tsx")) return next(url, context);
    const { outputText } = ts.transpileModule(readFileSync(new URL(url), "utf8"), {
      fileName: url, compilerOptions: { jsx: ts.JsxEmit.ReactJSX, module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
    });
    return { shortCircuit: true, format: "module", source: outputText };
  },
});

const { readPersonalLetter, savePersonalLetter } = await import("@/features/guests/server/personal-letter");
test("legacy values including future, malformed or ambiguous envelopes survive editing and clearing", () => {
  for (const raw of [null, "", "Старый текст", '{"text":"Не письмо","legacy":null}',
    'vowly:guest-letter:v2:{"text":"Будущее","legacy":null}', "vowly:guest-letter:v1:{",
    'vowly:guest-letter:v1:{"text":"Не письмо","legacy":null,"extra":1}']) {
    assert.equal(readPersonalLetter(raw), null);
    assert.equal(savePersonalLetter(raw, null), raw);
    const first = savePersonalLetter(raw, "Привет!");
    const next = savePersonalLetter(first, "Ждём вас!");
    assert.equal(readPersonalLetter(next), "Ждём вас!");
    assert.equal(savePersonalLetter(next, null), raw);
  }
});

test("personal VOW letters never enter shared props, metadata, previews or a different wedding", async () => {
  const invitation = {
    currentTheme: "EDITORIAL", photoComposer: { edition: "VOW" }, platformContent: { greetingEnabled: true },
    weddingDate: "2020-05-01", partnerOneName: "Вера", partnerTwoName: "Ян", postWeddingAutoEnabled: false,
  };
  const site = {
    id: "site", slug: "vow", userId: "owner", pinCode: null, status: "PUBLISHED",
    createdAt: new Date(), publishedAt: new Date(), publishedSnapshot: { invitation },
  };
  const guests = [
    { id: "a", siteId: "site", magicToken: "first", name: "Ольга", isCouple: false, salutation: "Здравствуй!",
      message: savePersonalLetter("Старое значение", "Для Ольги") },
    { id: "b", siteId: "site", magicToken: "second", name: "Аня", partnerName: "Иван", isCouple: true,
      message: savePersonalLetter(null, "Для пары") },
    { id: "c", siteId: "other", magicToken: "third", message: savePersonalLetter(null, "Чужое") },
  ];
  let reads = 0;
  globalThis.__letterDb = {
    weddingSite: { findUnique: async () => site },
    guest: { findFirst: async ({ where, select }) => {
      const row = guests.find(g => Object.entries(where).every(([key, value]) => g[key] === value));
      if (!row) return null;
      if (select.message) reads++;
      return Object.fromEntries(Object.keys(select).filter(key => select[key]).map(key => [key, row[key]]));
    } },
  };
  const { default: page, generateMetadata } = await import("../src/app/wedding/[slug]/page.tsx");
  const props = query => ({ params: Promise.resolve({ slug: site.slug }), searchParams: Promise.resolve(query) });
  const view = async (guest, extra = {}) => (await page(props({ guest, ...extra }))).props;
  assert.equal((await view()).personalizedGuest, null);
  assert.equal((await view("first", { preview: "1" })).personalizedGuest, null);
  for (const token of ["third", "invalid", " ", ["first", "second"]]) await assert.rejects(view(token), /not found/);
  const metadata = await generateMetadata(props({ guest: "second" }));
  assert.ok(metadata.openGraph);
  assert.deepEqual(metadata, await generateMetadata(props({})));
  for (const override of [
    { currentTheme: "WHISPER" }, { photoComposer: { edition: "SCARF" } }, { hiddenBlocks: ["WELCOME"] },
    { platformContent: { greetingEnabled: false } }, { postWeddingMode: true }, { postWeddingAutoEnabled: true },
  ]) {
    site.publishedSnapshot.invitation = { ...invitation, ...override };
    assert.equal((await view("first")).personalizedGuest.personalLetter, undefined);
  }
  site.publishedSnapshot.invitation = invitation;
  site.status = "DRAFT";
  await assert.rejects(view("first"), /not found/);
  site.status = "PUBLISHED";
  site.pinCode = "0000";
  assert.equal((await view("first")).pinLength, 4);
  assert.equal(reads, 0);
  const { weddingAccessCookieName, createWeddingAccessToken } = await import("@/features/wedding/server/private-access");
  jar.set(weddingAccessCookieName(site.id), { value: createWeddingAccessToken(site.id, site.pinCode) });
  const single = await view("first");
  assert.equal(single.personalizedGuest.salutation, "Здравствуй!");
  assert.equal(single.personalizedGuest.personalLetter, "Для Ольги");
  assert.doesNotMatch(JSON.stringify(single), /Старое значение|Для пары|Чужое|guest-letter/);
  assert.doesNotMatch(JSON.stringify(single.initialData), /Для Ольги/);
  const pair = await view("second");
  assert.equal(pair.personalizedGuest.personalLetter, "Для пары");
  assert.doesNotMatch(JSON.stringify(pair), /Для Ольги|Чужое|guest-letter/);
  assert.equal(reads, 2);
});
