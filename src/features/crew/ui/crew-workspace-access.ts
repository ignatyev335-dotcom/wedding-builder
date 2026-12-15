const tokenFormat = /^[\w-]{43}$/;
export const invalidCrewInvite = Symbol("invalid crew invitation");
const tokenKey = (siteId: string) => "vowly.team.invite." + siteId;
type Browser = Pick<Window, "location" | "history" | "sessionStorage">;

function validInvite(hash: string) {
  const values = new URLSearchParams(hash.slice(1)).getAll("invite");
  return values.length === 1 && tokenFormat.test(values[0]) ? values[0] : null;
}

export function forgetCrewInvite(siteId: string, browser: Pick<Browser, "sessionStorage"> = window) {
  try { browser.sessionStorage.removeItem(tokenKey(siteId)); } catch { /* Storage may be disabled. */ }
}

export function captureCrewInvite(siteId: string, memory: string | null, browser: Browser = window) {
  const { pathname, search, hash } = browser.location;
  const hasInvite = new URLSearchParams(hash.slice(1)).has("invite");
  const query = new URLSearchParams(search);
  const ownerEntry = query.get("owner") === "1";
  if (!hasInvite && !ownerEntry) {
    if (memory) return memory;
    try {
      const value = browser.sessionStorage.getItem(tokenKey(siteId));
      return value && tokenFormat.test(value) ? value : null;
    } catch { return null; }
  }
  // Remove the credential from the address bar and address history before any fetch.
  if (ownerEntry) query.delete("owner");
  const remainingQuery = query.toString();
  browser.history.replaceState(browser.history.state, "", pathname + (remainingQuery ? "?" + remainingQuery : ""));
  const token = hasInvite ? validInvite(hash) : null;
  if (!token) forgetCrewInvite(siteId, browser);
  else {
    try { browser.sessionStorage.setItem(tokenKey(siteId), token); } catch { /* Keep it in memory. */ }
  }
  return hasInvite && !token ? invalidCrewInvite : token;
}

export function invitationUrl(path: string, origin: string, siteId: string) {
  try {
    const url = new URL(path, origin);
    const token = validInvite(url.hash);
    const exactPath = "/team/" + encodeURIComponent(siteId);
    return token && !url.search && url.origin === origin && url.pathname === exactPath
      ? origin + exactPath + "#invite=" + token : null;
  } catch { return null; }
}

export class CrewRequestError extends Error {
  readonly status: number;

  constructor(status: number) {
    super("Crew workspace request failed (" + status + ")");
    this.status = status;
  }
}

type Request = {
  members?: boolean;
  method?: "PATCH" | "POST";
  data?: unknown;
  signal?: AbortSignal;
};

export async function requestCrew<T>(
  siteId: string, token: string | null, options: Request = {}, send: typeof fetch = fetch,
): Promise<T> {
  const endpoint = "/api/crew-workspaces/" + encodeURIComponent(siteId) + (options.members ? "/members" : "");
  const headers = new Headers({ Accept: "application/json" });
  if (token) headers.set("X-Crew-Token", token);
  if (options.method) headers.set("Content-Type", "application/json");
  const response = await send(endpoint, {
    method: options.method ?? "GET",
    headers,
    body: options.method ? JSON.stringify(options.data) : undefined,
    signal: options.signal,
    credentials: "same-origin",
    cache: "no-store",
    redirect: "error",
    referrerPolicy: "no-referrer",
  });
  if (!response.ok) throw new CrewRequestError(response.status);
  return response.json();
}
