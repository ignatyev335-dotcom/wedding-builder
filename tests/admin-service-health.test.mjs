import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import { test } from "node:test";

// Never import the real Prisma client or use an inherited database connection.
registerHooks({
  resolve(name, context, next) {
    if (name === "@/lib/prisma") {
      return {
        shortCircuit: true,
        url: "data:text/javascript,export const prisma = { $queryRaw: (...args) => globalThis.__healthSQL(...args) };",
      };
    }
    return next(name, context);
  },
});
const { getAdminServiceHealth } = await import("../src/features/admin/server/service-health.ts");
delete process.env.WEDDING_MEDIA_DIR;
const fakeUrl = "postgresql://test:private-password@invalid.example/private-db";

test("unconfigured database never issues a probe or guesses the host", async () => {
  delete process.env.POSTGRES_PRISMA_URL;
  let queries = 0;
  globalThis.__healthSQL = () => { queries++; };
  const result = await getAdminServiceHealth();
  assert.equal(queries, 0);
  assert.deepEqual(result, {
    checkedAt: new Date(result.checkedAt).toISOString(),
    databaseMB: null, freeMB: null, database: "unconfigured", latencyMs: null, connections: null,
  });
});

test("one read-only query returns only measured timing, size and current database connections", async () => {
  process.env.POSTGRES_PRISMA_URL = fakeUrl;
  const queries = [];
  globalThis.__healthSQL = async (sql, ...args) => {
    queries.push([sql.join(" "), args]);
    return [{ ok: 1, connections: 8, bytes: 3145728n, unrelated: "must-not-leak" }];
  };
  const result = await getAdminServiceHealth();
  assert.equal(queries.length, 1);
  assert.match(queries[0][0], /SELECT\s+1\b/i);
  assert.match(queries[0][0], /pg_catalog\.pg_stat_database/i);
  assert.match(queries[0][0], /datname\s*=\s*(pg_catalog\.)?current_database\(\)/i);
  assert.deepEqual(queries[0][1], []);
  assert.ok(Number.isSafeInteger(result.latencyMs) && result.latencyMs >= 0);
  assert.deepEqual(result, {
    checkedAt: new Date(result.checkedAt).toISOString(),
    databaseMB: 3, freeMB: null, database: "ok", latencyMs: result.latencyMs, connections: 8,
  });
});

test("missing counters never turn into invented zeroes", async () => {
  process.env.POSTGRES_PRISMA_URL = fakeUrl;
  for (const connections of [null, undefined, -1, 1.1, "7"]) {
    globalThis.__healthSQL = async () => [{ ok: 1, connections }];
    const result = await getAdminServiceHealth();
    assert.equal(result.database, "ok");
    assert.equal(result.connections, null);
  }
});

test("a forbidden statistics view falls back to a plain connectivity check", async () => {
  process.env.POSTGRES_PRISMA_URL = fakeUrl;
  const queries = [];
  globalThis.__healthSQL = async sql => {
    queries.push(sql.join(""));
    if (queries.length === 1) throw { code: "P2010", meta: { code: "42501" } };
    return [{ ok: 1 }];
  };
  const result = await getAdminServiceHealth();
  assert.equal(queries.length, 2);
  assert.match(queries[1], /^\s*SELECT\s+1\s+AS\s+ok\s*$/i);
  assert.equal(result.database, "ok");
  assert.equal(result.connections, null);
});

test("failed and malformed checks expose neither diagnostics nor fabricated counters", async () => {
  process.env.POSTGRES_PRISMA_URL = fakeUrl;
  for (const probe of [
    () => { throw new Error(fakeUrl); },
    async () => { throw new Error(fakeUrl); },
    async () => [],
    async () => [{ ok: 0, connections: 5 }],
  ]) {
    globalThis.__healthSQL = probe;
    const result = await getAdminServiceHealth();
    assert.deepEqual(result, {
      checkedAt: new Date(result.checkedAt).toISOString(),
      databaseMB: null, freeMB: null, database: "unavailable", latencyMs: null, connections: null,
    });
  }
});

test("a stalled connection does not block the dashboard indefinitely", async t => {
  process.env.POSTGRES_PRISMA_URL = fakeUrl;
  t.mock.timers.enable({ apis: ["setTimeout"] });
  let reject;
  globalThis.__healthSQL = () => new Promise((_, fail) => { reject = fail; });
  const result = getAdminServiceHealth();
  t.mock.timers.tick(2_000);
  const health = await result;
  assert.equal(health.database, "timeout");
  assert.equal(health.latencyMs, null);
  assert.equal(health.connections, null);
  reject(new Error("Late failure must not become an unhandled rejection"));
});
