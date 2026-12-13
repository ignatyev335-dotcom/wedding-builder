import test from "node:test";
import assert from "node:assert/strict";
import { registerHooks } from "node:module";
const src = new URL("../src/", import.meta.url);
registerHooks({resolve(specifier, context, next) {
  return specifier.startsWith("@/")
    ? { url: new URL(specifier.slice(2) + ".ts", src).href, shortCircuit: true }
    : next(specifier, context);
}});
const { editorialThemes } = await import("@/features/onboarding/lib/editorial-themes");
const { makeEditorialDemo } = await import("@/features/onboarding/lib/editorial-demo");

test("all demonstrations have an ordered wedding programme and the cover announces the ceremony, not arrival", () => {
  for (const theme of editorialThemes) {
    const demo = makeEditorialDemo(theme);
    const times = demo.timelineEvents.map(entry => entry.time);
    assert.ok(times.every((time, i) => i === 0 || time > times[i-1]), theme.slug + " has an implausible programme");
    assert.equal(demo.ceremonyTime, times[1], theme.slug + " mismatched ceremony time");
  }
});
