import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import test from "node:test";

const src = new URL("../src/", import.meta.url);
const fixture = globalThis.__traffic = { actor: null, value: null, log: [] };
const stubs = new Map([
  ["@/lib/auth/admin-session", "export const getCurrentAdmin = () => globalThis.__traffic.actor"],
  ["@/features/admin/server/audit-log", "export const writeAdminAuditLog = row => globalThis.__traffic.log.push(row)"],
  ["@/lib/prisma", `export const prisma = { systemSetting: {
    findUnique: () => globalThis.__traffic.value,
    upsert: ({create}) => { globalThis.__traffic.value = create }
  }}`],
]);
registerHooks({
  resolve(name, context, next) {
    if (stubs.has(name)) return { shortCircuit: true, url: "data:text/javascript," + encodeURIComponent(stubs.get(name)) };
    if (name.startsWith("@/")) return { shortCircuit: true, url: new URL(name.slice(2) + ".ts", src).href };
    return next(name, context);
  },
});
const { publicView, sourceOrigin, counterId } = await import("@/features/analytics/metrics");
const { GET, POST } = await import("@/app/api/admin/traffic/route");
const { getTraffic } = await import("@/features/admin/server/traffic");

test("the homepage and exact public templates are measured without private referrer paths", () => {
  for (const path of ["/admin", "/admin/demo", "/create", "/login", "/team/abc", "/wedding/a", "/dashboard", "/builder/private",
    "/demo/secret", "/demo/in-frame/preview", "/demo/in-frame?guest=secret"]) {
    assert.equal(publicView(path, ["in-frame"]), null);
  }
  assert.equal(publicView("/", []), "https://parazovet.ru/");
  assert.equal(publicView("/demo/in-frame", ["in-frame"]), "https://parazovet.ru/demo/in-frame");
  assert.equal(sourceOrigin("https://parazovet.ru/wedding/test?guest=secret"), "");
  assert.equal(sourceOrigin("https://ya.ru/search?text=private"), "https://ya.ru/");
});

test("only catalog-approved public articles and tools can report their own path", () => {
  for (const path of ["/articles", "/articles/guests-rsvp", "/tools", "/tools/venues"]) {
    assert.equal(publicView(path, [], path), "https://parazovet.ru" + path);
    assert.equal(publicView(path, []), null);
    assert.equal(publicView(path, [], "/articles/other"), null);
  }
  for (const path of ["/create", "/admin", "/wedding/a", "/articles/../private", "/tools/x/y",
    "/articles?q=name", "/articles/a?guest=secret", "/tools/budget#private", "/dashboard"]) {
    assert.equal(publicView(path, [], path), null);
  }
});

test("read-only traffic API checks permissions, isolates counter and never returns credentials", async t => {
  process.env.AUTH_SECRET = crypto.randomUUID();
  delete process.env.YANDEX_METRICA_READ_TOKEN;
  const url = "https://parazovet.ru/api/admin/traffic?days=7&ids=12345";
  const token = crypto.randomUUID();
  const post = (site = "same-origin") => POST(new Request(url, {method: "POST",
    headers: { "content-type": "application/json", "sec-fetch-site": site }, body: JSON.stringify({ token }) }));
  let rejected = false;
  const requests = [];
  t.mock.method(globalThis, "fetch", async (input, init) => {
    const endpoint = new URL(input);
    requests.push(endpoint);
    if (init.headers.Authorization !== "OAuth " + token || rejected) return new Response(null, {status:403});
    if (endpoint.searchParams.has("dimensions")) return Response.json({data:[{dimensions:[{name:"Россия"}],metrics:endpoint.searchParams.get("metrics").includes(",")?[2,1,3,7,12,120,2,33.3,1]:[3]}]});
    return Response.json({ totals:[2,1,3,7,12,120,2,33.3,1] });
  });
  assert.equal((await GET(new Request(url))).status, 403);
  assert.equal((await post()).status, 403);
  fixture.actor = { id:"admin" };
  assert.equal((await post("cross-site")).status, 403);
  assert.deepEqual(await (await GET(new Request(url))).json(), {connected:false});
  assert.equal(requests.length, 0);
  assert.equal((await post()).status, 200);
  const old = fixture.value;
  assert.ok(old.isSecret);
  const response = await GET(new Request(url));
  const result = await response.json();
  assert.ok(!JSON.stringify([result, old, fixture.log]).includes(token));
  assert.equal(result.report.visits, 3);
  assert.equal(result.report.starts,2);
  assert.equal(result.report.goalVisits,1);
  assert.equal(result.report.countries[0].name, "Россия");
  assert.match(response.headers.get("cache-control"), /no-store/);
  const report = await getTraffic(token, 7, new Date("2026-12-31T21:15:00Z"));
  assert.equal(report.date1, "2026-12-26");
  assert.equal(report.date2, "2027-01-01");
  assert.ok(requests.every(u => u.origin === "https://api-metrika.yandex.net" &&
    u.searchParams.get("ids") === String(counterId) && !u.href.includes(token)));
  const { createProductMetricDays } = await import("@/features/admin/lib/product-metrics");
  const dates = createProductMetricDays(new Date()).map(day => day.date);
  const from = dates.at(-6), to = dates.at(-4);
  const custom = await GET(new Request(url + "&from=" + from + "&to=" + to + "&compare=1"));
  const body = await custom.json();
  assert.deepEqual([body.report.date1, body.report.date2], [from, to]);
  assert.deepEqual([body.previous.date1, body.previous.date2], [dates.at(-9), dates.at(-7)]);
  const deep = await GET(new Request(url + "&group=browser"));
  const detailed = await deep.json();
  assert.equal(detailed.detail.group, "browser");
  assert.equal(detailed.detail.rows[0].visits, 3);
  assert.equal(requests.at(-1).searchParams.get("dimensions"), "ym:s:browser");
  assert.match(requests.at(-1).searchParams.get("metrics"), /goal\d+visits/);
  const before = requests.length;
  assert.equal((await GET(new Request(url + "&group=clientID"))).status, 400);
  assert.equal(requests.length, before);
  for (const suffix of ["&from=bad", "&from=" + to + "&to=" + from, "&from=2020-01-01&to=2099-12-31"]) {
    assert.equal((await GET(new Request(url + suffix))).status, 400);
  }
  assert.equal(requests.length, before);
  rejected = true;
  assert.equal((await post()).status, 422);
  assert.equal(old, fixture.value);
});
