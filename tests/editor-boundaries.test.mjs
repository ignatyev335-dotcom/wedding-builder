import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { dirname, join, relative, resolve, sep } from "node:path";
import test from "node:test";
import ts from "typescript";

test("the builder core and invitation renderers do not import the editor shell", () => {
  const src = resolve(import.meta.dirname, "../src");
  const roots = [join(src, "features/constructor"), join(src, "invitations")];
  const studio = join(src, "features/studio");
  const violations = [];
  for (const core of roots) for (const name of readdirSync(core, {recursive:true})) {
    if (!/\.tsx?$/.test(name)) continue;
    const file = join(core, name);
    const code = readFileSync(file, "utf8");
    for (const {fileName} of ts.preProcessFile(code, true, true).importedFiles) {
      const target = fileName.startsWith("@/")
        ? resolve(src, fileName.slice(2)) : resolve(dirname(file), fileName);
      if (target.startsWith(studio + sep)) violations.push(relative(src, file) + " -> " + fileName);
    }
  }
  assert.deepEqual(violations, []);
});

test("studio crop gestures do not depend on specific invitation artwork", () => {
  const file = resolve(import.meta.dirname, "../src/features/studio/cover-crop-editor.tsx");
  const imports = ts.preProcessFile(readFileSync(file, "utf8"), true, true).importedFiles;
  for (const {fileName} of imports) {
    if (fileName.startsWith("@/invitations/")) {
      assert.match(fileName, /^@\/invitations\/(registry|cover-frame|cover-art)$/);
    }
  }
});
