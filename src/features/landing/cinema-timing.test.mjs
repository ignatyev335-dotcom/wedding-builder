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

test("every chapter begins and reverses promptly during a 760 ms eased move", () => {
  // A deliberately gentle smoothstep driver: at 120 ms it has consumed only
  // 6.7% of the progress span, so a hidden scene lead-in is easy to catch.
  const elapsed = 120 / 760;
  const spent = elapsed * elapsed * (3 - 2 * elapsed);
  assert.ok(cinemaFrame(.25 * spent, 0).open > .01, "the hinge has already started");
  assert.ok(cinemaFrame(.25 * (1 - spent), 0).portraitClose < 1, "the portrait starts its return dolly");
  for (const [from, previous, next] of [[.25, "envelope", "collection"], [.50, "collection", "messages"], [.75, "messages", "memory"]]) {
    const start = cinemaFrame(from + .25 * spent, 0);
    const reverse = cinemaFrame(from + .25 * (1 - spent), 0);
    assert.ok(start[next] > .035, next + " is visible within 120 ms");
    assert.ok(reverse[previous] > .035, previous + " is visible within 120 ms going backward");
    const middle = cinemaFrame(from + .125, 0);
    assert.equal(middle[previous], .5);
    assert.equal(middle[next], .5);
  }
  for (let i = 0; i <= 25; i++) {
    const f = cinemaFrame(.25 + i / 100, 0);
    assert.equal(f.portraitOpacity, 1, "the same portrait remains solid in the move to the design fan");
  }
});

test("the moving print keeps orthogonal axes and exact keyframe transforms", async () => {
  const { blendPose, pose } = await import("./cinema-geometry.ts");
  const a = pose(.14,.37,.31,.16,-.19,.12,1.36);
  const b = pose(.03,-.07,.27,.15,-.03,-.05,1.08);
  assert.deepEqual(blendPose(a,b,0), a);
  assert.deepEqual(blendPose(a,b,1), b);
  for (const x of [.02,.12,.33,.5,.75,.91,.98]) {
    const m = blendPose(a,b,x);
    const axes = [0,4,8].map(i => m.slice(i,i+3));
    const scale = 1.36 + (1.08 - 1.36) * x;
    for (const axis of axes) assert.ok(Math.abs(Math.hypot(...axis)-scale)<1e-6);
    for (const [u,v] of [[0,1],[1,2],[0,2]])
      assert.ok(Math.abs(axes[u].reduce((n,c,i)=>n+c*axes[v][i],0))<1e-6);
    assert.ok(Math.abs(m[12]-(a[12]+(b[12]-a[12])*x))<1e-6);
  }
});
