import assert from "node:assert/strict";
import test from "node:test";

const { cinemaFrame } = await import("./cinema-timing.ts");

test("scroll anchors isolate the envelope, collection, replies and memory scenes", () => {
  for (const [phase, active] of [[0,"envelope"],[.25,"envelope"],[.5,"collection"],[.75,"messages"],[1,"memory"]]) {
    const frame = cinemaFrame(phase, 0);
    for (const shot of ["envelope", "collection", "messages", "memory"]) {
      assert.equal(frame[shot], shot === active ? 1 : 0, String(phase) + ": " + shot);
    }
  }
  assert.equal(cinemaFrame(0,0).reveal,0);
  assert.equal(cinemaFrame(0,1).reveal,1);
  assert.equal(cinemaFrame(.25,0).open,1);
  assert.equal(cinemaFrame(0,1).portraitClose,0, "Manual opening keeps the establish shot");
  assert.ok(cinemaFrame(.18,0).portraitClose > 0);
  assert.equal(cinemaFrame(.25,0).portraitClose,1, "The next chapter gets a full portrait dolly");
});

test("forward and backward scrubbing produce the same frame and crossfade mass", () => {
  const coordinates = Array.from({length:301}, (_,i) => i/300);
  const forward = coordinates.map(p => cinemaFrame(p, .16));
  const back = coordinates.reverse().map(p => cinemaFrame(p, .16)).reverse();
  assert.deepEqual(back, forward);
  for (const f of forward) assert.ok(Math.abs(f.envelope + f.collection + f.messages + f.memory - 1) < 1e-8);
  assert.deepEqual(cinemaFrame(NaN, Infinity),cinemaFrame(0,0));
});
