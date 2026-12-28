import type { CrewTimingItem, WeddingBuilderData } from "@/entities/wedding/model";

export const timingLimit = 60;
type Source = Pick<WeddingBuilderData, "siteId" | "timelineEvents" | "crewTimings">;
const key = (time: string, title: string) => time + ":" + title.trim().replace(/\s+/g, " ").toLowerCase();

export function programOptions({ siteId, timelineEvents, crewTimings }: Source) {
  const tasks = new Map(crewTimings.map(task => [key(task.time, task.description), task]));
  const seen = new Set<string>();
  return timelineEvents.flatMap(({ id, time, title }) => {
    const description = title.trim();
    const match = key(time, description);
    if (!description || !/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(time) || seen.has(match)) return [];
    seen.add(match);
    // Crew IDs are global; scope common event IDs like "ceremony" to this wedding.
    // Legacy IDs outside the task format still match by time and description.
    const source = siteId && "program_" + siteId.length + "_" + siteId + "_" + id;
    const taskId = source && /^[\w-]{1,100}$/.test(source) ? source : null;
    const existing = crewTimings.find(task => task.id === taskId) ?? tasks.get(match);
    return [{ id, taskId, time, description, existing }];
  }).sort((a, b) => a.time.localeCompare(b.time));
}

export function programAdditions(data: Source, selected: ReadonlySet<string>): CrewTimingItem[] {
  const rows = programOptions(data).filter(row => !row.existing && selected.has(row.id));
  if (rows.length + data.crewTimings.length > timingLimit) return [];
  return rows.map(({ taskId, time, description }) => ({
    id: taskId ?? crypto.randomUUID(), time, description, contactPerson: "",
  }));
}
