export type AdminMetricsDays = 7 | 30 | 90;
export const productMetricsTimeZone = "Europe/Moscow";

export type AdminMetricsDay = {
  /** Calendar date in Moscow, not a timestamp in the visitor's time zone. */
  date: string;
  accounts: number;
  sites: number;
  replies: number;
};

export type AdminProductMetrics = {
  asOf: string;
  timeZone: typeof productMetricsTimeZone;
  totals: {
    /** Customer accounts only; excludes anonymous profiles and staff. */
    accounts: number;
    /** Anonymous customer profiles, not unique visitors or active users. */
    anonymousProfiles: number;
    sites: number;
    published: number;
    drafts: number;
    archived: number;
    /** One per guest form with a recorded response, including declines. */
    replies: number;
  };
  /** Last 90 Moscow calendar days, oldest first; today is partial. */
  daily: AdminMetricsDay[];
  /** Current project themes, including unpublished and archived projects. */
  templates: { theme: string; sites: number }[];
};

const calendar = new Intl.DateTimeFormat("en-US", {
  timeZone: productMetricsTimeZone, year: "numeric", month: "2-digit", day: "2-digit",
});

export function createProductMetricDays(now: Date, length = 90): AdminMetricsDay[] {
  // Treat the Moscow calendar label as a calendar day, never as the viewer's local time.
  const parts = Object.fromEntries(calendar.formatToParts(now).map(({ type, value }) => [type, value]));
  const today = Date.UTC(Number(parts.year), Number(parts.month) - 1, Number(parts.day));
  return Array.from({ length }, (_, i) => ({
    date: new Date(today - (length - 1 - i) * 86_400_000).toISOString().slice(0, 10),
    accounts: 0, sites: 0, replies: 0,
  }));
}

export function productMetricsDays(metrics: AdminProductMetrics, days: AdminMetricsDays) {
  return metrics.daily.slice(-days);
}

// The second half of a 180-day snapshot always has a complete comparison period.
export function analyticsRange(dates: string[], from: string, to: string) {
  const first = dates.indexOf(from);
  const last = dates.indexOf(to);
  if (first < dates.length - 90 || first < 0 || last < first) return null;
  const length = last - first + 1;
  if (first < length) return null;
  return { from, to, length, previousFrom: dates[first - length], previousTo: dates[first - 1] };
}
