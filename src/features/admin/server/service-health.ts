import { statfs } from "node:fs/promises";
import { performance } from "node:perf_hooks";

import { prisma } from "@/lib/prisma";

export type AdminServiceHealth = {
  checkedAt: string;
  databaseMB: number | null;
  freeMB: number | null;
  database: "ok" | "timeout" | "unavailable" | "unconfigured";
  /** Round trip from this server, including any wait for a pooled connection. */
  latencyMs: number | null;
  /** PostgreSQL connections to this DB, including idle clients and this probe. */
  connections: number | null;
};

type ProbeRow = { ok: number; bytes?: bigint; connections?: number | null };
const deadlineMs = 1800;

async function queryDatabase() {
  try {
    return await prisma.$queryRaw<ProbeRow[]>`
      SELECT 1 AS ok, pg_database_size(current_database()) AS bytes,
        (SELECT numbackends FROM pg_catalog.pg_stat_database
         WHERE datname = current_database()) AS connections
    `;
  } catch (error) {
    // A managed DB may disallow reading statistics while ordinary queries work.
    const fault = error as { code?: string; meta?: { code?: string } } | null;
    if (fault?.code !== "P2010" || fault.meta?.code !== "42501") throw error;
    return await prisma.$queryRaw<ProbeRow[]>`SELECT 1 AS ok`;
  }
}

/** Server-only, invoked after the workspace's admin check. Never expose DB diagnostics. */
export async function getAdminServiceHealth(): Promise<AdminServiceHealth> {
  const disk = process.env.WEDDING_MEDIA_DIR
    ? await statfs(process.env.WEDDING_MEDIA_DIR).catch(() => null) : null;
  const snapshot = (
    database: AdminServiceHealth["database"],
    latencyMs: number | null = null,
    connections: number | null = null,
    databaseMB: number | null = null,
  ): AdminServiceHealth => ({
    checkedAt: new Date().toISOString(),
    databaseMB, freeMB: disk ? Math.floor(disk.bavail * disk.bsize / 1048576) : null,
    database, latencyMs, connections,
  });
  if (!process.env.POSTGRES_PRISMA_URL?.trim()) return snapshot("unconfigured");

  const started = performance.now();
  let timeout: ReturnType<typeof setTimeout> | undefined;
  try {
    // Bound the dashboard wait; the Prisma driver manages its own connection timeout.
    const rows = await Promise.race([
      queryDatabase(),
      new Promise<"timeout">(resolve => {
        timeout = setTimeout(() => resolve("timeout"), deadlineMs);
      }),
    ]);
    if (rows === "timeout") return snapshot("timeout");
    const row = rows[0];
    if (row?.ok !== 1) return snapshot("unavailable");
    const count = row.connections;
    return snapshot(
      "ok",
      Math.round(performance.now() - started),
      typeof count === "number" && Number.isSafeInteger(count) && count >= 0 ? count : null,
      typeof row.bytes === "bigint" ? Math.ceil(Number(row.bytes) / 1048576) : null,
    );
  } catch {
    return snapshot("unavailable");
  } finally {
    clearTimeout(timeout);
  }
}
