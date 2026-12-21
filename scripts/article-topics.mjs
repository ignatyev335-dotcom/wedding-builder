import { writeFileSync } from "node:fs";
import { articles } from "../src/features/planning/catalog.ts";

const collator = new Intl.Collator("ru");
const groups = Map.groupBy(articles, item => item.topic);
const lines = [
  "# Темы журнала «Пара зовёт»",
  "",
  "Обновление: `node scripts/article-topics.mjs`. Сверяйте и соседние рубрики: похожий вопрос с тем же итогом лучше раскрыть на существующей странице.",
  "",
  `В каталоге: ${articles.length}.`,
];
for (const topic of [...groups.keys()].sort(collator.compare)) {
  const entries = groups.get(topic);
  lines.push("", `## ${topic} (${entries.length})`, "");
  for (const { title, slug, intro } of entries.sort((a, b) => collator.compare(a.title, b.title))) {
    lines.push(`- [${title}](https://parazovet.ru/articles/${slug}). ${intro}`);
  }
}
writeFileSync(new URL("../docs/vowly/article-topics.md", import.meta.url), lines.join("\n") + "\n");
