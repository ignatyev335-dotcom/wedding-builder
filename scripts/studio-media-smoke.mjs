import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";

const origin = new URL(process.argv[2]).origin;
assert.equal(new URL(origin).hostname, "127.0.0.1");
assert.equal(process.env.VOWLY_DISPOSABLE_DB, "1");
let cookie = "";
async function api(path, method = "GET", data, expected = 200) {
  const r = await fetch(origin + path, { method, headers: { origin, cookie, "content-type": "application/json" },
    body: JSON.stringify(data) });
  if (r.headers.getSetCookie().length) cookie = r.headers.getSetCookie().map(s => s.split(";")[0]).join("; ");
  assert.equal(r.status, expected, method + " " + path + " returned " + r.status);
  return r.json();
}
const site = await api("/api/wedding-sites", "POST", {
  partnerOneName: "Анна", partnerTwoName: "Иван", ceremonyTime: "16:00", weddingDate: "2030-07-14",
  theme: "EDITORIAL", templateStyle: "in-frame", modules: ["RSVP", "MAP"], acceptedTerms: true,
}, 201);
const path = "/api/wedding-sites/" + site.id;
const photo = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jC1sAAAAASUVORK5CYII=";
const dir = "public/vowly/audio/";
const bytes = readFileSync(dir + readdirSync(dir).find(s => s.endsWith(".mp3")));
const mp3 = "data:audio/mpeg;base64," + bytes.toString("base64");
async function save(changes, expected = 200) {
  const draft = await api(path);
  return api(path + "/content", "PATCH", { ...draft, designThemeId: null, decorativeAssetId: null, ...changes }, expected);
}
await save({ heroImageDesktop: photo, heroImageMobile: photo, galleryPhotos: [photo], venuePhoto: photo,
  customMusicName: "test.mp3", customMusicDataUrl: mp3, musicTrack: null });
const draft = await api(path);
const url = draft.heroImageDesktop;
assert.ok(url.startsWith("/api/invitation-media/" + site.slug + "/"));
assert.equal(url, draft.heroImageMobile);
assert.equal(url, draft.galleryPhotos[0]);
assert.equal(url, draft.venuePhoto);
assert.ok(draft.customMusicDataUrl.endsWith(".mp3"));
const get = (url, headers = {}) => fetch(origin + url, { headers });
assert.equal((await get(url)).status, 404);
assert.equal((await get(url, { cookie })).status, 200);
await save({ heroImageDesktop: url.replace(site.slug, "wrong") }, 400);
await save({ customMusicDataUrl: "data:audio/mpeg;base64,AAAA" }, 400);
await api(path, "PATCH", { status: "PUBLISHED", draftVersion: draft.draftVersion });
assert.equal((await get(url)).status, 200);
assert.equal((await get(draft.customMusicDataUrl)).status, 404);
await save({ photoComposer: { palette: "IVORY", overlay: "SOFT", caption: "PLAIN", textMode: "DETAILS",
  customText: "", desktop: null, mobile: null, soundtrack: true } });
const audio = await get(draft.customMusicDataUrl, { range: "bytes=10-79" });
assert.equal(audio.status, 206);
assert.deepEqual(Buffer.from(await audio.arrayBuffer()), bytes.subarray(10, 80));
assert.equal((await get(draft.customMusicDataUrl, { range: "bytes=9999999-" })).status, 416);
await save({ isPrivate: true, pinCode: "1234" });
assert.equal((await get(url)).status, 404);
assert.equal((await get(url, { cookie })).status, 200);
const other = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVQIHWP4z8DwHwAFgAI/ScLttAAAAABJRU5ErkJggg==";
await save({ isPrivate: false, pinCode: "", heroImageDesktop: other, heroImageMobile: other,
  coverPhoto: other, venuePhoto: null, galleryPhotos: [] });
assert.equal((await get(url)).status, 404);
assert.equal((await get((await api(path)).heroImageDesktop)).status, 200);
console.log("PASS private storage, deduplication, publish, MP3 ranges, PIN, replacement");
