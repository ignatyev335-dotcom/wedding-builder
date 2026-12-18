import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdir, mkdtemp, readdir, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { prune } from "../deploy/prune-media.mjs";

test("media cleanup waits a week, respects restored and archived sites, fails closed on DB errors", async t => {
  const root = await mkdtemp(join(tmpdir(), "invitation-test-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  const dir = join(root, "c".repeat(25));
  const file = "a".repeat(64) + ".jpg";
  await mkdir(dir);
  await writeFile(join(dir, file), "test");
  const later = Date.now() + 8 * 86400000;
  assert.equal(await prune(root, () => false), 0);
  assert.equal(await prune(root, () => false), 0);
  await assert.rejects(prune(root, () => { throw Error("offline"); }, later));
  assert.equal(await prune(root, () => ({ status: "ARCHIVED" }), later), 0);
  assert.deepEqual(await readdir(dir), [file]);
  assert.equal(await prune(root, () => false), 0);
  assert.equal(await prune(root, () => false, later), 1);
  assert.deepEqual(await readdir(root), []);
});
