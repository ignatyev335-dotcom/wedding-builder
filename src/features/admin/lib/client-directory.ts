export type AdminClient = {
  id: string;
  name: string | null;
  email: string | null;
  anonymous: boolean;
  sitesCount: number;
};

export type AdminClientFilter = "all" | "accounts" | "anonymous";

const normalize = (value: string) => value.trim().toLocaleLowerCase("ru-RU").replaceAll("ё", "е");

export function filterAdminClients(clients: AdminClient[], query: string, filter: AdminClientFilter) {
  const needle = normalize(query);
  return clients.filter(client => {
    if (filter === "accounts" && client.anonymous || filter === "anonymous" && !client.anonymous) return false;
    return !needle || normalize([client.name, client.email, client.anonymous ? "без аккаунта" : "аккаунт"].join(" ")).includes(needle);
  });
}

export function safeAdminOwnerFilter(value: string | string[] | undefined) {
  return typeof value === "string" && /^[a-zA-Z0-9_-]{1,80}$/.test(value) ? value : undefined;
}
