import test from "node:test";
import assert from "node:assert/strict";
import { plan, fingerprint, submit } from "../scripts/indexnow.mjs";

const base = "https://parazovet.ru";
const page = base + "/articles/guests-rsvp";
const other = base + "/tools/budget";

test("baseline selects only the recent pilot, later releases send deltas once", () => {
  const initial = { [page]: "a", [other]: "b" };
  assert.deepEqual(plan(null, initial), [page]);
  assert.deepEqual(plan(initial, initial), []);
  assert.deepEqual(plan(initial, { [page]: "b", [other]: "b" }), [page]);
  assert.deepEqual(plan({ [page]: "a" }, initial), [other]);
  assert.deepEqual(plan(initial, { [other]: "b" }), [page]);
});

test("reject private URLs, foreign hosts, query strings and path traversal", () => {
  for (const url of [base + "/wedding/foo", base + "/demo/../admin", page + "?id=1", page.replace(".ru", ".com")]) {
    assert.throws(() => plan({}, { [url]: "a" }));
  }
});

test("ignore build scripts and class names, detect text changes", () => {
  const html = '<main class="a">One</main><script>1</script>';
  assert.equal(fingerprint(html), fingerprint('<main class="b">One</main><script>2</script>'));
  assert.notEqual(fingerprint(html), fingerprint("<main>Two</main>"));
});

test("failed requests never count as accepted", async () => {
  await assert.rejects(submit([page], "test-key", async () => ({ status: 429 })));
  assert.equal(await submit([page], "test-key", async (_, options) => {
    assert.deepEqual(JSON.parse(options.body).urlList, [page]);
    return { status: 202 };
  }), 202);
});
