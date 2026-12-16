export type TrafficReport =
  | { status: "loading" | "demo" | "error" | "forbidden" | "unconfigured" }
  | {
      status: "ready";
      users: number;
      visits: number;
      pageviews: number;
      counterId: string;
      receivedAt: string;
    };

function isCount(value: unknown): value is number {
  return typeof value === "number" && Number.isSafeInteger(value) && value >= 0;
}

// This endpoint reports a fixed seven-day window for the configured external counter.
// Never display a provider's raw error message, request parameters or partial totals.
export async function readTrafficReport(signal: AbortSignal, request: typeof fetch = fetch): Promise<TrafficReport> {
  try {
    const response = await request("/api/admin/metrika/summary", {
      credentials: "same-origin", cache: "no-store", signal,
    });
    if (response.status === 401 || response.status === 403) return { status: "forbidden" };
    if (!response.ok) return { status: "error" };
    const value: unknown = await response.json();
    if (!value || typeof value !== "object" || "error" in value) return { status: "error" };
    const { configured, visits, users, pageviews, period, counterId } = value as Record<string, unknown>;
    if (configured === false) return { status: "unconfigured" };
    if (configured !== true || period !== "7 дней" || typeof counterId !== "string" || !/^\d+$/.test(counterId)
      || !isCount(visits) || !isCount(users) || !isCount(pageviews)) return { status: "error" };
    return { status: "ready", users, visits, pageviews, counterId, receivedAt: new Date().toISOString() };
  } catch {
    return { status: "error" };
  }
}
