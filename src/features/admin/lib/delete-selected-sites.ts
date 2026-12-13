export async function deleteSelectedSites(ids: readonly string[]) {
  const results = await Promise.allSettled(ids.map(async id => {
    const response = await fetch(`/api/admin/sites/${encodeURIComponent(id)}`, { method: "DELETE" });
    const body = await response.json() as { ok?: boolean; code?: string } | null;
    if (response.ok && body?.ok === true) return "removed";
    if (response.status === 409 && body?.code === "ORDER_HISTORY") return "orders";
    return "unknown";
  }));
  const removed = new Set<string>();
  let protectedCount = 0;
  results.forEach((result, index) => {
    if (result.status !== "fulfilled") return;
    if (result.value === "removed") removed.add(ids[index]);
    if (result.value === "orders") protectedCount++;
  });
  const uncertain = ids.length - removed.size - protectedCount;
  const lines = [`Удалено сайтов: ${removed.size}.`];
  if (protectedCount) lines.push(`Сохранено сайтов с заказами: ${protectedCount}.`);
  if (uncertain) lines.push(`Не удалось подтвердить удаление: ${uncertain}. Обновите список.`);
  return { removed, message: lines.join(" ") };
}
