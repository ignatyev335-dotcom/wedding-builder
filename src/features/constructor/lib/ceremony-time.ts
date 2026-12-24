import type { TimelineEvent } from "@/entities/wedding/model";

export function retimeCeremony(events: TimelineEvent[], previous: string, next: string) {
  if (!next || next === previous) return events;
  const index = events.findIndex((event) => event.id === "ceremony" && event.time === previous);
  if (index < 0) return events;
  return events.map((event, n) => n === index ? { ...event, time: next } : event);
}
