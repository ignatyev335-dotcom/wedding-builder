import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import {
  migrationManifest, releaseMode, releasePlan, compareTargets, releaseColumns,
} from "../scripts/release-schema.mjs";

const script = fileURLToPath(new URL("../scripts/release-schema.mjs", import.meta.url));
const production = { VERCEL: "1", VERCEL_ENV: "production" };
const manifest = migrationManifest();
const applied = manifest.map(({name, checksum},i) => ({
  name, checksum, id: "fixture-" + i, finished:true, rolledBack:false,
}));
const originalThemes = ["MINIMAL", "BOHO", "CLASSIC", "MODERN", "ROMANTIC", "BOTANICAL", "EDITORIAL"];
const premiumThemes = ["CINEMA", "PORCELAIN", "ALPINE"];
const additionalThemes = ["SILK_RIBBON", "PEARL", "CITRUS", "VELVET", "BLOSSOM"];
const firstTen = [...originalThemes, ...premiumThemes];
const fifteen = [...firstTen, ...additionalThemes];
const allThemes = [...fifteen, "FOLK"];
const stateAt = count => ({
  rows: applied.slice(0, count),
  columns: count >= 14 ? [...releaseColumns] : [],
  themes: count === 18 ? allThemes : count === 17 ? fifteen : count === 16 ? firstTen : originalThemes,
  schema: "public", version: 170000, baseline: true,
});
const before = stateAt(13);
const prior = stateAt(16);
const after = stateAt(18);

test("no connection in local builds, Preview or custom environments, even with --apply", () => {
  for (const env of [
    {}, {VERCEL_ENV:"production"}, {...production, VERCEL_ENV:"preview"},
    {...production, VERCEL_TARGET_ENV:"staging"}, {...production, VERCEL_ENV:"development"},
  ]) {
    assert.equal(releaseMode(env, ["--apply"]),"skip");
    const result = spawnSync(process.execPath,[script,"--apply"],{env, encoding:"utf8"});
    assert.equal(result.status,0);
    assert.match(result.stdout,/skipped/i);
  }
  assert.equal(releaseMode(production,[]),"check");
  assert.equal(releaseMode(production,["--apply"]),"apply");
  assert.equal(releaseMode({...production,VERCEL_TARGET_ENV:"production"},["--apply"]),"apply");
  assert.throws(()=>releaseMode(production,["--apply","extra"]));
});

test("production refuses missing direct or runtime settings and never prints credentials",()=>{
  const fake = "not-a-real-credential";
  const result = spawnSync(process.execPath,[script,"--apply"],{
    env:{...production,POSTGRES_PRISMA_URL:fake},encoding:"utf8",
  });
  assert.notEqual(result.status,0);
  assert.match(result.stderr,/configuration/i);
  assert.ok(!(result.stderr+result.stdout).includes(fake));
});

test("only exact, fully applied migration prefixes 13 through 17 can advance to 18", () => {
  assert.equal(manifest.length, 18);
  assert.deepEqual(manifest.slice(13).map(row => row.name), [
    "20261213150000_safe_publication",
    "20261213151000_original_vowly_soundtracks",
    "20261213204000_premium_invitation_themes",
    "20261213211500_expand_invitation_themes",
    "20261214064500_add_red_window_theme",
  ]);
  for (const n of [13, 14, 15, 16, 17, 18]) {
    const state = stateAt(n);
    const plan = n === 18 ? "current" : "pending";
    assert.equal(releasePlan(manifest, state), plan);
    const rows = state.rows.map((r, i) => ({...r, checksum: manifest[i].crlfChecksum}));
    assert.equal(releasePlan(manifest, {...state, rows}), plan);
    for (const delta of [{finished:false}, {rolledBack:true}, {checksum:"modified"}, {name:"unrecognized"}]) {
      const bad = [...state.rows.slice(0, -1), {...state.rows.at(-1), ...delta}];
      assert.throws(() => releasePlan(manifest, {...state, rows: bad}));
    }
  }
  assert.throws(() => releasePlan([...manifest, {name:"unexpected"}], before));
  for (const index of [0, 13, 14, 15, 16, 17]) {
    const edited = structuredClone(manifest);
    edited[index].checksum = "edited";
    assert.throws(() => releasePlan(edited, prior));
  }
  for (const rows of [[], applied.slice(0, 12), [...before.rows, applied.at(-1)],
    [...prior.rows, applied[0]], [...applied, {...applied[0], name:"extra"}]]) {
    assert.throws(() => releasePlan(manifest, {...prior, rows}));
  }
});

test("reject drift in the ordered ThemeCode labels, even if the migration history is complete", () => {
  for (const state of [before, stateAt(14), stateAt(15), prior, stateAt(17), after]) {
    const wrongOrder = [...state.themes];
    [wrongOrder[1], wrongOrder[2]] = [wrongOrder[2], wrongOrder[1]];
    const inconsistentPrefixes = allThemes.map((_, i) => allThemes.slice(0, i + 1))
      .filter(labels => labels.length !== state.themes.length);
    for (const themes of [undefined, [], wrongOrder, [...state.themes, "UNREVIEWED"], ...inconsistentPrefixes]) {
      assert.throws(() => releasePlan(manifest, {...state, themes}), /ThemeCode/);
    }
    assert.throws(() => releasePlan(manifest, {...state, version: 110012}), /PostgreSQL/);
  }
  assert.throws(() => compareTargets(before, {...before, schema: "clone"}));
});

test("partial DDL, wrong types, missing base tables and different pooled/direct targets block release",()=>{
  assert.throws(()=>releasePlan(manifest,{...before,baseline:false}));
  assert.throws(()=>releasePlan(manifest,{...before,columns:[releaseColumns[0]]}));
  for (const state of [stateAt(14), stateAt(15), prior, stateAt(17), after]) {
    assert.throws(() => releasePlan(manifest, {...state, columns: []}));
    assert.throws(() => releasePlan(manifest, {...state, columns: releaseColumns.slice(1)}));
  }
  assert.throws(()=>releasePlan(manifest,{...after,columns:releaseColumns.map(x=>x.replace("jsonb","text"))}));
  assert.doesNotThrow(()=>compareTargets(before,structuredClone(before)));
  assert.throws(()=>compareTargets(before,after));
  const other=structuredClone(before);
  other.rows[0].id="other-db";
  assert.throws(()=>compareTargets(before,other));
});

test("the release uses the actual reviewed SQL files, never a fixture or destructive command",()=>{
  const scriptText = readFileSync(script,"utf8");
  assert.doesNotMatch(scriptText,/db["'], ?["']push|["']reset["']|["']resolve["']|\$executeRawUnsafe|\$queryRawUnsafe/);
  const schema=readFileSync(new URL("../prisma/schema.prisma",import.meta.url),"utf8");
  for (const field of ["publishedSnapshot","crewShareKey","inviteLanguage"]) assert.ok(schema.includes(field));
  const codes = /enum ThemeCode\s*\{([^}]*)\}/.exec(schema)[1].trim().split(/\s+/);
  assert.deepEqual(codes, allThemes);
  for (const [migration, labels] of [[manifest[15], premiumThemes], [manifest[16], additionalThemes], [manifest[17], ["FOLK"]]]) {
    const themeSql = readFileSync(new URL("../prisma/migrations/" + migration.name + "/migration.sql", import.meta.url), "utf8");
    assert.deepEqual(themeSql.split(/\r?\n/).filter(line => line && !line.startsWith("--")), [
      "BEGIN;", ...labels.map(code => `ALTER TYPE "ThemeCode" ADD VALUE '${code}';`), "COMMIT;",
    ]);
  }
  for (const {name} of manifest.slice(-5)) {
    const sql = readFileSync(new URL("../prisma/migrations/"+name+"/migration.sql",import.meta.url),"utf8");
    assert.doesNotMatch(sql,/\b(DROP|DELETE|TRUNCATE|UPDATE|RENAME|ALTER COLUMN)\b/i);
  }
});
