// Opt-in: VOWLY_TEST_PG_BIN=/path/to/postgresql/bin node --test tests/release-schema.postgres.test.mjs
// No caller-supplied database URL. Always start an isolated loopback-only cluster.
import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { randomInt } from "node:crypto";
import { cpSync, mkdirSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { migrationManifest } from "../scripts/release-schema.mjs";

const pg = process.env.VOWLY_TEST_PG_BIN;
const root = fileURLToPath(new URL("../", import.meta.url));
const manifest = migrationManifest();

test("PostgreSQL: verified 13/14/15/16/17/18 → 19, preserved data, wrong-target guard and schema parity", {
  skip: !pg && "Set VOWLY_TEST_PG_BIN for isolated PostgreSQL integration",
  timeout: 120000,
}, async t => {
  const { PrismaClient, ThemeCode } = await import("@prisma/client");
  const temp = mkdtempSync(join(tmpdir(), "vowly-schema-"));
  const cluster = join(temp, "data");
  const port = randomInt(49152, 65536);
  const local = { PATH: process.env.PATH, HOME: temp, CHECKPOINT_DISABLE: "1" };
  const url = db => `postgresql://testuser@127.0.0.1:${port}/${db}?schema=public`;
  const env = (db, direct = db) => ({
    ...local, POSTGRES_PRISMA_URL: url(db), POSTGRES_URL_NON_POOLING: url(direct),
  });
  const control = (...args) => execFileSync(join(pg, "pg_ctl"), ["-D", cluster, "-w", ...args], {env: local});
  execFileSync(join(pg, "initdb"), ["-D", cluster, "-U", "testuser", "--no-locale", "--encoding=UTF8", "--auth=trust"], {env: local});
  control("-l", join(temp, "pg.log"), "-o", `-h 127.0.0.1 -p ${port} -c unix_socket_directories=''`, "start");
  t.after(() => {
    control("-m", "fast", "stop");
    rmSync(temp, {recursive: true, force: true});
  });

  async function connect(name, run) {
    const client = new PrismaClient({datasourceUrl: url(name)});
    try { return await run(client); } finally { await client.$disconnect(); }
  }
  const count = db => connect(db, async client => {
    const [row] = await client.$queryRaw`SELECT COUNT(*)::int AS n FROM "_prisma_migrations"`;
    return row.n;
  });
  function installBaseline(db, n) {
    const folder = join(temp, db);
    mkdirSync(join(folder, "migrations"), {recursive: true});
    for (const path of ["schema.prisma", "migrations/migration_lock.toml", ...manifest.slice(0, n).map(m => "migrations/" + m.name)]) {
      cpSync(join(root, "prisma", path), join(folder, path), {recursive: true});
    }
    execFileSync(process.execPath, [
      join(root, "node_modules/prisma/build/index.js"), "migrate", "deploy", "--schema", join(folder, "schema.prisma"),
    ], {env: env(db), cwd: temp});
  }
  function release(db, {direct = db, mode = "--apply", profile = "production", blocked = false} = {}) {
    const result = spawnSync(process.execPath, [join(root, "scripts/release-schema.mjs"), mode], {
      env: {...env(db, direct), VERCEL: "1", VERCEL_ENV: profile}, cwd: temp, encoding: "utf8", timeout: 30000,
    });
    assert.equal(result.status, blocked ? 1 : 0, result.stdout + result.stderr);
    return result.stdout + result.stderr;
  }

  await connect("postgres", async client => {
    await client.$executeRaw`CREATE DATABASE release14`;
    await client.$executeRaw`CREATE DATABASE release15`;
    await client.$executeRaw`CREATE DATABASE release16`;
    await client.$executeRaw`CREATE DATABASE release17`;
    await client.$executeRaw`CREATE DATABASE release18`;
  });
  for (const [db, n] of [["postgres", 13], ["release14", 14], ["release15", 15], ["release16", 16], ["release17", 17], ["release18", 18]]) {
    installBaseline(db, n);
    const previousTheme = n === 18 ? "FOLK" : n === 17 ? "BLOSSOM" : n === 16 ? "ALPINE" : "BOHO";
    const snapshot = {version: 1, title: "Keep me", invitation: {currentTheme: previousTheme}};
    await connect(db, async client => {
      await client.user.create({data: {id: "owner"}});
      // Select only old columns on the 13-migration baseline.
      await client.weddingSite.create({
        data: {id: "existing", slug: "old", userId: "owner", theme: previousTheme, status: "PUBLISHED"},
        select: {id: true},
      });
      if (n >= 14) {
        await client.weddingSite.update({
          where: {id: "existing"}, data: {publishedSnapshot: snapshot},
        });
      }
      await client.audioTrack.upsert({
        where: {id: "vowly-original-letter"},
        create: {id: "vowly-original-letter", title: "Keep this title", artist: "QA", fileUrl: "/test.mp3"},
        update: {title: "Keep this title"},
      });
    });
    assert.match(release(db, {profile: "preview"}), /Skipped/);
    const plan = release(db, {mode: "--check"});
    for (const [i, row] of manifest.entries()) assert.equal(plan.includes(row.name), i >= n);
    assert.equal(await count(db), n);
    if (n === 16) {
      await connect("postgres", async client => {
        await client.$executeRaw`CREATE DATABASE identical_clone TEMPLATE release16`;
      });
      assert.match(release(db, {direct: "identical_clone", blocked: true}), /not the same database/);
      await connect("identical_clone", client => client.$executeRaw`ALTER TYPE "ThemeCode" ADD VALUE 'SILK_RIBBON'`);
      assert.match(release("identical_clone", {blocked: true}), /ThemeCode/);
      assert.equal(await count("identical_clone"), 16);
    }
    const result = release(db);
    assert.match(result, /applied and verified/);
    for (const [i, row] of manifest.entries()) assert.equal(result.includes(row.name), i >= n);
    assert.match(release(db), /already applied/);
    assert.equal(await count(db), 19);
    await connect(db, async client => {
      const row = await client.weddingSite.findUniqueOrThrow({where: {id: "existing"}});
      assert.equal(row.theme, previousTheme);
      assert.equal(row.status, "PUBLISHED");
      assert.deepEqual(row.publishedSnapshot, n >= 14 ? snapshot : null);
      const track = await client.audioTrack.findUniqueOrThrow({where: {id: "vowly-original-letter"}});
      assert.equal(track.title, "Keep this title");
      assert.equal(Object.keys(ThemeCode).length, 19);
      assert.deepEqual(Object.values(ThemeCode).slice(-4), ["FOLK", "FOLK_BLOOM", "FOLK_FROST", "FOLK_LINEN"]);
      for (const theme of Object.values(ThemeCode)) {
        const site = await client.weddingSite.create({data: {slug: "new-" + theme, userId: "owner", theme}});
        const saved = await client.weddingSite.findUniqueOrThrow({where: {id: site.id}});
        assert.equal(saved.theme, theme);
      }
    });
  }

  // Compare the disposable migrated database with the full Prisma model, including indexes
  // outside the release guard's targeted preflight. Diff only: never execute generated SQL.
  const schema = join(root, "prisma/schema.prisma");
  const diff = spawnSync(process.execPath, [
    join(root, "node_modules/prisma/build/index.js"), "migrate", "diff",
    "--from-schema-datasource", schema, "--to-schema-datamodel", schema, "--exit-code",
  ], { env: env("release18"), cwd: temp, encoding: "utf8", timeout: 30000 });
  assert.equal(diff.status, 0, diff.stdout + diff.stderr);
});
