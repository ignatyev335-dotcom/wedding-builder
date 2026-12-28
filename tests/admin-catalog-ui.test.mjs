import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import test from "node:test";

test("retiring materials removes admin writes without disabling constructor music", () => {
  const has = path => existsSync(new URL("../src/app/api/" + path + "/route.ts", import.meta.url));
  assert.equal(has("admin/catalog/templates"), false);
  assert.equal(has("admin/catalog/templates/demo"), false);
  for (const route of ["catalog/tracks", "catalog/tracks/demo", "fonts", "design-themes", "media-assets", "product-visual-config"]) {
    assert.equal(has("admin/" + route), false, route);
  }
  for (const route of ["catalog", "admin/decor", "admin/upload"]) assert.equal(has(route), true, route);
});
