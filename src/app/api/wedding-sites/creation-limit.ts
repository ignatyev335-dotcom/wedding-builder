import { createHash } from "node:crypto";

// Burst protection, not an account quota: scoped to this server instance only.
// Do not persist IP addresses or rely on headers supplied by an untrusted proxy.
const buckets = new Map<string, { until: number; count: number }>();
const windowMs = 60_000;

function take(key: string, limit: number, now: number) {
  const prior = buckets.get(key);
  if (prior && prior.until > now) {
    if (prior.count >= limit) return Math.ceil((prior.until - now) / 1000);
    prior.count++;
    return 0;
  }
  if (buckets.size >= 4096) {
    for (const [id, value] of buckets) if (value.until <= now) buckets.delete(id);
    if (buckets.size >= 4096) return 1;
  }
  buckets.set(key, { until: now + windowMs, count: 1 });
  return 0;
}

export function creationRetryAfter(request: Request, guestId?: string, now = Date.now()) {
  const viaEdge = process.env.VERCEL === "1" ? request.headers.get("x-vercel-forwarded-for") : null;
  const ip = viaEdge?.split(",")[0]?.trim();
  const network = ip ? createHash("sha256").update(ip).digest("hex") : "shared";
  const refused = take("edge:" + network, ip ? 40 : 150, now);
  if (refused || !guestId) return refused;
  return take("owner:" + guestId, 15, now);
}
