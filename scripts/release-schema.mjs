// One reviewed release only. Called AFTER next build, before Vercel can activate
// the deployment. Never use Preview or a local build to initialize a database.
import { spawnSync } from "node:child_process";
import { createHash, randomBytes } from "node:crypto";
import { readFileSync, readdirSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const thisFile = fileURLToPath(import.meta.url);
const root = fileURLToPath(new URL("../", import.meta.url));
const sha = value => createHash("sha256").update(value).digest("hex");
// SHA-256 of JSON.stringify(sorted [directory, SHA256(LF-normalized migration.sql)] pairs).
// Any new or changed SQL requires a new review. Never migrate arbitrary pending files.
const reviewedDigest = "1fe07594dd81a013c0ef26a5a752ab0e2c3f9a03a798d2edf101f3f823d997ad";
const planningMigration = "20261222120000_add_planning_tool";
const greetingMigration = "20261218122000_guest_salutation";
const visitMigration = "20261217190000_studio_visits";
const crewMigration = "20261215230600_add_crew_workspace";
const profileMigration = "20261215234300_crew_member_profiles";
const approved = [
  "20261213150000_safe_publication",
  "20261213151000_original_vowly_soundtracks",
  "20261213204000_premium_invitation_themes",
  "20261213211500_expand_invitation_themes",
  "20261214064500_add_red_window_theme",
  "20261214083000_add_russian_wedding_themes",
  "20261214085800_original_folk_soundtracks",
  crewMigration,
  profileMigration,
  "20261216133500_add_minimal_whisper",
  "20261216195000_add_villa_toscana",
  "20261217120000_journal_soundtracks",
  "20261217160000_add_firebird",
  visitMigration,
  "20261217210000_suite_soundtracks",
  greetingMigration,
  planningMigration,
];
const originalThemes = ["MINIMAL", "BOHO", "CLASSIC", "MODERN", "ROMANTIC", "BOTANICAL", "EDITORIAL"];
const themeAdditions = [
  [approved[2], ["CINEMA", "PORCELAIN", "ALPINE"]],
  [approved[3], ["SILK_RIBBON", "PEARL", "CITRUS", "VELVET", "BLOSSOM"]],
  [approved[4], ["FOLK"]],
  [approved[5], ["FOLK_BLOOM", "FOLK_FROST", "FOLK_LINEN"]],
  [approved[9], ["WHISPER"]],
  [approved[10], ["VILLA_TOSCANA"]],
  [approved[12], ["FIREBIRD"]],
];
export const releaseColumns = [
  "Guest.inviteLanguage:text:YES",
  "WeddingSite.crewShareKey:text:YES",
  "WeddingSite.publishedSnapshot:jsonb:YES",
];
const crewColumns = [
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
const profileColumns = [
  "CrewWorkspaceMember.jobTitle:text:NO",
  "CrewWorkspaceMember.responsibility:text:NO",
];
const crewTableNames = ["CrewWorkspace", "CrewWorkspaceMember"];

class ReleaseBlocked extends Error {}
function requireSafe(ok, reason) {
  if (!ok) throw new ReleaseBlocked(reason);
}

export function releaseMode(env, args) {
  if (env.VERCEL !== "1" || env.VERCEL_ENV !== "production" ||
      (env.VERCEL_TARGET_ENV && env.VERCEL_TARGET_ENV !== "production")) return "skip";
  if (!args.length || (args.length === 1 && args[0] === "--check")) return "check";
  requireSafe(args.length === 1 && args[0] === "--apply", "Unknown release options");
  return "apply";
}

export function migrationManifest() {
  const dir = join(root, "prisma", "migrations");
  return readdirSync(dir, { withFileTypes: true })
    .filter(entry => entry.isDirectory() || entry.isSymbolicLink())
    .map(entry => entry.name).sort()
    .map(name => {
      const sql = readFileSync(join(dir, name, "migration.sql"), "utf8").replace(/\r\n/g, "\n");
      return { name, checksum: sha(sql), crlfChecksum: sha(sql.replaceAll("\n", "\r\n")) };
    });
}

function requireReviewedFiles(manifest) {
  const digest = sha(JSON.stringify(manifest.map(m => [m.name, m.checksum])));
  requireSafe(digest === reviewedDigest &&
    approved.every((name, i) => manifest.at(i - approved.length)?.name === name),
  "Migration files differ from the approved release");
}

export function releasePlan(manifest, state) {
  requireReviewedFiles(manifest);
  const { rows, columns, crewRelations, baseline, themes, version } = state;
  requireSafe(Number.isInteger(version) && version >= 120000,
    "PostgreSQL 12 or later is required for transactional enum additions");
  requireSafe(baseline, "Required application tables or columns are missing");
  const history = new Map(rows.map(row => [row.name, row]));
  requireSafe(history.size === rows.length, "Duplicate migration records need manual review");
  const pending = manifest.length - history.size;
  // An interrupted deploy may stop BETWEEN migrations. Only a complete, verified
  // prefix (13 through 30) is resumable; never repair or resolve a failed migration.
  requireSafe(pending >= 0 && pending <= approved.length, "Unrecognized or incomplete migration history");
  for (const migration of manifest.slice(0, history.size)) {
    const row = history.get(migration.name);
    requireSafe(row && row.finished && !row.rolledBack &&
      (row.checksum === migration.checksum || row.checksum === migration.crlfChecksum),
    "Baseline is not the reviewed migration history");
  }
  const hasWorkspace = history.has(crewMigration);
  const visits = history.has(visitMigration);
  const planning = history.has(planningMigration);
  const expected = [
    ...(planning ? ["PlanningTool.userId:text:NO", "PlanningTool.tool:text:NO", "PlanningTool.values:jsonb:NO",
      "PlanningTool.revision:int4:NO", "PlanningTool.createdAt:timestamp:NO", "PlanningTool.updatedAt:timestamp:NO"] : []),
    ...(visits ? ["StudioVisit.createdAt:timestamp:NO", "StudioVisit.step:text:NO", "StudioVisit.weddingSiteId:text:NO"] : []),
    ...(history.has(approved[0]) ? releaseColumns : []),
    ...(history.has(greetingMigration) ? ["Guest.salutation:varchar:YES"] : []),
    ...(hasWorkspace ? crewColumns : []),
    ...(history.has(profileMigration) ? profileColumns : []),
  ];
  requireSafe(JSON.stringify([...columns].sort()) === JSON.stringify(expected.sort()),
    "Schema columns and migration history do not agree");
  const tables = [...(hasWorkspace ? crewTableNames : []), ...(planning ? ["PlanningTool"] : []), ...(visits ? ["StudioVisit"] : [])];
  requireSafe(Array.isArray(crewRelations) &&
    JSON.stringify([...crewRelations].sort()) === JSON.stringify(tables.map(name => name + ":r")),
  "Crew workspace tables and migration history do not agree");
  const expectedThemes = [...originalThemes];
  for (const [migration, labels] of themeAdditions) {
    if (history.has(migration)) expectedThemes.push(...labels);
  }
  requireSafe(JSON.stringify(themes) === JSON.stringify(expectedThemes),
    "ThemeCode labels and migration history do not agree");
  return pending ? "pending" : "current";
}

export function compareTargets(runtime, direct) {
  requireSafe(runtime.schema && runtime.schema === direct.schema,
    "Runtime and migration targets have different schemas");
  const fingerprint = state => state.rows.map(({ name, id }) => [name, id]).sort();
  requireSafe(JSON.stringify(fingerprint(runtime)) === JSON.stringify(fingerprint(direct)),
    "Runtime and migration targets have different histories");
}

async function inspect(db) {
  // Read only schema metadata and Prisma's own history. No guest or owner data.
  const [{ schema, version }] = await db.$queryRaw`
    SELECT current_schema()::text AS schema, current_setting('server_version_num')::integer AS version`;
  const labels = await db.$queryRaw`
    SELECT e.enumlabel::text AS label
      FROM pg_catalog.pg_type t
      JOIN pg_catalog.pg_namespace n ON n.oid = t.typnamespace
      JOIN pg_catalog.pg_enum e ON e.enumtypid = t.oid
     WHERE n.nspname = current_schema() AND t.typname = 'ThemeCode' AND t.typtype = 'e'
     ORDER BY e.enumsortorder`;
  const rows = await db.$queryRaw`
    SELECT id, migration_name AS name, checksum,
           (finished_at IS NOT NULL) AS finished,
           (rolled_back_at IS NOT NULL) AS "rolledBack"
      FROM "_prisma_migrations"
     ORDER BY migration_name`;
  const columns = await db.$queryRaw`
    SELECT table_name AS relation, column_name AS field, udt_name AS kind,
           is_nullable AS nullable, udt_schema::text AS "typeSchema"
      FROM information_schema.columns
     WHERE table_schema = current_schema()
       AND table_name IN ('WeddingSite','WeddingData','Guest','AudioTrack','CrewWorkspace','CrewWorkspaceMember','StudioVisit','PlanningTool')`;
  const crewRelations = await db.$queryRaw`
    SELECT c.relname::text AS name, c.relkind::text AS kind
      FROM pg_catalog.pg_class c
      JOIN pg_catalog.pg_namespace n ON n.oid = c.relnamespace
     WHERE n.nspname = current_schema() AND c.relname IN ('CrewWorkspace', 'CrewWorkspaceMember', 'StudioVisit','PlanningTool')`;
  const available = new Set(columns.map(c => c.relation + "." + c.field));
  const theme = columns.find(c => c.relation === "WeddingSite" && c.field === "theme");
  const baseline = theme?.kind === "ThemeCode" && theme.typeSchema === schema && theme.nullable === "NO" && [
    "WeddingSite.id", "WeddingSite.status", "WeddingSite.publishedAt",
    "WeddingData.weddingSiteId", "Guest.weddingSiteId", "Guest.magicToken",
    "AudioTrack.id", "AudioTrack.title", "AudioTrack.artist", "AudioTrack.fileUrl",
    "AudioTrack.isActive", "AudioTrack.sortOrder", "AudioTrack.updatedAt",
  ].every(name => available.has(name));
  const names = new Set(releaseColumns.map(value => value.split(":")[0]));
  names.add("Guest.salutation");
  const modified = columns
    .filter(c => c.relation === "PlanningTool" || c.relation === "StudioVisit" || crewTableNames.includes(c.relation) || names.has(c.relation + "." + c.field))
    .map(c => [c.relation + "." + c.field, c.kind, c.nullable].join(":"));
  return {
    rows, baseline, columns: modified, themes: labels.map(e => e.label), schema, version,
    crewRelations: crewRelations.map(({ name, kind }) => name + ":" + kind),
  };
}

async function matchingEndpoints(runtime, direct) {
  // A cloned branch can have the same migration IDs. A random transaction-only
  // advisory lock distinguishes two live databases without writing test data.
  const id = randomBytes(8).readBigInt64BE();
  await direct.$transaction(async tx => {
    const [lock] = await tx.$queryRaw`SELECT pg_try_advisory_xact_lock(${id}::bigint) AS acquired`;
    requireSafe(lock.acquired, "Database identity check unavailable");
    const [probe] = await runtime.$queryRaw`SELECT pg_try_advisory_xact_lock(${id}::bigint) AS acquired`;
    requireSafe(probe.acquired === false, "Runtime and migration targets are not the same database");
  }, { timeout: 15000 });
}

async function release() {
  const mode = releaseMode(process.env, process.argv.slice(2));
  if (mode === "skip") {
    console.log("[schema] Skipped outside Vercel Production.");
    return;
  }
  const manifest = migrationManifest();
  requireReviewedFiles(manifest);
  requireSafe(process.env.POSTGRES_PRISMA_URL && process.env.POSTGRES_URL_NON_POOLING,
    "Missing PostgreSQL configuration");
  const { PrismaClient } = await import("@prisma/client");
  const runtime = new PrismaClient({ log: [] });
  const direct = new PrismaClient({ log: [], datasourceUrl: process.env.POSTGRES_URL_NON_POOLING });
  const preflight = async () => {
    const [left, right] = await Promise.all([inspect(runtime), inspect(direct)]);
    compareTargets(left, right);
    const result = releasePlan(manifest, left);
    requireSafe(releasePlan(manifest, right) === result, "Runtime and migration schemas disagree");
    return manifest.slice(left.rows.length).map(row => row.name);
  };
  try {
    const pending = await preflight();
    await matchingEndpoints(runtime, direct);
    if (!pending.length) {
      console.log("[schema] Verified: release already applied.");
      return;
    }
    if (mode === "check") {
      console.log("[schema] Verified pending: " + pending.join(", ") + ". No changes made.");
      return;
    }
    // Prisma owns the deployment lock and history; never bypass it via direct DDL.
    // Keep subprocess output private: database URLs can appear in diagnostics.
    console.log("[schema] Applying only: " + pending.join(", "));
    const proc = spawnSync(process.execPath, [
      join(root, "node_modules", "prisma", "build", "index.js"),
      "migrate", "deploy", "--schema", join(root, "prisma", "schema.prisma"),
    ], { cwd: root, stdio: "pipe", timeout: 120000, env: { ...process.env, CHECKPOINT_DISABLE: "1" } });
    requireSafe(proc.status === 0, "Prisma release failed; inspect migration state before retrying");
    requireSafe(!(await preflight()).length, "Post-release schema verification failed");
    console.log("[schema] Approved migrations applied and verified.");
  } finally {
    await Promise.allSettled([runtime.$disconnect(), direct.$disconnect()]);
  }
}

if (process.argv[1] && resolve(process.argv[1]) === thisFile) {
  release().catch(error => {
    const code = /^P\d{4}$/.test(error?.code ?? "") ? " (" + error.code + ")" : "";
    const reason = error instanceof ReleaseBlocked ? error.message : "Cannot verify release target" + code;
    console.error("[schema] Blocked: " + reason + ".");
    process.exitCode = 1;
  });
}
