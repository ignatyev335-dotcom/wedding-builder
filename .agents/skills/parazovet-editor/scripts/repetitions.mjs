import { articles } from "../../../../src/features/planning/catalog.ts";

const seen = new Map();
const openings = new Map();
const repeats = [];
const markers = ["допустим", "попросите", "представьте", "попробуйте"];
const counts = Object.fromEntries(markers.map(key => [key, 0]));
const runs = new Map();
for (const [i, story] of articles.entries()) {
  const blocks = [story.lead, ...story.sections.flatMap(section => section.paragraphs)];
  const words = new Set(blocks.join(" ").toLowerCase().match(/[а-яё]+/gu));
  for (const key of markers) {
    if (!words.has(key)) {
      runs.delete(key);
      continue;
    }
    counts[key]++;
    const run = runs.get(key) ?? [];
    run.push(story.slug);
    runs.set(key, run);
    if (run.length === 3) repeats.push({ key, run });
  }
  for (const block of blocks) {
    const normalized = block.toLowerCase().replace(/ё/g, "е").match(/[а-я0-9]+/gu) ?? [];
    const key = normalized.join(" ");
    if (normalized.length >= 9 && seen.has(key)) {
      repeats.push({ paragraph: [seen.get(key), story.slug] });
    }
    seen.set(key, story.slug);
    if (normalized.length < 3) continue;
    const start = normalized.slice(0, 3).join(" ");
    const previous = openings.get(start);
    if (previous && i - previous.index < 10) {
      repeats.push({ start, pair: [previous.slug, story.slug] });
    }
    openings.set(start, { index: i, slug: story.slug });
  }
}
console.log(JSON.stringify({ articles: articles.length, counts, repeats }, null, 2));
