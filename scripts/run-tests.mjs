import { spawnSync } from "node:child_process";
import { readdirSync } from "node:fs";
import { join, resolve } from "node:path";

const root = resolve(import.meta.dirname, "..");
function testsIn(dir) {
  return readdirSync(join(root, dir), { withFileTypes: true })
    .flatMap(entry => {
      const file = join(dir, entry.name);
      if (entry.isDirectory()) return testsIn(file);
      return entry.name.endsWith(".test.mjs") ? [file] : [];
    });
}

// Scope discovery to tests we own, never App Router's api/admin/settings/test route.
const files = [
  ...["tests", "scripts", "src"].flatMap(testsIn),
  "scripts/test-rsvp.mjs", "scripts/test-rsvp-api.mjs",
].sort();
const run = spawnSync(process.execPath, ["--test", ...files], { cwd: root, stdio: "inherit" });
if (run.error) throw run.error;
process.exit(run.status ?? 1);
