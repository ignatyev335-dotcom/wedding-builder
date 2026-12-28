import { createHash } from "node:crypto";

// Local burst protection. Never persist addresses or trust forwarded IPs off the edge.
const windows = new Map<string, { expires: number; count: number }>();

export function passwordRetryAfter(request: Request, identity: string, now = Date.now()) {
  const ip = process.env.TRUST_CADDY === "1" ? request.headers.get("x-parazovet-client") : null;
  return take([["network", ip || "shared", ip ? 40 : 200], ["account", identity, 10]], now, 60_000);
}

export function mailRetryAfter(request: Request, now = Date.now()) {
  const ip = process.env.TRUST_CADDY === "1" ? request.headers.get("x-parazovet-client") : null;
  return ip ? take([["mail", ip, 20]], now, 3600_000) : take([["mail", "shared", 40]], now, 60_000);
}

export function supportRetryAfter(request: Request) {
  const ip = process.env.TRUST_CADDY === "1" ? request.headers.get("x-parazovet-client") : null;
  return take([["support", ip || "shared", ip ? 5 : 20]], Date.now(), 3600_000);
}

function take(limits: [string, string, number][], now: number, duration: number) {
  for (const [prefix, value, limit] of limits) {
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
    windows.set(key, { expires: now + duration, count: 1 });
  }
  return 0;
}
