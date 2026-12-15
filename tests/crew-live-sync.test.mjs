import assert from "node:assert/strict";
import test from "node:test";

const { watchCrewSync } = await import("../src/features/crew/ui/crew-live-sync.ts");

function harness() {
  const page = Object.assign(new EventTarget(), { visibilityState: "visible" });
  const timers = new Map(), timeouts = new Map();
  let id = 0;
  const browser = Object.assign(new EventTarget(), {
    setInterval(fn, ms) { assert.ok(ms >= 3000 && ms <= 8000); timers.set(++id, fn); return id; },
    clearInterval(key) { timers.delete(key); },
    setTimeout(fn) { timeouts.set(++id, fn); return id; },
    clearTimeout(key) { timeouts.delete(key); },
  });
  const visibility = state => { page.visibilityState = state; page.dispatchEvent(new Event("visibilitychange")); };
  const emit = name => browser.dispatchEvent(new Event(name));
  return { page, browser, timers, timeouts, visibility, emit, tick: () => [...timers.values()].forEach(fn => fn()) };
}

test("team sync coalesces events, pauses in hidden tabs and wakes on focus, reconnection or restored pages", async () => {
  const h = harness();
  const signals = [];
  const sync = watchCrewSync(async signal => { signals.push(signal); }, () => assert.fail("unexpected timeout"), false, h);
  assert.equal(signals.length, 0, "initial load already fetched the plan");
  h.tick(); h.tick(); h.emit("focus");
  assert.equal(signals.length, 1, "one snapshot at a time");
  h.visibility("hidden");
  assert.ok(signals[0].aborted);
  h.tick(); h.emit("focus"); h.emit("online"); h.emit("pageshow");
  assert.equal(signals.length, 1);
  h.visibility("visible");
  assert.equal(signals.length, 2);
  await new Promise(resolve => setImmediate(resolve));
  for (const event of ["focus", "online", "pageshow"]) {
    const n = signals.length;
    h.emit(event);
    assert.equal(signals.length, n + 1);
    await new Promise(resolve => setImmediate(resolve));
  }
  sync.stop();
  h.visibility("visible"); h.emit("focus"); h.tick();
  assert.equal(signals.length, 5);
  assert.equal(h.timers.size + h.timeouts.size, 0);
});

test("actions and identity changes invalidate in-flight snapshots even if their response still arrives", async () => {
  const h = harness();
  const pending = [], applied = [];
  const sync = watchCrewSync(async signal => {
    const data = await new Promise(resolve => pending.push(resolve));
    if (!signal.aborted) applied.push(data);
  }, () => assert.fail("unexpected timeout"), true, h);
  assert.equal(pending.length, 1, "team directory loads immediately when opened");
  sync.interrupt();
  h.tick();
  pending[0]("stale");
  await new Promise(resolve => setImmediate(resolve));
  h.tick();
  assert.equal(pending.length, 2, "stale completion cannot release the newer request");
  pending[1]("new");
  await new Promise(resolve => setImmediate(resolve));
  h.tick();
  sync.stop();
  pending[2]("wrong identity");
  await new Promise(resolve => setImmediate(resolve));
  assert.deepEqual(applied, ["new"]);
  assert.equal(h.timers.size + h.timeouts.size, 0);
});

test("a hung request cannot leave the board silently stale forever", () => {
  const h = harness(), signals = [];
  let failed = 0;
  const sync = watchCrewSync(signal => {
    signals.push(signal);
    return new Promise(() => {});
  }, () => failed++, true, h);
  [...h.timeouts.values()][0]();
  assert.equal(failed, 1);
  assert.ok(signals[0].aborted);
  h.tick();
  assert.equal(signals.length, 2);
  sync.stop();
  assert.ok(signals[1].aborted);
  assert.equal(h.timers.size + h.timeouts.size, 0);
});
