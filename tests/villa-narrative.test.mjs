import test from "node:test";
import assert from "node:assert/strict";
import {registerHooks} from "node:module";
const source = new URL("../src/", import.meta.url);
registerHooks({resolve(specifier, context, next) {
  return specifier.startsWith("@/")
    ? {url:new URL(specifier.slice(2)+".ts",source).href,shortCircuit:true}
    : next(specifier, context);
}});
const { villaNarrativeOrder } = await import("@/features/constructor/lib/villa-narrative-order");

test("pair the calendar with the first visible timer, without a duplicate", () => {
  assert.deepEqual(villaNarrativeOrder(["GALLERY","COUNTDOWN","RSVP"], ["RSVP","COUNTDOWN"], true), [
    { type:"date", calendar:true, timer:true }, { type:"chapter", key:"RSVP" },
  ]);
});
test("use the preset author's order when the couple kept an untouched default", () => {
  assert.deepEqual(villaNarrativeOrder([], ["COUNTDOWN","GALLERY","TIMELINE","RSVP","MAP"], true), [
    { type:"date",calendar:true,timer:true }, { type:"chapter",key:"TIMELINE" }, { type:"chapter",key:"GALLERY" },
    { type:"chapter",key:"MAP" }, { type:"chapter",key:"RSVP" },
  ]);
});
test("respect modifications to chapter order, even when the calendar and timer are separated", () => {
  assert.deepEqual(villaNarrativeOrder(["GALLERY","RSVP","COUNTDOWN","RSVP"], ["RSVP","GALLERY","COUNTDOWN"], true), [
    { type:"date", calendar:true, timer:false }, { type:"chapter", key:"GALLERY" }, { type:"chapter", key:"RSVP" },
    { type:"date",calendar:false,timer:true },
  ]);
});
test("hidden greeting and countdown leave no phantom date or placeholder chapter", () => {
  assert.deepEqual(villaNarrativeOrder(["COUNTDOWN","RSVP"], ["RSVP"], false), [
    { type:"chapter",key:"RSVP" },
  ]);
  assert.deepEqual(villaNarrativeOrder([], ["COUNTDOWN"], false), [
    { type:"date",calendar:false,timer:true },
  ]);
});
