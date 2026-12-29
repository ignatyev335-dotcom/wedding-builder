import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { registerHooks } from "node:module";
import test from "node:test";
import sharp from "sharp";
import ts from "typescript";

// Real page metadata, publication policy and image handler. No server, DB or sessions.
const src = new URL("../src/", import.meta.url);
const slug = "sofiya-roman-31ccaa";
const guest = { name: "Гость", magicToken: "personal-token", id: "guest-id" };
let site;
const selectFields = (row, { where, select }) =>
  Object.entries(where).every(([key, value]) => Object.is(row[key]?.valueOf(), value?.valueOf()))
    ? Object.fromEntries(Object.keys(select).map(key => [key, row[key]])) : null;
globalThis.__cardDb = {
  weddingSite: {
    findUnique: async query => selectFields(site, query),
    findMany: async query => [selectFields(site, query)].filter(Boolean),
  },
  guest: { findFirst: async ({ where }) => where.magicToken === guest.magicToken && where.siteId === site.id ? guest : null },
};
const stubs = new Map([
  ["@/lib/prisma", "export const prisma = globalThis.__cardDb"],
  ["next/headers", "export const cookies = () => { throw Error('unexpected cookie') }"],
  ["next/navigation", "export const notFound = () => { throw Error('not found') }"],
  ["@/lib/auth/admin-session", "export const getCurrentAdmin = () => { throw Error('unexpected admin') }"],
  ["@/lib/auth/session", "export const getCurrentUser = () => { throw Error('unexpected session') }"],
  ["@/features/constructor/ui/public-invitation", "export const PublicInvitation = () => null"],
  ["@/features/wedding/ui/private-wedding-gate", "export const PrivateWeddingGate = () => null"],
]);
registerHooks({
  resolve(name, context, next) {
    if (stubs.has(name)) return { shortCircuit: true, url: "data:text/javascript," + encodeURIComponent(stubs.get(name)) };
    if (name.startsWith("@/")) return { shortCircuit: true, url: new URL(name.slice(2) + ".ts", src).href };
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
const page = await import("../src/app/wedding/[slug]/page.tsx");
const { defaultPhotoComposer, wholePhotoCrop } = await import("@/features/constructor/lib/photo-composer");

function publish(overrides = {}) {
  const invitation = {
    slug, partnerOneName: "София", partnerTwoName: "Роман", weddingDate: "2099-07-14",
    currentTheme: "EDITORIAL", photoComposer: { ...defaultPhotoComposer, edition: "LILAC" },
    platformContent: {}, moduleVisibility: {}, hiddenBlocks: ["GALLERY"], timelineEvents: [],
    galleryPhotos: ["hidden-photo"], venueName: "secret-venue", ...overrides,
  };
  site = {
    slug, id: "internal-id", status: "PUBLISHED", pinCode: null, createdAt: new Date("2026-03-04"),
    publishedAt: new Date("2026-03-05"), updatedAt: new Date("2026-03-06"),
    publishedSnapshot: { version: 1, invitation, crew: ["private-crew"] },
  };
  return invitation;
}
const props = query => ({ params: Promise.resolve({ slug }), searchParams: Promise.resolve(query) });
const metadata = (query = {}) => page.generateMetadata(props(query));
const imageUrl = async () => (await metadata()).openGraph.images[0].url;
async function requestImage(url) {
  const { GET } = await import("../src/app/api/wedding-card/[key]/route.ts");
  return GET(new Request(url), { params: Promise.resolve({ key: new URL(url).pathname.split("/").pop() }) });
}

test("common and valid personal links share only public couple metadata", async () => {
  publish({ blockOrder: ["WELCOME","CALENDAR","COUNTDOWN"] });
  assert.equal(typeof page.generateMetadata, "function");
  const meta = await metadata();
  assert.deepEqual(meta.robots, { index: false, follow: false, noarchive: true });
  assert.equal(meta.referrer, "no-referrer");
  assert.match(meta.openGraph.title, /София и Роман/);
  assert.match(meta.openGraph.description, /14 июля 2099/);
  const image = meta.openGraph.images[0];
  assert.match(image.url, /^https:\/\/parazovet\.ru\/api\/wedding-card\/[a-zA-Z0-9_-]+\.jpg$/);
  assert.doesNotMatch(image.url, /internal-id|sofiya|roman|2099|guest|token|pin/i);
  assert.equal(meta.twitter.images[0].url, image.url);
  assert.deepEqual(await metadata({ guest: guest.magicToken }), meta);
  assert.doesNotMatch(JSON.stringify(meta), /Гость|personal-token|private-crew|secret-venue|hidden-photo/);
  assert.equal((await page.default(props({ guest: guest.magicToken }))).props.personalizedGuest.name, guest.name);
  assert.equal((await page.default(props({}))).props.personalizedGuest, null);
  for (const query of [{ preview: "1" }, { guest: "" }, { guest: ["token"] }, { guest: "invalid" }]) {
    assert.equal((await metadata(query)).openGraph, undefined);
    if ("guest" in query) await assert.rejects(page.default(props(query)), /not found/);
  }
});

test("revoked and broken publications never expose even a previously rendered image", async () => {
  publish();
  const url = await imageUrl();
  const live = await requestImage(url);
  assert.equal(live.status, 200);
  assert.match(live.headers.get("cache-control"), /no-store/);
  assert.match(live.headers.get("x-robots-tag"), /noindex/);
  assert.equal(live.headers.get("content-type"), "image/jpeg");
  const info = await sharp(await live.arrayBuffer()).metadata();
  assert.deepEqual([info.width, info.height, info.format], [1200, 630, "jpeg"]);
  assert.equal(info.exif, undefined);
  for (const change of [
    { status: "DRAFT" }, { status: "ARCHIVED" }, { pinCode: "1234" }, { publishedSnapshot: null },
    { publishedSnapshot: { version: 2 } }, { publishedSnapshot: { version: 1, invitation: {} } },
  ]) {
    publish();
    Object.assign(site, change);
    assert.equal((await metadata()).openGraph, undefined);
    const denied = await requestImage(url);
    assert.equal(denied.status, 404);
    assert.match(denied.headers.get("cache-control"), /no-store/);
    assert.equal(await denied.text(), "");
  }
  publish();
  assert.equal((await requestImage(url + "?guest=personal-token")).status, 404);
  assert.equal((await requestImage(url.replace(/.\.jpg$/, "!.jpg"))).status, 404);
  site.publishedSnapshot.invitation.partnerOneName = "Лена";
  assert.notEqual(await imageUrl(), url);
  assert.equal((await requestImage(url)).status, 404);
});

test("after the event only the enabled thank-you page changes the card", async () => {
  const data = publish({ weddingDate: "2020-05-01", postWeddingPhotoUrl: "https://private.invalid/" });
  const before = await metadata();
  assert.match(before.openGraph.description, /Приглашение/);
  data.postWeddingAutoEnabled = true;
  const after = await metadata();
  assert.match(after.openGraph.description, /Спасибо/);
  assert.notEqual(after.openGraph.images[0].url, before.openGraph.images[0].url);
  assert.doesNotMatch(JSON.stringify(after), /private\.invalid/);
});

async function picture(width = 64, height = 80, background = "#20bb40") {
  return sharp({ create: { width, height, channels: 3, background } }).png().toBuffer();
}
const inline = bytes => "data:image/png;base64," + bytes.toString("base64");

test("only bounded raster bytes from this publication's own media directory or inline cover", async t => {
  const { mkdtemp, mkdir, writeFile, rm } = await import("node:fs/promises");
  const { tmpdir } = await import("node:os");
  const { join } = await import("node:path");
  const { storeMedia } = await import("@/features/wedding/server/media");
  const { portrait } = await import("@/features/wedding/server/og/portrait");
  const root = await mkdtemp(join(tmpdir(), "vowly-card-"));
  process.env.WEDDING_MEDIA_DIR = root;
  t.after(async () => {
    delete process.env.WEDDING_MEDIA_DIR;
    await rm(root, { recursive: true, force: true });
  });
  const image = inline(await picture());
  const data = publish({ heroImageDesktop: image });
  const read = source => portrait({ source }, site, 100, 120);
  assert.ok(await read(image));
  for (const format of ["webp", "jpeg"]) {
    const bytes = await sharp(await picture()).toFormat(format).toBuffer();
    assert.ok(await read("data:image/" + format + ";base64," + bytes.toString("base64")));
  }
  await storeMedia(data, site);
  const local = data.heroImageDesktop;
  assert.ok(await read(local));
  const file = local.split("/").pop();
  for (const unsafe of [
    local.replace(slug, "another-site"), local + "?extra", local.replace(file, "../" + file),
    "file:///etc/passwd", join(root, site.id, file), "https://example.invalid/photo.jpg",
    inline(Buffer.from("<svg xmlns='http://www.w3.org/2000/svg'/>")), image + "!", inline(await picture(4100, 4100)),
  ]) assert.equal(await read(unsafe), null, unsafe.slice(0, 60));
  await writeFile(join(root, site.id, file), await picture(10, 10));
  assert.equal(await read(local), null);
  await mkdir(join(root, "other"));
  await writeFile(join(root, "other", file), await picture());
  assert.equal(await portrait({ source: local }, { ...site, id: "other" }, 80, 80), null);
});

test("hidden content and old covers never supply the thank-you portrait", async () => {
  const { weddingCard } = await import("@/features/wedding/server/og/card");
  const data = publish({ weddingDate: "2020-05-01", heroImageDesktop: "cover", postWeddingHeroImage: "after" });
  assert.equal(weddingCard(site, data).source, "cover");
  data.postWeddingAutoEnabled = true;
  assert.equal(weddingCard(site, data).source, "after");
  data.postWeddingHeroImage = null;
  assert.equal(weddingCard(site, data).source, "");
  data.photoComposer.textMode = "HIDDEN";
  assert.equal((await metadata()).openGraph, undefined);
});

test("each selectable edition renders distinct JPEGs, with and without a cover", async () => {
  const { selectableEditorialThemes } = await import("@/features/onboarding/lib/editorial-themes");
  const { editionForSlug } = await import("@/invitations/registry");
  const photo = inline(await picture(320, 420));
  const seen = new Set();
  for (const { slug: design } of selectableEditorialThemes) {
    const data = publish({ photoComposer: { ...defaultPhotoComposer, edition: editionForSlug(design) } });
    for (const cover of [null, photo]) {
      data.heroImageMobile = cover;
      const response = await requestImage(await imageUrl());
      assert.equal(response.status, 200, design);
      const bytes = Buffer.from(await response.arrayBuffer());
      assert.ok(bytes.length < 500_000);
      const pixels = await sharp(bytes).resize(60, 32).removeAlpha().raw().toBuffer();
      assert.equal(seen.has(pixels.toString("base64")), false, design);
      seen.add(pixels.toString("base64"));
    }
  }
});

test("portrait pixels switch only at the enabled transition, not on a guest or draft flag", async () => {
  const red = inline(await picture(200, 300, "#ff0000"));
  const blue = inline(await picture(200, 300, "#0000ff"));
  const data = publish({
    partnerOneName: "Саша & <span>", partnerTwoName: "Александра-Виктория",
    weddingDate: "2020-05-01", heroImageDesktop: red, postWeddingHeroImage: blue,
    photoComposer: { ...defaultPhotoComposer, edition: "MINIMAL" },
  });
  async function color() {
    const response = await requestImage(await imageUrl());
    assert.equal(response.status, 200);
    return sharp(await response.arrayBuffer()).extract({ left: 890, top: 310, width: 1, height: 1 }).raw().toBuffer();
  }
  assert.ok((await color())[0] > 240);
  data.postWeddingAutoEnabled = true;
  assert.ok((await color())[2] > 240);
  data.postWeddingHeroImage = "https://third-party.invalid/after.jpg";
  const fallback = await color();
  data.postWeddingHeroImage = null;
  assert.deepEqual(await color(), fallback);
});

test("closing the invitation while a card is rendering also revokes the response", async t => {
  publish();
  const url = await imageUrl();
  const db = globalThis.__cardDb.weddingSite;
  const findMany = db.findMany;
  t.mock.method(db, "findMany", async query => {
    const rows = await findMany(query);
    site.pinCode = "7890";
    return rows;
  });
  assert.equal((await requestImage(url)).status, 404);
});

test("photo strip follows the guest's first frame and its own crop", async () => {
  const { weddingCard } = await import("@/features/wedding/server/og/card");
  const crops = [{ x: .3, y: .4 }, { x: .8, y: .2 }];
  const data = publish({
    heroImageDesktop: "first", heroImageMobile: "other", stripPhotos: ["second"],
    photoComposer: { ...defaultPhotoComposer, edition: "KADR", stripCrops: crops },
  });
  assert.equal(weddingCard(site, data).source, "first");
  data.heroImageDesktop = data.heroImageMobile = null;
  assert.equal(weddingCard(site, data).source, "second");
  assert.deepEqual(weddingCard(site, data).crop, crops[1]);
});

test("Vow link cards render the stationery with and without a first portrait, keeping the couple's lines private", async () => {
  const { weddingCard } = await import("@/features/wedding/server/og/card");
  const crop = {x:.5, y:.35, zoom:1.2};
  const source = inline(await picture(80,160));
  for (const photo of [null,source]) {
    const data = publish({
      heroImageDesktop:photo, heroImageMobile:null, coverPhoto:null, stripPhotos:photo ? [source,source] : [],
      photoComposer:{...defaultPhotoComposer,edition:"VOW",stripCrops:[crop],vowLines:["one secret","another secret"]},
    });
    const card = weddingCard(site,data);
    assert.equal(card.design,"do-vstrechi");
    assert.equal(card.source,photo ?? "");
    if (photo) assert.deepEqual(card.crop,crop);
    assert.doesNotMatch(JSON.stringify(card),/secret/);
    const response = await requestImage(await imageUrl());
    assert.equal(response.status,200);
    const image = await sharp(await response.arrayBuffer()).metadata();
    assert.deepEqual([image.width,image.height],[1200,630]);
  }
});

for (const [slug,edition] of [["vashe-mesto","TABLE"],["okna-naprotiv","WINDOWS"],["gorko","KISS"],["dva-lebedya","LAKE"],["v-tsvetu","BLOOM"],["do-luny-i-obratno","LUNA"]])
test(edition+" link cards use the illustration or mobile portrait and never a gallery image or story", async () => {
  const { weddingCard } = await import("@/features/wedding/server/og/card");
  const crop = {x:.5,y:.35,zoom:1.2};
  const source = inline(await picture(80,100));
  for (const photo of [null,source]) {
    const data = publish({
      heroImageDesktop:null, heroImageMobile:photo, coverPhoto:null, galleryPhotos:[source], stripPhotos:[source],
      storyText:"Private memories", photoComposer:{...defaultPhotoComposer,edition,cropMobile:crop,vowStoryIntro:true},
    });
    const card = weddingCard(site,data);
    assert.equal(card.design,slug);
    assert.equal(card.source,photo ?? "");
    if (photo) assert.deepEqual(card.crop,crop);
    assert.doesNotMatch(JSON.stringify(card),/Private memories/);
    const response = await requestImage(await imageUrl());
    assert.equal(response.status,200);
    const image = await sharp(await response.arrayBuffer()).metadata();
    assert.deepEqual([image.width,image.height],[1200,630]);
  }
});

for (const edition of ["KISS", "LAKE", "BLOOM", "LUNA"])
test(edition+" keeps a wide portrait whole, then restores its artwork on the thank-you card", async () => {
  const data = publish({
    partnerOneName: "Макс", partnerTwoName: "Лиза", weddingDate: "2020-05-01",
    blockOrder: ["WELCOME", "CALENDAR"],
    photoComposer: { ...defaultPhotoComposer, edition, cropMobile: wholePhotoCrop },
  });
  async function poster() {
    const response = await requestImage(await imageUrl());
    assert.equal(response.status, 200);
    return sharp(await response.arrayBuffer()).removeAlpha().raw().toBuffer();
  }
  const pixel = (bytes, x, y) => bytes.subarray((y * 1200 + x) * 3, (y * 1200 + x) * 3 + 3);
  const rightHalf = bytes => sharp(bytes, { raw: { width: 1200, height: 630, channels: 3 } })
    .extract({ left: 610, top: 0, width: 590, height: 630 }).resize(60, 64).raw().toBuffer();
  const drawing = await poster();
  const [red, green, blue] = pixel(drawing, 10, 10);
  if (edition === "LAKE") assert.ok(red < 10 && green > 20 && blue > green, "midnight blue sky");
  else if (edition === "LUNA") assert.ok(red < 10 && green < 20 && blue > green, "indigo sky");
  else if (edition === "BLOOM") assert.ok(red > 120 && red < 145 && green > 175 && green < 200 && blue > 225, "summer sky");
  else assert.ok(red > 245 && green > 170 && green < 200 && blue > green, "pink paper");
  assert.match((await metadata()).openGraph.description, /1 мая 2020/);
  data.heroImageMobile = inline(await picture(400, 100, "#00ff00"));
  const photo = await poster();
  assert.ok(pixel(photo, 895, 315)[1] > 245, "mobile photo");
  if (edition === "LAKE" || edition === "LUNA") assert.ok(pixel(photo, 895, 120)[1] < 200, "night sky above the wide photo");
  else if (edition === "BLOOM") assert.ok(pixel(photo, 895, 120)[2] > 190 && pixel(photo, 895, 120)[1] < 225, "sky above the wide photo");
  else assert.deepEqual(pixel(photo, 895, 120), pixel(photo, 10, 10), "no vertical stretch or crop");
  assert.notDeepEqual(await rightHalf(photo), await rightHalf(drawing));
  data.postWeddingAutoEnabled = true;
  const after = await poster();
  assert.deepEqual(await rightHalf(after), await rightHalf(drawing));
  assert.notDeepEqual(after, drawing);
  assert.doesNotMatch((await metadata()).openGraph.description, /2020/);
});

test("fixed artwork uses the visible calendar even with a names-only cover", async () => {
  const data = publish();
  data.photoComposer.textMode = "NAMES";
  assert.doesNotMatch((await metadata()).openGraph.description, /2099/, "legacy calendar stays hidden");
  data.blockOrder = ["WELCOME", "CALENDAR", "COUNTDOWN"];
  const shown = await metadata();
  assert.match(shown.openGraph.description, /14 июля 2099/);
  data.hiddenBlocks.push("CALENDAR");
  const hidden = await metadata();
  assert.doesNotMatch(hidden.openGraph.description, /2099/);
  assert.notEqual(hidden.openGraph.images[0].url, shown.openGraph.images[0].url);
  data.photoComposer.textMode = "DETAILS";
  assert.doesNotMatch((await metadata()).openGraph.description, /2099/);
});
