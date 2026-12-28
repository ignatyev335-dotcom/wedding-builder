import type { GuestTool } from "./guest-plan";
import type { Saved, Values } from "./plan";

export const projectKey = (project: string, tool: GuestTool) =>
  "parazovet:planning:project:v1:" + encodeURIComponent(project) + ":" + tool;

export function openPlan(storage: Storage, key: string): Saved {
  const raw = storage.getItem(key);
  if (raw === null) return { revision: 0, values: {} };
  const data = JSON.parse(raw);
  if (!Number.isSafeInteger(data?.revision) || data.revision < 1 || !data.values ||
    typeof data.values !== "object" || Array.isArray(data.values) ||
    Object.values(data.values).some(value => typeof value !== "string")) {
    throw new Error("Не удалось прочитать план");
  }
  return { revision: data.revision, values: data.values };
}

export function savePlan(storage: Storage, key: string, base: Saved, values: Values) {
  if (openPlan(storage, key).revision !== base.revision) return null;
  const next = { revision: base.revision + 1, values };
  storage.setItem(key, JSON.stringify(next));
  return next;
}
