import { spawn, spawnSync } from "node:child_process";
import { existsSync, mkdirSync } from "node:fs";
import { join, relative, resolve } from "node:path";

const projectRoot = resolve(import.meta.dirname, "..");
const dataDir = join(projectRoot, ".local-postgres");
const port = 55432;
const databaseUrl = `postgresql://vowly@127.0.0.1:${port}/wedding_builder?schema=public`;
// The built-in cluster must not inherit a libpq service or a host address from another project.
const clientEnv = {
  ...Object.fromEntries(Object.entries(process.env).filter(([key]) => !/^PG/i.test(key))),
  PGHOSTADDR: "127.0.0.1",
  PGCLIENTENCODING: "UTF8",
};

function postgresBin(name) {
  const root = "C:\\Program Files\\PostgreSQL\\18\\bin";
  const candidate = join(root, `${name}.exe`);
  return existsSync(candidate) ? candidate : name;
}

function run(command, args, options = {}) {
  const result = spawnSync(command, args, {
    cwd: projectRoot,
    encoding: "utf8",
    windowsHide: true,
    ...options,
  });
  if (result.status !== 0) {
    throw new Error(result.stderr || result.stdout || `${command} failed`);
  }
  return result.stdout;
}

function isReady() {
  return (
    spawnSync(
      postgresBin("pg_isready"),
      ["-h", "127.0.0.1", "-p", String(port)],
      { windowsHide: true, stdio: "ignore", env: clientEnv },
    ).status === 0
  );
}

function waitForReady() {
  for (let attempt = 0; attempt < 40; attempt += 1) {
    if (isReady()) return;
    Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 250);
  }
  throw new Error("Local PostgreSQL did not become ready in time.");
}

export function ensureLocalPostgres() {
  if (process.platform !== "win32") {
    return null;
  }

  if (!existsSync(join(dataDir, "PG_VERSION"))) {
    mkdirSync(dataDir, { recursive: true });
    run(postgresBin("initdb"), [
      "-D",
      dataDir,
      "-U",
      "vowly",
      "--auth=trust",
      "--encoding=UTF8",
      "--no-locale",
    ]);
  }

  if (!isReady()) {
    const server = spawn(
      postgresBin("postgres"),
      ["-D", dataDir, "-h", "127.0.0.1", "-p", String(port)],
      {
        cwd: projectRoot,
        detached: true,
        stdio: "ignore",
        windowsHide: true,
      },
    );
    server.unref();
    waitForReady();
  }

  const connection = ["-h", "127.0.0.1", "-p", String(port), "-U", "vowly", "-w"];
  const query = sql => run(postgresBin("psql"), [
    "-X", ...connection, "-d", "postgres", "-tAc", sql,
  ], { env: clientEnv }).trim();
  // An unrelated instance could already be listening on the built-in port.
  const directory = query("SHOW data_directory");
  if (!directory || relative(dataDir, directory)) {
    throw new Error("PostgreSQL port 55432 belongs to another cluster. No migrations applied.");
  }
  if (!query("SELECT 1 FROM pg_database WHERE datname='wedding_builder'")) {
    run(postgresBin("createdb"), [...connection, "wedding_builder"], { env: clientEnv });
  }

  return databaseUrl;
}

const targetError =
  "Set VOWLY_LOCAL_DATABASE_URL in your shell to a local PostgreSQL database " +
  "(e.g. postgresql://vowly@127.0.0.1:5432/wedding_builder?schema=public).";

function localTarget(value) {
  // Never pass arbitrary connection options to Prisma: e.g. host can override the address.
  // Do not surface the supplied URL in validation errors, as it may contain a password.
  const url = typeof value === "string" && URL.canParse(value) ? new URL(value) : null;
  if (!url || !["postgresql:", "postgres:"].includes(url.protocol) ||
      !["127.0.0.1", "[::1]", "localhost"].includes(url.hostname) ||
      url.pathname !== "/wedding_builder" || url.hash ||
      (url.search && url.search !== "?schema=public")) {
    throw new Error(targetError);
  }
  if (url.hostname === "localhost") url.hostname = "127.0.0.1";
  return url.href;
}

export function localDatabaseEnv(base = process.env) {
  // Only Windows can provision the project-owned cluster. Other platforms must opt in.
  const url = localTarget(base.VOWLY_LOCAL_DATABASE_URL ?? ensureLocalPostgres());
  return {
    ...base,
    VOWLY_LOCAL_DATABASE_URL: url,
    DATABASE_URL: url,
    POSTGRES_PRISMA_URL: url,
    POSTGRES_URL_NON_POOLING: url,
  };
}

export function applyLocalMigrations(env) {
  const target = localTarget(env.VOWLY_LOCAL_DATABASE_URL);
  if (env.DATABASE_URL !== target || env.POSTGRES_PRISMA_URL !== target ||
      env.POSTGRES_URL_NON_POOLING !== target) {
    throw new Error(targetError);
  }
  const prismaBin = join(
    projectRoot,
    "node_modules",
    "prisma",
    "build",
    "index.js",
  );
  run(process.execPath, [prismaBin, "migrate", "deploy"], { env });
}
