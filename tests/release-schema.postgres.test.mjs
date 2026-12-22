// Opt-in: VOWLY_TEST_PG_BIN=/path/to/postgresql/bin node --test tests/release-schema.postgres.test.mjs
// No caller-supplied database URL. Always start an isolated loopback-only cluster.
import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { startTestCluster } from "./helpers/isolated-postgres.mjs";
import { cpSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { migrationManifest } from "../scripts/release-schema.mjs";

const pg = process.env.VOWLY_TEST_PG_BIN;
const root = fileURLToPath(new URL("../", import.meta.url));
const manifest = migrationManifest();

test("PostgreSQL: verified prefixes 13 through 29 to 30, preserved data, wrong-target guard and schema parity", {
  skip: !pg && "Set VOWLY_TEST_PG_BIN for isolated PostgreSQL integration",
  timeout: process.platform === "win32" ? 300000 : 120000,
}, async t => {
  const { PrismaClient, ThemeCode } = await import("@prisma/client");
  const { dir: temp, url, env: local } = startTestCluster(t);
  const env = (db, direct = db) => ({
    ...local, POSTGRES_PRISMA_URL: url(db), POSTGRES_URL_NON_POOLING: url(direct),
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
    await client.$executeRaw`CREATE DATABASE release19`;
    await client.$executeRaw`CREATE DATABASE release20`;
    await client.$executeRaw`CREATE DATABASE release21`;
    await client.$executeRaw`CREATE DATABASE release22`;
    await client.$executeRaw`CREATE DATABASE release23`;
    await client.$executeRaw`CREATE DATABASE release24`;
    await client.$executeRaw`CREATE DATABASE release25`;
    await client.$executeRaw`CREATE DATABASE release26`;
    await client.$executeRaw`CREATE DATABASE release27`;
    await client.$executeRaw`CREATE DATABASE release28`;
    await client.$executeRaw`CREATE DATABASE release29`;
  });
  const suiteAudio = [
    ["dew", "Капли на стекле"], ["canal", "Двое на набережной"],
    ["valley", "Навстречу рассвету"], ["ribbon", "Шёлковая лента"],
    ["june", "Июнь в саду"], ["hush", "Пока спит город"],
    ["lanterns", "Огни на воде"], ["horizon", "Край неба"],
    ["pears", "Грушевый цвет"], ["keepsake", "Маленькая тайна"],
    ["terrace", "Ужин на террасе"], ["waves", "У самого моря"],
    ["candle", "В свете свечей"], ["stairs", "Босиком по лестнице"],
    ["air", "Лёгкое дыхание"], ["skyline", "С высоты"],
    ["honey", "Тёплый ветер"], ["snow", "Белое кружево"],
  ].map(([slug, title], i) => ({
    id: "vowly-suite-" + slug, title, artist: "Vowly Studio",
    fileUrl: "/vowly/audio/suite-" + slug + ".mp3", isActive: true, sortOrder: i + 3,
  }));
  const expectedAudio = [
    ["honey", "Медовый свет", 40],
    ["silver", "Серебро на снегу", 50],
    ["thread", "Льняная нить", 60],
  ].map(([slug, title, sortOrder]) => ({
    id: "vowly-folk-" + slug, title, artist: "Vowly Studio",
    fileUrl: "/vowly/audio/folk-" + slug + ".mp3", isActive: true, sortOrder,
  }));
  expectedAudio.unshift(
    { id:"vowly-journal-promise", title:"Всё начинается с нас", artist:"Vowly Studio", fileUrl:"/vowly/audio/journal-promise.mp3", isActive:true, sortOrder:1 },
    { id:"vowly-journal-waltz", title:"Вальс у озера", artist:"Vowly Studio", fileUrl:"/vowly/audio/journal-waltz.mp3", isActive:true, sortOrder:2 },
    ...suiteAudio,
  );
  const existingRows = async client => ({
    site: await client.weddingSite.findUniqueOrThrow({where: {id: "existing"}}),
    guests: await client.guest.findMany({omit: {salutation:true}, where: {siteId: "existing"}}),
    audio: await client.audioTrack.findMany({orderBy: {id: "asc"}}),
  });
  for (let n = 13; n <= 29; n++) {
    const db = n === 13 ? "postgres" : "release" + n;
    installBaseline(db, n);
    const previousTheme = ({16: "ALPINE", 17: "BLOSSOM", 18: "FOLK", 19: "FOLK_LINEN", 20: "FOLK_LINEN", 21: "FOLK_LINEN", 22: "FOLK_LINEN"})[n] ?? "BOHO";
    const snapshot = {version: 1, title: "Keep me", invitation: {currentTheme: previousTheme}};
    const prior = await connect(db, async client => {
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
      if (n === 21) {
        await client.crewWorkspace.create({
          data: { weddingSiteId: "existing", revision: 3, progress: { stage: { status: "DOING" } } },
        });
        // A current Prisma client supplies new defaults on INSERT even with a
        // narrow select. Populate the release-21 fixture using its own columns.
        await client.$executeRaw`
          INSERT INTO "CrewWorkspaceMember" ("weddingSiteId", "id", "name", "role", "tokenHash", "expiresAt")
          VALUES ('existing', 'original-member', 'Алексей', 'MEMBER', 'fixture-token-hash', '2030-01-01')
        `;
      }
      if (n >= 18) {
        // Simulate an existing, intentionally disabled admin track with the same ID.
        if (n === 18) await client.audioTrack.create({data: {
          ...expectedAudio.find(t => t.id === "vowly-folk-honey"), title: "Keep my recording", fileUrl: "/custom.mp3", isActive: false, sortOrder: 91,
        }});
        if (n === 27) await client.audioTrack.create({data: {
          ...suiteAudio[0], title: "Keep my suite recording", artist: "QA", fileUrl: "/private.mp3", isActive: false, sortOrder: 92,
        }});
        await client.weddingSite.update({
          where: {id: "existing"}, data: {musicTrackId: "vowly-original-letter", premiumMusic: true},
        });
        await client.guest.create({select:{id:true},data: {
          siteId: "existing", name: "Тест", phone: "000", magicToken: "fixture-guest",
          musicRequest: "Любимая песня", foodPreference: "Рыба", inviteLanguage: "RU",
        }});
        return existingRows(client);
      }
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
    if (n === 20) {
      await connect("postgres", client => client.$executeRaw`CREATE DATABASE premature_workspace TEMPLATE release20`);
      // Even if no column exists to detect, a same-name relation invalidates the plan.
      await connect("premature_workspace", client => client.$executeRaw`CREATE TABLE "CrewWorkspace" ()`);
      assert.match(release("premature_workspace", {blocked: true}), /workspace tables/i);
      assert.equal(await count("premature_workspace"), 20);
    }
    const result = release(db);
    assert.match(result, /applied and verified/);
    for (const [i, row] of manifest.entries()) assert.equal(result.includes(row.name), i >= n);
    assert.match(release(db), /already applied/);
    assert.equal(await count(db), 30);
    await connect(db, async client => {
      assert.equal(await client.studioVisit.count(), 0, "No visits invented for existing projects");
      assert.equal(await client.crewWorkspace.count(), n === 21 ? 1 : 0, "No existing projects are backfilled");
      assert.equal(await client.crewWorkspaceMember.count(), n === 21 ? 1 : 0, "No memberships are backfilled");
      if (n === 21) {
        const original = await client.crewWorkspaceMember.findUniqueOrThrow({ where: { id: "original-member" } });
        assert.equal(original.jobTitle, "");
        assert.equal(original.responsibility, "");
        assert.equal(original.name, "Алексей");
        assert.equal(original.role, "MEMBER");
        assert.equal(original.tokenHash, "fixture-token-hash");
        const board = await client.crewWorkspace.findUniqueOrThrow({ where: { weddingSiteId: "existing" } });
        assert.equal(board.revision,3);
        assert.deepEqual(board.progress, { stage: { status: "DOING" } });
      }
      const row = await client.weddingSite.findUniqueOrThrow({where: {id: "existing"}});
      assert.equal(row.theme, previousTheme);
      assert.equal(row.status, "PUBLISHED");
      assert.deepEqual(row.publishedSnapshot, n >= 14 ? snapshot : null);
      const track = await client.audioTrack.findUniqueOrThrow({where: {id: "vowly-original-letter"}});
      assert.equal(track.title, "Keep this title");
      if (prior) {
        const current = await existingRows(client);
        assert.deepEqual(current.site, prior.site);
        assert.deepEqual(current.guests, prior.guests);
        assert.equal(await client.guest.count({where:{salutation:{not:null}}}),0);
        const oldIds = new Set(prior.audio.map(t => t.id));
        assert.deepEqual(current.audio.filter(t => oldIds.has(t.id)), prior.audio);
        const added = current.audio.filter(t => !oldIds.has(t.id))
          .sort((a, b) => a.sortOrder - b.sortOrder)
          .map(({id, title, artist, fileUrl, isActive, sortOrder}) => ({id, title, artist, fileUrl, isActive, sortOrder}));
        assert.deepEqual(added, expectedAudio.filter(t => !oldIds.has(t.id)));
      }
      assert.equal(Object.keys(ThemeCode).length, 22);
      assert.deepEqual(Object.values(ThemeCode).slice(-7), ["FOLK", "FOLK_BLOOM", "FOLK_FROST", "FOLK_LINEN", "WHISPER", "VILLA_TOSCANA", "FIREBIRD"]);
      for (const theme of Object.values(ThemeCode)) {
        const site = await client.weddingSite.create({data: {slug: "new-" + theme, userId: "owner", theme}});
        const saved = await client.weddingSite.findUniqueOrThrow({where: {id: site.id}});
        assert.equal(saved.theme, theme);
      }
    });
  }
  await connect("postgres", client => client.$executeRaw`CREATE DATABASE inconsistent_workspace TEMPLATE release20`);
  await connect("inconsistent_workspace", client => client.$executeRaw`
    ALTER TABLE "CrewWorkspaceMember" ALTER COLUMN "tokenHash" DROP NOT NULL`);
  assert.match(release("inconsistent_workspace", {blocked: true}), /columns and migration history/);

  // Compare the disposable migrated database with the full Prisma model, including indexes
  // outside the release guard's targeted preflight. Diff only: never execute generated SQL.
  const schema = join(root, "prisma/schema.prisma");
  const diff = spawnSync(process.execPath, [
    join(root, "node_modules/prisma/build/index.js"), "migrate", "diff",
    "--from-schema-datasource", schema, "--to-schema-datamodel", schema, "--exit-code",
  ], { env: env("release20"), cwd: temp, encoding: "utf8", timeout: 30000 });
  assert.equal(diff.status, 0, diff.stdout + diff.stderr);
});
