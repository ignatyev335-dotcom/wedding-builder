import test from "node:test";
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { plan, fingerprint, snapshot, submit } from "../scripts/indexnow.mjs";

const base = "https://parazovet.ru";
const page = base + "/articles/guests-rsvp";
const other = base + "/tools/budget";

test("dynamic demo without build HTML does not block article changes", async t => {
  const root = mkdtempSync(join(tmpdir(), "indexnow-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  mkdirSync(join(root, "articles"));
  writeFileSync(join(root, "articles", "guests-rsvp.html"), "New article");
  const demo = base + "/demo/eshche-kadr";
  const previous = { [base + "/"]: fingerprint("Heading"), [base + "/articles"]: fingerprint("Heading"), [demo]: fingerprint("Demo"), [page]: "old" };
  const xml = Object.keys(previous).map(url => "<loc>" + url + "</loc>").join("");
  const calls = [];
  const current = await snapshot(xml, root, previous, async path => {
    calls.push(path);
    return path.startsWith("/demo/") ? "Demo" : "<h1>Heading</h1>";
  });
  assert.deepEqual(calls, ["/", "/articles", "/demo/eshche-kadr"]);
  assert.deepEqual(plan(previous, current), [page]);
  const updated = await snapshot(xml, root, current, async path => path.startsWith("/demo/") ? "Changed demo" : "<h1>Heading</h1>");
  assert.deepEqual(plan(current, updated), [demo]);
  await assert.rejects(snapshot(xml + "<loc>" + other + "</loc>", root, current, async () => "<h1>Heading</h1>"), { code: "ENOENT" });
});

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

test("the shared journal credit alone does not resubmit all articles", () => {
  const before = "<article><p>Text</p><div>Next</div></article>";
  const after = before.replace("<div>", '<footer class="a" data-journal-credit="true">Journal <time>2026-12-28</time></footer><div>');
  assert.equal(fingerprint(after), fingerprint(before));
  assert.notEqual(fingerprint(after.replace("Text", "Edited")), fingerprint(before));
  assert.notEqual(fingerprint(before + "<footer>Content</footer>"), fingerprint(before));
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

test("dynamic listings notify on changed copy or navigation, ignoring reordered cards", async () => {
  const urls = [base + "/", base + "/articles"];
  const xml = urls.map(url => "<loc>" + url + "</loc>").join("");
  const old = Object.fromEntries(urls.map(url => [url, ""]));
  const take = (previous, copy, last, card) => snapshot(xml, "", previous, async path =>
    path === "/" ? "<h1>" + copy + "</h1>" :
      '<h1>Journal</h1><h2>' + card + '</h2><nav aria-label="Страницы статей">' + last + '</nav>');
  const first = await take(old, "Create", 42, "First");
  assert.deepEqual(plan(old, first), urls);
  assert.deepEqual(plan(first, await take(first, "Create", 42, "Second")), []);
  assert.deepEqual(plan(first, await take(first, "New", 42, "Second")), [urls[0]]);
  assert.deepEqual(plan(first, await take(first, "Create", 43, "Second")), [urls[1]]);
});
