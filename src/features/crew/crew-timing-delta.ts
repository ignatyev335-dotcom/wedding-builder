type CrewRow = {
  id: string;
  description: string;
  time: string;
  contactPerson: string;
  sortOrder: number;
};

/** Preserve row identity across the couple's autosaves. The team attaches
 * assignments and replies to this same ID, not to an order or task description. */
export function crewTimingDelta(prior: readonly CrewRow[], next: readonly CrewRow[]) {
  const previous = new Map(prior.map(row => [row.id, row]));
  const wanted = new Set(next.map(row => row.id));
  const insert: CrewRow[] = [];
  const update: CrewRow[] = [];
  for (const row of next) {
    const old = previous.get(row.id);
    if (!old) insert.push(row);
    else if (old.time !== row.time || old.description !== row.description ||
      old.contactPerson !== row.contactPerson || old.sortOrder !== row.sortOrder) update.push(row);
  }
  return { insert, update, remove: prior.filter(row => !wanted.has(row.id)).map(row => row.id) };
}
