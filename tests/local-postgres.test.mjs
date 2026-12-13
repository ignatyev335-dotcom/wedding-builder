import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { pathToFileURL } from "node:url";

const local = "postgresql://dev:secret@127.0.0.1:5432/wedding_builder?schema=public";
const remote = "postgresql://dev:secret@external.invalid/wedding_builder";
const inherited = {
  DATABASE_URL: remote, POSTGRES_PRISMA_URL: remote, POSTGRES_URL_NON_POOLING: remote,
};

// Run the actual dev launchers against recording executables, never Prisma, Next or a database.
async function fixture(t) {
  const root = mkdtempSync(join(tmpdir(), "vowly-dev-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  mkdirSync(join(root, "scripts"));
  for (const script of ["local-postgres.mjs", "hot-dev.mjs", "stable-dev.mjs"]) {
    copyFileSync(new URL("../scripts/" + script, import.meta.url), join(root, "scripts", script));
  }
  for (const bin of ["prisma/build/index.js", "next/dist/bin/next"]) {
    const path = join(root, "node_modules", bin);
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, `
      const { DATABASE_URL, POSTGRES_PRISMA_URL, POSTGRES_URL_NON_POOLING } = process.env;
      const row = [process.argv[2], DATABASE_URL, POSTGRES_PRISMA_URL, POSTGRES_URL_NON_POOLING];
      require("node:fs").appendFileSync("calls", JSON.stringify(row) + "\\n");
    `);
  }
  const calls = join(root, "calls");
  return {
    root,
    ...await import(pathToFileURL(join(root, "scripts", "local-postgres.mjs")).href),
    calls: () => existsSync(calls) ? readFileSync(calls, "utf8").trim().split("\n").map(line => JSON.parse(line)) : [],
    launch: (script, env) => spawnSync(process.execPath, ["scripts/" + script], {
      cwd: root, env: { ...inherited, ...env }, encoding: "utf8", timeout: 10000,
    }),
  };
}

test("development cannot implicitly migrate an inherited database outside Windows", {
  skip: process.platform === "win32",
}, async t => {
  const f = await fixture(t);
  for (const script of ["hot-dev.mjs", "stable-dev.mjs"]) {
    const result = f.launch(script, {});
    assert.equal(result.status, 1);
    assert.match(result.stderr, /VOWLY_LOCAL_DATABASE_URL/);
    assert.doesNotMatch(result.stderr, /secret/);
    assert.deepEqual(f.calls(), []);
  }
});

test("the Windows fallback accepts only this checkout's own PostgreSQL cluster", async t => {
  const { root } = await fixture(t);
  const data = join(root, ".local-postgres");
  mkdirSync(data);
  writeFileSync(join(data, "PG_VERSION"), "18");
  // Substitute the binaries in an isolated child so the test cannot launch a real server.
  const probe = `
    import { syncBuiltinESMExports } from "node:module";
    import child from "node:child_process";
    Object.defineProperty(process, "platform", { value: "win32" });
    child.spawn = () => { throw new Error("Unexpected server start"); };
    child.spawnSync = (file, args, options) => {
      if (options.env?.PGHOSTADDR !== "127.0.0.1" || (file.includes("psql") && !args.includes("-X"))) {
        throw new Error("Must isolate PostgreSQL clients from ambient settings");
      }
      if (file.includes("pg_isready")) return { status: 0 };
      if (file.includes("psql") && args.includes("SHOW data_directory")) {
        return { status: 0, stdout: process.env.CLUSTER };
      }
      if (file.includes("psql") && args.at(-1).includes("pg_database")) return { status: 0, stdout: "1" };
      throw new Error("Unexpected command");
    };
    syncBuiltinESMExports();
    const { localDatabaseEnv } = await import("./scripts/local-postgres.mjs");
    console.log(localDatabaseEnv().POSTGRES_URL_NON_POOLING);
  `;
  const check = CLUSTER => spawnSync(process.execPath, ["--input-type=module", "-e", probe], {
    cwd: root, env: { ...inherited, CLUSTER, PGHOSTADDR: "192.0.2.1" }, encoding: "utf8", timeout: 10000,
  });
  const wrong = check(join(root, "unrelated"));
  assert.equal(wrong.status, 1);
  assert.match(wrong.stderr, /cluster/i);
  const own = check(data);
  assert.equal(own.status, 0, own.stderr);
  assert.equal(own.stdout.trim(), "postgresql://vowly@127.0.0.1:55432/wedding_builder?schema=public");
});

test("only explicit loopback development URLs may reach the launchers", async t => {
  const f = await fixture(t);
  for (const url of [
    "", "not a URL", remote, local.replace("127.0.0.1", "127.0.0.1.invalid"),
    local.replace("postgresql:", "http:"), local.replace("wedding_builder", "postgres"),
    local.replace("public", "other"), local + "&host=external.invalid", local + "#private",
  ]) {
    assert.throws(() => f.localDatabaseEnv({ ...inherited, VOWLY_LOCAL_DATABASE_URL: url }), error =>
      error.message.includes("VOWLY_LOCAL_DATABASE_URL") && !error.message.includes("secret"));
  }
  assert.deepEqual(f.calls(), []);
});

test("both dev modes pin Prisma and the app to the same explicit local database", async t => {
  const f = await fixture(t);
  for (const script of ["hot-dev.mjs", "stable-dev.mjs"]) {
    const result = f.launch(script, { VOWLY_LOCAL_DATABASE_URL: local });
    assert.equal(result.status, 0, result.stderr);
  }
  assert.deepEqual(f.calls(), ["migrate", "dev", "migrate", "build", "start"].map(
    command => [command, local, local, local],
  ));
});

test("a missing or changed migration target is rejected before Prisma starts", async t => {
  const f = await fixture(t);
  const env = f.localDatabaseEnv({ VOWLY_LOCAL_DATABASE_URL: local });
  for (const key of ["DATABASE_URL", "POSTGRES_PRISMA_URL", "POSTGRES_URL_NON_POOLING", "VOWLY_LOCAL_DATABASE_URL"]) {
    for (const value of [undefined, remote, local.replace("5432", "5555")]) {
      assert.throws(() => f.applyLocalMigrations({ ...env, [key]: value }), /VOWLY_LOCAL_DATABASE_URL/);
    }
  }
  assert.deepEqual(f.calls(), []);
});
