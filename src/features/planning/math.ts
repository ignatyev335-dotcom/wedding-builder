export function quantity(value: string, max = 99999999) {
  const clean = value.replace(/\s/g, "");
  return /^\d*$/.test(clean) && Number(clean) <= max ? Number(clean) : null;
}

export function budget(limit: number, guests: number, menu: number, expenses: number[]) {
  const total = expenses.reduce((sum, item) => sum + item, guests * menu);
  return { total, balance: limit - total };
}

export function bottles(guests: number, servings: number, ml: number, capacity: number) {
  if (!capacity || !ml) return null;
  return Math.ceil(guests * servings * ml / capacity);
}
