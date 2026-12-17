import { createHash } from "node:crypto";

// Local burst protection. Never persist addresses or trust forwarded IPs off the edge.
const windows = new Map<string, { expires: number; count: number }>();

export function passwordRetryAfter(request: Request, identity: string, now = Date.now()) {
  const ip = process.env.VERCEL === "1" ? request.headers.get("x-vercel-forwarded-for")?.split(",")[0].trim() : "";
  for (const [prefix, value, limit] of [["network", ip || "shared", ip ? 40 : 200], ["account", identity, 10]] as const) {
    const key = prefix + createHash("sha256").update(value).digest("hex");
    const window = windows.get(key);
    if (window && window.expires > now) {
      if (++window.count > limit) return Math.ceil((window.expires - now) / 1000);
      continue;
    }
    if (windows.size >= 4096) {
      for (const [id, item] of windows) if (item.expires <= now) windows.delete(id);
      if (windows.size >= 4096) return 1;
    }
    windows.set(key, { expires: now + 60_000, count: 1 });
  }
  return 0;
}
