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
const before = {rows:applied.slice(0, -2), columns:[], baseline:true};
const after = {rows:applied, columns:[...releaseColumns], baseline:true};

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

test("only the exact approved pair may be applied to an intact, matching database",()=>{
  assert.equal(manifest.length,15);
  assert.equal(releasePlan(manifest,before),"pending");
  assert.equal(releasePlan(manifest,after),"current");
  const crlf={...before,rows:before.rows.map((r,i)=>({...r,checksum:manifest[i].crlfChecksum}))};
  assert.equal(releasePlan(manifest,crlf),"pending");
  assert.throws(()=>releasePlan([...manifest, {name:"unexpected"}],before));
  assert.throws(()=>releasePlan([...manifest.slice(0,-1),{...manifest.at(-1),checksum:"edited"}],before));
  assert.throws(()=>releasePlan(manifest,{...before,rows:[]}));
  assert.throws(()=>releasePlan(manifest,{...before,rows:applied.slice(0,-1)}));
  assert.throws(()=>releasePlan(manifest,{...before,rows:[...before.rows, {...applied[0],name:"other"}]}));
  for (const delta of [{finished:false},{rolledBack:true},{checksum:"modified"},{name:"unrecognized"}]) {
    const rows = [{...before.rows[0],...delta},...before.rows.slice(1)];
    assert.throws(()=>releasePlan(manifest,{...before,rows}));
  }
});

test("partial DDL, wrong types, missing base tables and different pooled/direct targets block release",()=>{
  assert.throws(()=>releasePlan(manifest,{...before,baseline:false}));
  assert.throws(()=>releasePlan(manifest,{...before,columns:[releaseColumns[0]]}));
  assert.throws(()=>releasePlan(manifest,{...after,columns:[]}));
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
  for (const {name} of manifest.slice(-2)) {
    const sql = readFileSync(new URL("../prisma/migrations/"+name+"/migration.sql",import.meta.url),"utf8");
    assert.doesNotMatch(sql,/\b(DROP|DELETE|TRUNCATE|UPDATE|RENAME|ALTER COLUMN)\b/i);
  }
});
