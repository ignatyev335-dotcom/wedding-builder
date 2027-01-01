import test from "node:test";
import assert from "node:assert/strict";
import { tools } from "../src/features/planning/catalog.ts";
import { studioReturnTo } from "../src/lib/auth/studio-return.ts";

test("login preserves the create handoff and private editor return paths", () => {
  for (const path of ["/create?resume=1", "/create?theme=vowly-letter", "/builder/example-12", "/dashboard"]) {
    assert.equal(studioReturnTo(path), path);
  }
});

test("login returns to the current tool, but not a guessed or nested page", () => {
  for (const { slug } of tools) {
    const path = "/tools/" + slug;
    assert.equal(studioReturnTo(path), path);
    assert.equal(studioReturnTo(path + "/other"), null);
  }
  assert.equal(studioReturnTo("/tools/missing"), null);
  assert.equal(studioReturnTo("/tools/toString"), null);
});

test("login rejects external or unrelated callbacks", () => {
  for (const path of ["https://else.test", "//else.test", "/\\else.test", "/%2f%2felse.test", "/api/user", "/builder/a/b", "/dashboard/../", "/create#fragment"]) {
    assert.equal(studioReturnTo(path), path === "/create#fragment" ? "/create" : null);
  }
});
