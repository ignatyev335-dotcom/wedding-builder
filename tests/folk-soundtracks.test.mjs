import test from "node:test";
import assert from "node:assert/strict";
import { registerHooks } from "node:module";
const src = new URL("../src/", import.meta.url);
registerHooks({resolve(specifier, context, next) {
  if (!specifier.startsWith("@/")) return next(specifier, context);
  return { url:new URL(specifier.slice(2) + ".ts",src).href,shortCircuit:true };
}});

test("three different folk soundtracks are selectable and each demonstration has its intended recording",async()=>{
  const { folkSoundtracks } = await import("@/features/onboarding/lib/folk-soundtracks");
  const { getEditorialTheme } = await import("@/features/onboarding/lib/editorial-themes");
  assert.equal(Object.keys(folkSoundtracks).length,3);
  assert.equal(new Set(Object.values(folkSoundtracks).map(track=>track.id)).size,3);
  assert.equal(new Set(Object.values(folkSoundtracks).map(track=>track.fileUrl)).size,3);
  for (const [slug, track] of [
    ["red-window",folkSoundtracks.honey],
    ["silver-frost",folkSoundtracks.silver],
    ["linen-vow",folkSoundtracks.thread],
  ]) {
    assert.equal(getEditorialTheme(slug)?.music.title,track.title);
    assert.equal(getEditorialTheme(slug)?.music.url, track.fileUrl);
  }
  assert.equal(getEditorialTheme("lacquer-roses")?.music.url,"/vowly/audio/letter.mp3");
});
