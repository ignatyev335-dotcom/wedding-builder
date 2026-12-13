// Provision an isolated, loopback-only cluster. Never inherit a project's database URL.
import { execFileSync } from "node:child_process";
import { randomInt } from "node:crypto";
import { copyFileSync, cpSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { PrismaClient } from "@prisma/client";

const root = new URL("../../", import.meta.url);

export function isolatedDatabase(t) {
  const pg = process.env.VOWLY_TEST_PG_BIN;
  if (!pg) throw new Error("Set VOWLY_TEST_PG_BIN for isolated PostgreSQL integration");
  const dir = mkdtempSync(join(tmpdir(), "vowly-admin-"));
  const cluster = join(dir, "cluster");
  const port = randomInt(49152, 65536);
  const url = `postgresql://testuser@127.0.0.1:${port}/postgres?schema=public`;
  const env = { PATH: process.env.PATH, HOME: dir, CHECKPOINT_DISABLE: "1",
    POSTGRES_PRISMA_URL: url, POSTGRES_URL_NON_POOLING: url };
  const command = (bin, ...args) => execFileSync(bin, args, { env, cwd: dir });
  const control = (...args) => command(join(pg, "pg_ctl"), "-D", cluster, "-w", ...args);
  command(join(pg, "initdb"), "-D", cluster, "-U", "testuser", "--no-locale", "--encoding=UTF8", "--auth=trust");
  control("-l", join(dir, "pg.log"), "-o", `-h 127.0.0.1 -p ${port} -c unix_socket_directories=''`, "start");
  const db = new PrismaClient({ datasourceUrl: url });
  t.after(async () => {
    await db.$disconnect();
    control("-m", "fast", "stop");
    rmSync(dir, { recursive: true, force: true });
  });
  cpSync(new URL("prisma/migrations/", root), join(dir, "prisma", "migrations"), { recursive: true });
  copyFileSync(new URL("prisma/schema.prisma", root), join(dir, "prisma", "schema.prisma"));
  command(process.execPath, fileURLToPath(new URL("node_modules/prisma/build/index.js", root)), "migrate", "deploy");
  return db;
}
