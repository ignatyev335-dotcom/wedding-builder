export function quantity(value: string, max = 99999999) {
  const clean = value.replace(/\s/g, "");
  return /^\d*$/.test(clean) && Number(clean) <= max ? Number(clean) : null;
}

export function budget(limit: number, guests: number, menu: number, expenses: number[]) {
  const total = expenses.reduce((sum, item) => sum + item, guests * menu);
  return { total, balance: limit - total };
}

export function bottles(guests: number, servings: number, ml: number, capacity: number, reserve = 0) {
  if (!capacity || !ml) return null;
  return Math.ceil(guests * servings * ml * (100 + reserve) / (capacity * 100));
}

export function settlement(total: number, paid: number) {
  return { due: Math.max(0, total - paid), over: Math.max(0, paid - total) };
}

export function deadline(wedding: string, days: number) {
  const date = new Date(wedding + "T00:00:00Z");
  if (!Number.isFinite(date.getTime())) return "";
  date.setUTCDate(date.getUTCDate() - days);
  return date.toISOString().slice(0, 10);
}
