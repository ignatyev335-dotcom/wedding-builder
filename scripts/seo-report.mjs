import { registerHooks } from "node:module";
import { counterId, startGoal } from "../src/features/analytics/metrics.ts";

export async function getOrganic(token, request = fetch) {
  const url = new URL("https://api-metrika.yandex.net/stat/v1/data");
  url.search = new URLSearchParams({
    ids: String(counterId), date1: "30daysAgo", date2: "today",
    metrics: "ym:s:visits,ym:s:goal" + startGoal + "visits",
    filters: "ym:s:lastTrafficSource=='organic' AND ym:s:isRobot=='No'",
    dimensions: "ym:s:date", sort: "ym:s:date", accuracy: "full", limit: "32",
  });
  const result = await request(url, {
    headers: { Authorization: "OAuth " + token }, redirect: "error", signal: AbortSignal.timeout(12000),
  });
  if (!result.ok) throw Error("metrica " + result.status);
  const { data, sampled } = await result.json();
  if (!Array.isArray(data) || sampled) throw Error("incomplete");
  return data.map(({ dimensions, metrics }) => {
    const day = dimensions[0].name;
    const [visits, starts] = metrics;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(day) || ![visits, starts].every(Number.isSafeInteger) ||
        starts < 0 || visits < starts) throw Error("invalid");
    return { day, visits, starts };
  });
}

// Runs inside the web container. Neither the credential nor raw report rows leave it.
if (import.meta.main) {
  registerHooks({ resolve(name, context, next) {
    if (name === "@/lib/prisma") return { shortCircuit: true, url: new URL("../src/lib/prisma.ts", import.meta.url).href };
    return next(name, context);
  } });
  const { prisma } = await import("../src/lib/prisma.ts");
  try {
    const { getSystemSettingValue } = await import("../src/lib/system-settings.ts");
    const token = await getSystemSettingValue("YANDEX_METRICA_READ_TOKEN");
    if (!token) throw Error("not connected");
    console.log(JSON.stringify(await getOrganic(token)));
  } catch (error) {
    console.error(/^metrica \d{3}$/.test(error.message) ? error.message : "report unavailable");
    process.exitCode = 1;
  } finally { await prisma.$disconnect(); }
}
