import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { pathToFileURL } from "node:url";

const host = "parazovet.ru";
const base = "https://" + host;
const pilot = base + "/articles/guests-rsvp";
const allowed = /^https:\/\/parazovet\.ru\/(?:(?:articles|tools)(?:\/[a-z0-9-]+)?|demo\/[a-z0-9-]+)?$/;

export function plan(previous, current) {
  const urls = [...new Set([...Object.keys(current), ...Object.keys(previous ?? {})])];
  if (urls.some(url => !allowed.test(url))) throw Error("Unexpected sitemap URL");
  if (!previous) return urls.filter(url => url === pilot);
  return urls.filter(url => previous[url] !== current[url]);
}

export function fingerprint(html) {
  const text = html.replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1>/gi, "")
    .replace(/<footer\b[^>]*\sdata-journal-credit="true"[^>]*>[\s\S]*?<\/footer>/gi, "")
    .replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
  return createHash("sha256").update(text).digest("hex");
}

function listingFingerprint(path, html) {
  // Ignore variable preview cards, session links and Next.js hydration data.
  const source = html.replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1>/gi, "");
  const heading = source.match(/<h1\b[^>]*>[\s\S]*?<\/h1>/i)?.[0];
  if (!heading) throw Error("Missing listing heading: " + path);
  const title = source.match(/<title>[^<]*<\/title>/i)?.[0] ?? "";
  const description = source.match(/<meta\b[^>]*name="description"[^>]*>/i)?.[0] ?? "";
  const section = path === "/"
    ? source.match(/<section\b[^>]*id="faq"[^>]*>[\s\S]*?<\/section>/i)?.[0]
    : source.match(/<nav\b[^>]*aria-label="Страницы статей"[^>]*>[\s\S]*?<\/nav>/i)?.[0];
  return fingerprint([title, heading, section, description.replace(/[<>]/g, "")].join(" "));
}

export async function submit(urlList, key, request = fetch) {
  const { status } = await request("https://yandex.com/indexnow", {
    method: "POST", redirect: "error", signal: AbortSignal.timeout(15000),
    headers: { "Content-Type": "application/json; charset=utf-8" },
    body: JSON.stringify({ host, key, keyLocation: base + "/indexnow.txt", urlList }),
  });
  if (![200, 202].includes(status)) throw Error("IndexNow HTTP " + status);
  return status;
}

async function live(path) {
  const response = await fetch(base + path, { redirect: "error", signal: AbortSignal.timeout(10000) });
  if (!response.ok) throw Error("Public check HTTP " + response.status);
  return response.text();
}

export async function snapshot(xml, root, previous, load = live) {
  const current = Object.fromEntries([...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => [m[1], ""]));
  if (!(base + "/" in current) || !(base + "/articles" in current)) throw Error("Incomplete sitemap");
  plan(previous, current);
  for (const url of Object.keys(current)) {
    const path = url.slice(base.length);

    if (path === "/" || path === "/articles") {
      current[url] = listingFingerprint(path, await load(path));
      continue;
    }
    // Demos are rendered on request. Keep the much larger static catalog local.
    const html = path.startsWith("/demo/")
      ? await load(path)
      : readFileSync(root + path + ".html", "utf8");
    current[url] = fingerprint(html);
  }
  return current;
}

async function run() {
  const state = readFileSync(0, "utf8");
  const previous = state ? JSON.parse(state) : null;
  const key = readFileSync("public/indexnow.txt", "utf8").trim();
  if (!/^[a-zA-Z0-9-]{8,128}$/.test(key) || (await live("/indexnow.txt")).trim() !== key)
    throw Error("Verification file mismatch");
  const root = ".next/server/app";
  const xml = await live("/sitemap.xml");
  if (xml.trim() !== readFileSync(root + "/sitemap.xml.body", "utf8").trim())
    throw Error("Sitemap release mismatch");
  const current = await snapshot(xml, root, previous);
  const changes = plan(previous, current);
  const removed = changes.filter(url => !(url in current));
  if (removed.length > 20 || changes.length > 1000 ||
      (previous && changes.length >= Object.keys(current).length))
    throw Error("Review large sitemap delta");
  const status = changes.length ? await submit(changes, key) : "unchanged";
  console.error("IndexNow", status, "sent", changes.length, "removed", removed.length, "total", Object.keys(current).length);
  process.stdout.write(JSON.stringify(current));
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  await run();
}
