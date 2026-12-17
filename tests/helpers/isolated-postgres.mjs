// Provision an isolated, loopback-only cluster. Never inherit a project's database URL.
import { execFileSync } from "node:child_process";
import { randomInt } from "node:crypto";
import { copyFileSync, cpSync, mkdtempSync, readFileSync } from "node:fs";
import { rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { PrismaClient } from "@prisma/client";

const root = new URL("../../", import.meta.url);

export function startTestCluster(t) {
  const pg = process.env.VOWLY_TEST_PG_BIN;
  if (!pg) throw new Error("Set VOWLY_TEST_PG_BIN for isolated PostgreSQL integration");
  const dir = mkdtempSync(join(tmpdir(), "vowly-admin-"));
  const cluster = join(dir, "cluster");
  const env = { PATH: process.env.PATH, SystemRoot: process.env.SystemRoot, HOME: dir, CHECKPOINT_DISABLE: "1" };
  const command = (bin, ...args) => execFileSync(bin, args, { env, cwd: dir, windowsHide:true });
  const control = (...args) => execFileSync(join(pg, "pg_ctl"), ["-D", cluster, "-w", ...args],
    { env, stdio: "ignore", windowsHide: true });
  command(join(pg, "initdb"), "-D", cluster, "-U", "testuser", "--no-locale", "--encoding=UTF8", "--auth=trust");
  // Random ports can fall in a Windows reservation. Also avoid passing the
  // parent's pipes to a long-running postgres.exe: Node would wait for EOF.
  let port;
  for (let attempt = 0; ; attempt++) {
    port = randomInt(20000, 48000);
    try {
      control("-l", join(dir, "pg.log"), "-o", `-h 127.0.0.1 -p ${port} -c unix_socket_directories=`, "start");
      break;
    } catch (error) {
      if (attempt >= 2 || !readFileSync(join(dir, "pg.log"), "utf8").includes("could not bind")) throw error;
    }
  }
  const url = name => `postgresql://testuser@127.0.0.1:${port}/${name}?schema=public`;
  let db;
  t.after(async () => {
    await db?.$disconnect();
    control("-m", "fast", "stop");
    await rm(dir, { recursive: true, force: true, maxRetries: 12, retryDelay: 200 });
  });
  return { dir, env, url, client: () => db ??= new PrismaClient({ datasourceUrl: url("postgres") }) };
}

export function isolatedDatabase(t) {
  const { dir, env, url, client } = startTestCluster(t);
  cpSync(new URL("prisma/migrations/", root), join(dir, "prisma", "migrations"), { recursive: true });
  copyFileSync(new URL("prisma/schema.prisma", root), join(dir, "prisma", "schema.prisma"));
  execFileSync(process.execPath, [fileURLToPath(new URL("node_modules/prisma/build/index.js", root)), "migrate", "deploy"], {
    cwd: dir, windowsHide: true,
    env: { ...env, POSTGRES_PRISMA_URL: url("postgres"), POSTGRES_URL_NON_POOLING: url("postgres") },
  });
  return client();
}
