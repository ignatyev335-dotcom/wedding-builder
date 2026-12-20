export const counterId = 115224346;
export const startGoal = 735632169;
export const origin = "https://parazovet.ru";

export function publicView(path: string, templates: readonly string[]) {
  if (path === "/") return origin + "/";
  const slug = path.split("/")[2];
  return templates.includes(slug) && path === "/demo/" + slug ? origin + path : null;
}

export function sourceOrigin(source: string) {
  try {
    const url = new URL(source);
    if (/^https?:$/.test(url.protocol) && url.origin !== origin) return url.origin + "/";
  } catch { /* No external referrer. */ }
  return "";
}
