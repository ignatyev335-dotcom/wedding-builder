import { execFileSync } from "node:child_process";
import { appendFileSync } from "node:fs";
import { setTimeout as delay } from "node:timers/promises";
import { homedir } from "node:os";
import { join } from "node:path";
import { registerHooks } from "node:module";
import { chromium } from "playwright";

export function checkMap(actual, expected) {
  const errors = expected.filter(url => !actual.includes(url)).map(url => "missing " + url);
  if (actual.some(url => !expected.includes(url))) errors.push("unexpected URL in sitemap");
  if (new Set(actual).size !== actual.length) errors.push("duplicate in sitemap");
  return errors;
}

export function checkPage(url, page) {
  const errors = [];
  if (page.canonical !== url) errors.push("canonical");
  if (/\b(noindex|none)\b/i.test(page.robots)) errors.push("noindex");
  if (!page.title || !page.description) errors.push("metadata");
  if (!page.create) errors.push("no create link");
  return errors;
}

async function read(url) {
  const res = await fetch(url, { redirect: "manual", signal: AbortSignal.timeout(10000),
    headers: { "User-Agent": "ParaZovet-Monitor/1.0" } });
  if (res.status !== 200) throw Error("HTTP " + res.status);
  return { text: await res.text(), robots: res.headers.get("x-robots-tag") ?? "" };
}

export function isPublicUrl(url) {
  return /^https:\/\/parazovet\.ru\/(demo\/[a-z0-9-]+|(articles|tools)(\/[a-z0-9-]+)?)?$/.test(url);
}

async function inspect() {
  registerHooks({ resolve(name, context, next) {
    if (name.startsWith("@/")) return { shortCircuit: true, url: new URL("../src/" + name.slice(2) + ".ts", import.meta.url).href };
    return next(name, context);
  } });
  const { default: sitemap } = await import("../src/app/sitemap.ts");
  const expected = sitemap().map(item => item.url);
  const origin = "https://parazovet.ru/";
  if (!expected.includes(origin) || !expected.every(isPublicUrl))
    throw Error("review public routes");
  const errors = [];
  const browser = await chromium.launch();
  try {
    // Parse the HTTP response off-site, without executing site code or loading assets.
    const page = await browser.newPage();
    await page.route("**/*", route => route.abort());
    const xml = await read(origin + "sitemap.xml");
    const actual = await page.evaluate(raw => {
      const doc = new DOMParser().parseFromString(raw, "application/xml");
      return Array.from(doc.querySelectorAll("urlset > url > loc"), node => node.textContent.trim());
    }, xml.text);
    errors.push(...checkMap(actual, expected));
    const robots = (await read(origin + "robots.txt")).text;
    if (!robots.includes("Sitemap: " + origin + "sitemap.xml") || /^Disallow:\s*\/(?:demo\/?|\*)?\s*$/im.test(robots))
      errors.push("robots.txt");
    const titles = new Set();
    for (const url of expected) {
      try {
        const response = await read(url);
        const info = await page.evaluate(({ text, robots }) => {
          const doc = new DOMParser().parseFromString(text, "text/html");
          return {
            title: doc.title.trim(),
            canonical: doc.querySelector('link[rel="canonical"]')?.getAttribute("href"),
            description: doc.querySelector('meta[name="description"]')?.content.trim(),
            robots: [robots, ...Array.from(doc.querySelectorAll('meta[name="robots"],meta[name="yandex"]'), m => m.content)].join(","),
            create: Array.from(doc.links).some(link => /^\/create(?:\?|$)/.test(link.getAttribute("href"))),
          };
        }, response);
        if (titles.has(info.title)) errors.push(url + " duplicate title");
        titles.add(info.title);
        errors.push(...checkPage(url, info).map(issue => url + " " + issue));
      } catch (error) { errors.push(url + " " + (/^HTTP \d+$/.test(error.message) ? error.message : "unavailable")); }
    }
  } finally { await browser.close(); }
  return { pages: expected.length, errors };
}

if (import.meta.main) {
  const result = { at: new Date().toISOString() };
  try { result.site = await inspect(); } catch { result.site = { errors: ["public check unavailable"] }; }
  if (!process.argv.includes("--public-only")) {
    result.organic = null;
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const data = execFileSync(process.platform === "win32" ? "ssh.exe" : "ssh", ["-o", "BatchMode=yes", "-o", "StrictHostKeyChecking=yes", "-o", "ConnectTimeout=8",
        "-i", join(homedir(), ".ssh", "parazovet_ed25519"), "root@109.248.45.9",
        "docker compose --project-directory /opt/parazovet exec -T web node --disable-warning=ExperimentalWarning scripts/seo-report.mjs"],
        { timeout: 27000, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
        result.organic = JSON.parse(data);
        break;
      } catch (error) {
        if (error.status !== 255 || attempt) break;
        await delay(3000);
      }
    }
    if (!Array.isArray(result.organic)) process.exitCode = 2;
  }
  if (result.site.errors.length) process.exitCode = 1;
  const record = JSON.stringify(result);
  if (process.argv.includes("--record")) {
    appendFileSync(new URL("../seo-watch.log", import.meta.url), record + "\n", { mode: 0o600 });
  }
  console.log(record);
}
