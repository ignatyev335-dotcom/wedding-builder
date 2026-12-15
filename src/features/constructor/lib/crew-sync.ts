import type { CrewTimingItem } from "@/entities/wedding/model";

export type FocusedTiming = { id: string; field: "description" | "time" | "contactPerson" };
export type CrewSyncResult = "synced" | "deferred" | "blocked";

const fields = ["time", "description", "contactPerson"] as const;
const unchanged = (a: CrewTimingItem, b: CrewTimingItem) => fields.every(key => a[key] === b[key]);

// The shared board can change one field while the couple edits another.
// A collision, or editing a row the other side deleted, must never be guessed.
export function mergeCrewTimings(
  saved: CrewTimingItem[], local: CrewTimingItem[], remote: CrewTimingItem[],
): CrewTimingItem[] | null {
  if (saved === local) return remote;
  const before = new Map(saved.map(row => [row.id, row]));
  const ours = new Map(local.map(row => [row.id, row]));
  const theirs = new Set(remote.map(row => row.id));
  const result: CrewTimingItem[] = [];
  let changed = false;
  for (const row of remote) {
    const source = before.get(row.id);
    const mine = ours.get(row.id);
    if (!source) {
      if (mine && !unchanged(mine, row)) return null;
      result.push(row);
      continue;
    }
    if (!mine) {
      if (!unchanged(source, row)) return null;
      changed = true;
      continue;
    }
    const merged = { ...row };
    for (const field of fields) {
      if (source[field] === mine[field] || mine[field] === row[field]) continue;
      if (row[field] !== source[field]) return null;
      merged[field] = mine[field];
      changed = true;
    }
    result.push(merged);
  }
  for (const row of local) {
    if (theirs.has(row.id)) continue;
    const source = before.get(row.id);
    if (source && !unchanged(source, row)) return null;
    if (!source) {
      result.push(row);
      changed = true;
    }
  }
  if (result.length > 60) return null;
  return changed ? result : remote;
}

// Compare the content that would be written, not response key insertion order.
// String equality leaves large base64 files alone rather than serializing them.
export function sameEditorValue(a: unknown, b: unknown): boolean {
  if (a === b) return true;
  if (!a || !b || typeof a !== "object" || typeof b !== "object") return false;
  if (Array.isArray(a) || Array.isArray(b)) {
    return Array.isArray(a) && Array.isArray(b) && a.length === b.length &&
      a.every((value, i) => sameEditorValue(value, b[i]));
  }
  const left = a as Record<string, unknown>, right = b as Record<string, unknown>;
  const keys = new Set([...Object.keys(left), ...Object.keys(right)]);
  return Array.from(keys).every(key => sameEditorValue(left[key], right[key]));
}
