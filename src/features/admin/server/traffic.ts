import type { Group } from "@/features/admin/lib/traffic-groups";
import { counterId, startGoal } from "@/features/analytics/metrics";
import type { AdminMetricsDays } from "../lib/product-metrics";

const metrics = ["users", "newUsers", "visits", "pageviews", "bounceRate", "avgVisitDurationSeconds",
  "goal" + startGoal + "reaches", "goal" + startGoal + "conversionRate", "goal" + startGoal + "visits"];

type ResponseData = {
  totals: (number | null)[];
  data: { dimensions: { name?: string }[]; metrics: number[] }[];
  sampled?: boolean;
};

async function query(token: string, dates: { date1:string; date2:string }, dimension?: string, detailed = false) {
  const params = new URLSearchParams({
    ...dates, ids: String(counterId), lang: "ru", accuracy: "full",
    metrics: dimension && !detailed ? "ym:s:visits" : metrics.map(name => "ym:s:" + name).join(","),
  });
  if (dimension) {
    params.set("dimensions", "ym:s:" + dimension);
    params.set("limit", detailed ? "100" : "8");
    params.set("sort", "-ym:s:visits");
  }
  const response = await fetch("https://api-metrika.yandex.net/stat/v1/data?" + params, {
    headers: { Authorization: "OAuth " + token }, cache: "no-store",
    redirect: "error", signal: AbortSignal.timeout(8500),
  });
  if (!response.ok) throw new Error([401,403].includes(response.status) ? "access" :
    response.status === 429 ? "quota" : "report");
  return await response.json() as ResponseData;
}

export async function getTraffic(token: string, days: AdminMetricsDays | { date1:string; date2:string }, now = new Date(), totalsOnly = false) {
  const moscow = new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Moscow" });
  const dates = typeof days === "object" ? days : { date1: moscow.format(new Date(+now - (days - 1) * 86400000)), date2: moscow.format(now) };
  const totals = await query(token, dates);
  if (!Array.isArray(totals.totals) || totals.totals.length !== metrics.length) throw Error("report");
  const [users, fresh, visits, views, bounce, duration, starts, rate, goalVisits] = totals.totals.map(n => n ?? 0);
  async function breakdown(dimension: string) {
    if (totalsOnly || !visits) return [];
    try {
      const result = await query(token, dates, dimension);
      return result.data.map(row => ({ name: row.dimensions[0]?.name || "Не определено", visits: row.metrics[0] }));
    } catch { return null; }
  }
  const [sources, devices, countries] = await Promise.all([
    breakdown("lastTrafficSource"), breakdown("deviceCategory"), breakdown("regionCountry"),
  ]);
  return { ...dates, users, fresh, visits, views, bounce, duration, starts, rate, goalVisits, sources, devices, countries,
    sampled: Boolean(totals.sampled) };
}

export type Traffic = Awaited<ReturnType<typeof getTraffic>>;

export async function getBreakdown(token:string, dates:{date1:string; date2:string}, group:Group){
  const response = await query(token,dates,group,true);
  const rows = response.data.map(({dimensions,metrics})=>{
    let name = dimensions[0]?.name?.trim().slice(0,200) || "Не определено";
    if(group==="startURL" || group==="endURL"){
      try {
        const {origin,pathname}=new URL(name);
        name = origin==="https://parazovet.ru" && /^\/(?:demo\/[a-z0-9-]+|(?:articles|tools)(?:\/[a-z0-9-]+)?)?$/.test(pathname)
          ? pathname : "Другой адрес";
      } catch {name="Не определено";}
    }
    const [users,,visits,views,bounce,seconds,starts,rate,goals] = metrics;
    return {name,users,visits,views,bounce,seconds,starts,rate,goals};
  });
  if(group==="date" || group==="hour") rows.sort((a,b)=>a.name.localeCompare(b.name,"ru",{numeric:true}));
  return {group,rows,sampled:Boolean(response.sampled)};
}
