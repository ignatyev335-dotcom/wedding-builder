import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { fileURLToPath } from "node:url";
import { themeCodes } from "../src/entities/wedding/model.ts";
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
const redWindow = [...fifteen, "FOLK"];
const folkCollection = ["FOLK_BLOOM", "FOLK_FROST", "FOLK_LINEN"];
const allThemes = [...redWindow, ...folkCollection];
const labelsAt = { 16: firstTen, 17: fifteen, 18: redWindow, 19: allThemes, 20: allThemes, 21: allThemes, 22: allThemes, 23: [...allThemes, "WHISPER"], 24: [...allThemes, "WHISPER", "VILLA_TOSCANA"] };
const workspaceColumns = [
  "CrewWorkspace.createdAt:timestamp:NO",
  "CrewWorkspace.progress:jsonb:NO",
  "CrewWorkspace.revision:int4:NO",
  "CrewWorkspace.updatedAt:timestamp:NO",
  "CrewWorkspace.weddingSiteId:text:NO",
  "CrewWorkspaceMember.createdAt:timestamp:NO",
  "CrewWorkspaceMember.expiresAt:timestamp:NO",
  "CrewWorkspaceMember.id:text:NO",
  "CrewWorkspaceMember.name:text:NO",
  "CrewWorkspaceMember.revokedAt:timestamp:YES",
  "CrewWorkspaceMember.role:text:NO",
  "CrewWorkspaceMember.tokenHash:text:NO",
  "CrewWorkspaceMember.weddingSiteId:text:NO",
];
const profileColumns = ["CrewWorkspaceMember.jobTitle:text:NO", "CrewWorkspaceMember.responsibility:text:NO"];
const workspaceRelations = ["CrewWorkspace:r", "CrewWorkspaceMember:r"];
const stateAt = count => ({
  rows: applied.slice(0, count),
  columns: [...(count >= 14 ? releaseColumns : []), ...(count >= 21 ? workspaceColumns : []), ...(count >= 22 ? profileColumns : []),
    ...(count >= 30 ? ["PlanningTool.userId:text:NO", "PlanningTool.tool:text:NO", "PlanningTool.values:jsonb:NO",
      "PlanningTool.revision:int4:NO", "PlanningTool.createdAt:timestamp:NO", "PlanningTool.updatedAt:timestamp:NO"] : []),
    ...(count >= 29 ? ["Guest.salutation:varchar:YES"] : []),
    ...(count >= 27 ? ["StudioVisit.createdAt:timestamp:NO", "StudioVisit.step:text:NO", "StudioVisit.weddingSiteId:text:NO"] : [])],
  crewRelations: count >= 27 ? [...workspaceRelations, ...(count >= 30 ? ["PlanningTool:r"] : []), "StudioVisit:r"] : count >= 21 ? workspaceRelations : [],
  themes: count >= 26 ? [...labelsAt[24], "FIREBIRD"] : labelsAt[Math.min(count, 24)] ?? originalThemes,
  schema: "public", version: 170000, baseline: true,
});
const before = stateAt(13);
const prior = stateAt(16);
const after = stateAt(30);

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

test("only exact, fully applied migration prefixes 13 through 29 can advance to 30", () => {
  assert.equal(manifest.length, 30);
  const digestAt = n => createHash("sha256")
    .update(JSON.stringify(manifest.slice(0, n).map(({name, checksum}) => [name, checksum]))).digest("hex");
  assert.equal(digestAt(18), "15926dee9ded028c78505be3b05e6f3c7a99cc3346de84d946a2e8ffba0cad73");
  assert.equal(digestAt(19), "0dee9be86a76b213efb613ecd2051e6d92e1fbbb8f55e89adee46e1f1e32084b");
  assert.equal(digestAt(20), "b71ed4db536521ed83eb9fdd43ae034fadb8009689c03c519a8fad51ec77875f");
  assert.equal(digestAt(21), "59cda2f570e84b567ac4282f3b6ada3e8868638f142dcbf9253aa0d03109a58c");
  assert.equal(digestAt(24), "7af73d62426cc82cc72033196d42c9d254222b5c21ad4f7882fc021614776c3e");
  assert.equal(digestAt(25), "320b0229b7636498152737e1fe3db452a00f47cc7c1674d68352978c6c0a4043");
  assert.equal(digestAt(27), "3a49816eedda2714a4304867394176f9b313e73599f26a439f550e202aba88e0");
  assert.equal(digestAt(28), "3cd5c3b841da0015a2a35642a9ad6b93ef7d83472af77f637a0a1bb198c70541");
  assert.equal(digestAt(29), "ad35165126a1906ed8d67fc492789c027c8a07ed8c5289b0f1bbfa72c9b15766");
  assert.deepEqual(manifest.slice(13).map(row => row.name), [
    "20261213150000_safe_publication",
    "20261213151000_original_vowly_soundtracks",
    "20261213204000_premium_invitation_themes",
    "20261213211500_expand_invitation_themes",
    "20261214064500_add_red_window_theme",
    "20261214083000_add_russian_wedding_themes",
    "20261214085800_original_folk_soundtracks",
    "20261215230600_add_crew_workspace",
    "20261215234300_crew_member_profiles",
    "20261216133500_add_minimal_whisper",
    "20261216195000_add_villa_toscana",
    "20261217120000_journal_soundtracks",
    "20261217160000_add_firebird",
    "20261217190000_studio_visits",
    "20261217210000_suite_soundtracks",
    "20261218122000_guest_salutation",
    "20261222120000_add_planning_tool",
  ]);
  for (let n = 13; n <= 30; n++) {
    const state = stateAt(n);
    const plan = n === 30 ? "current" : "pending";
    assert.equal(releasePlan(manifest, state), plan);
    const rows = state.rows.map((r, i) => ({...r, checksum: manifest[i].crlfChecksum}));
    assert.equal(releasePlan(manifest, {...state, rows}), plan);
    for (const delta of [{finished:false}, {rolledBack:true}, {checksum:"modified"}, {name:"unrecognized"}]) {
      const bad = [...state.rows.slice(0, -1), {...state.rows.at(-1), ...delta}];
      assert.throws(() => releasePlan(manifest, {...state, rows: bad}));
    }
  }
  assert.throws(() => releasePlan([...manifest, {name:"unexpected"}], before));
  for (const index of manifest.keys()) {
    const edited = structuredClone(manifest);
    edited[index].checksum = "edited";
    assert.throws(() => releasePlan(edited, prior), /differ from the approved release/);
  }
  for (const rows of [[], applied.slice(0, 12), [...before.rows, applied.at(-1)],
    [...prior.rows, applied[0]], [...applied, {...applied[0], name:"extra"}]]) {
    assert.throws(() => releasePlan(manifest, {...prior, rows}));
  }
});

test("reject drift in the ordered ThemeCode labels, even if the migration history is complete", () => {
  for (const state of [before, stateAt(14), stateAt(15), prior, stateAt(17), stateAt(18), stateAt(19), stateAt(20), stateAt(21), stateAt(27), after]) {
    const wrongOrder = [...state.themes];
    const last = wrongOrder.length - 1;
    [wrongOrder[last - 1], wrongOrder[last]] = [wrongOrder[last], wrongOrder[last - 1]];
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
  for (const state of [stateAt(14), stateAt(15), prior, stateAt(17), stateAt(18), stateAt(19), stateAt(27), after]) {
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

test("workspace storage must be absent before and complete after its reviewed migration", () => {
  const legacy = stateAt(21);
  assert.equal(releasePlan(manifest, legacy), "pending");
  assert.throws(() => releasePlan(manifest, { ...legacy, columns: [...legacy.columns, profileColumns[0]] }), /columns/i);
  assert.throws(() => releasePlan(manifest, { ...after, columns: legacy.columns }), /columns/i);
  const pending = stateAt(20);
  assert.equal(releasePlan(manifest, pending), "pending");
  assert.throws(() => releasePlan(manifest, { ...pending, crewRelations: ["CrewWorkspace:r"] }), /workspace/i);
  assert.throws(() => releasePlan(manifest, { ...pending, columns: [...pending.columns, workspaceColumns[0]] }), /columns/i);
  assert.equal(releasePlan(manifest, after), "current");
  assert.throws(() => releasePlan(manifest, { ...after, crewRelations: ["CrewWorkspace:r", "CrewWorkspaceMember:v"] }), /workspace/i);
  for (const invalid of [after.columns.filter(value => !value.includes("tokenHash")), [...after.columns, "CrewWorkspace.extra:text:YES"],
    after.columns.map(value => value.replace("expiresAt:timestamp:NO", "expiresAt:timestamp:YES"))]) {
    assert.throws(() => releasePlan(manifest, { ...after, columns: invalid }), /columns/i);
  }
});

test("crew profile migration adds only two text fields with legacy-safe defaults", () => {
  const file = new URL("../prisma/migrations/" + manifest[21].name + "/migration.sql", import.meta.url);
  const sql = readFileSync(file, "utf8").replace(/^--.*$/gm, "").trim().replace(/\s+/g, " ");
  assert.equal(sql, `ALTER TABLE "CrewWorkspaceMember" ADD COLUMN "jobTitle" TEXT NOT NULL DEFAULT '', ADD COLUMN "responsibility" TEXT NOT NULL DEFAULT '';`);
});

test("folk audio is a single additive insert and leaves even colliding admin tracks unchanged", () => {
  const file = new URL("../prisma/migrations/" + manifest[19].name + "/migration.sql", import.meta.url);
  const sql = readFileSync(file, "utf8").replace(/^--.*$/gm, "").trim();
  assert.match(sql, /^INSERT INTO "AudioTrack" [^;]+ON CONFLICT \("id"\) DO NOTHING;$/);
  assert.equal((sql.match(/'vowly-folk-/g) ?? []).length, 3);
  for (const [slug, title, order] of [
    ["honey", "Медовый свет", 40],
    ["silver", "Серебро на снегу", 50],
    ["thread", "Льняная нить", 60],
  ]) {
    assert.ok(sql.includes(`('vowly-folk-${slug}', '${title}', 'Vowly Studio', '/vowly/audio/folk-${slug}.mp3', TRUE, ${order}, CURRENT_TIMESTAMP)`));
  }
});

test("suite audio adds exactly 18 recordings after journal without replacing existing IDs", () => {
  const file = new URL("../prisma/migrations/" + manifest[27].name + "/migration.sql", import.meta.url);
  const sql = readFileSync(file, "utf8").replace(/^--.*$/gm, "").trim().replace(/\s+/g, " ");
  const rows = [
    ["dew", "Капли на стекле"], ["canal", "Двое на набережной"],
    ["valley", "Навстречу рассвету"], ["ribbon", "Шёлковая лента"],
    ["june", "Июнь в саду"], ["hush", "Пока спит город"],
    ["lanterns", "Огни на воде"], ["horizon", "Край неба"],
    ["pears", "Грушевый цвет"], ["keepsake", "Маленькая тайна"],
    ["terrace", "Ужин на террасе"], ["waves", "У самого моря"],
    ["candle", "В свете свечей"], ["stairs", "Босиком по лестнице"],
    ["air", "Лёгкое дыхание"], ["skyline", "С высоты"],
    ["honey", "Тёплый ветер"], ["snow", "Белое кружево"],
  ].map(([slug, title], i) =>
    `('vowly-suite-${slug}', '${title}', 'Vowly Studio', '/vowly/audio/suite-${slug}.mp3', ${i + 3}, CURRENT_TIMESTAMP)`);
  assert.equal(sql, 'INSERT INTO "AudioTrack" ("id", "title", "artist", "fileUrl", "sortOrder", "updatedAt") VALUES '
    + rows.join(", ") + ' ON CONFLICT ("id") DO NOTHING;');
});

test("the release uses the actual reviewed SQL files, never a fixture or destructive command",()=>{
  const scriptText = readFileSync(script,"utf8");
  assert.doesNotMatch(scriptText,/db["'], ?["']push|["']reset["']|["']resolve["']|\$executeRawUnsafe|\$queryRawUnsafe/);
  const schema=readFileSync(new URL("../prisma/schema.prisma",import.meta.url),"utf8");
  for (const field of ["publishedSnapshot","crewShareKey","inviteLanguage"]) assert.ok(schema.includes(field));
  const codes = /enum ThemeCode\s*\{([^}]*)\}/.exec(schema)[1].trim().split(/\s+/);
  assert.deepEqual(codes, [...labelsAt[24], "FIREBIRD"]);
  assert.deepEqual(codes, themeCodes, "The builder must be able to save every theme it offers");
  for (const [migration, labels] of [
    [manifest[15], premiumThemes],
    [manifest[16], additionalThemes],
    [manifest[17], ["FOLK"]],
    [manifest[18], folkCollection],
    [manifest[22], ["WHISPER"]],
    [manifest[23], ["VILLA_TOSCANA"]],
    [manifest[25], ["FIREBIRD"]],
  ]) {
    const themeSql = readFileSync(new URL("../prisma/migrations/" + migration.name + "/migration.sql", import.meta.url), "utf8");
    assert.deepEqual(themeSql.split(/\r?\n/).filter(line => line && !line.startsWith("--")), [
      "BEGIN;", ...labels.map(code => `ALTER TYPE "ThemeCode" ADD VALUE '${code}';`), "COMMIT;",
    ]);
  }
  for (const {name} of manifest.slice(13)) {
    const file = readFileSync(new URL("../prisma/migrations/"+name+"/migration.sql",import.meta.url),"utf8");
    // Foreign-key actions on newly created workspace tables do not modify any existing row.
    const sql = file.replace(/ON DELETE CASCADE ON UPDATE CASCADE/g, "");
    assert.doesNotMatch(sql,/\b(DROP|DELETE|TRUNCATE|UPDATE|RENAME|ALTER COLUMN)\b/i);
  }
});
