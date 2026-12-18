import { PrismaClient } from "@prisma/client";
import { readdir, stat, writeFile, unlink, rmdir } from "node:fs/promises";
import { join } from "node:path";

export async function prune(root, exists, now = Date.now()) {
  if (!root) return 0;
  let removed = 0;
  for (const entry of await readdir(root, { withFileTypes: true })) {
    if (!entry.isDirectory() || !/^c[a-z0-9]{24}$/.test(entry.name)) continue;
    const directory = join(root, entry.name);
    const marker = join(directory, ".absent");
    const files = await readdir(directory);
    if (await exists(entry.name)) {
      if (files.includes(".absent")) await unlink(marker);
      continue;
    }
    if (!files.includes(".absent")) {
      await writeFile(marker, "", { flag: "wx" });
      continue;
    }
    if (now - (await stat(marker)).mtimeMs < 7 * 86400000) continue;
    const media = files.filter(name => name !== ".absent");
    if (media.some(name => !/^(?:[a-f0-9]{64}\.(?:png|webp|jpg|mp3)|[a-f0-9-]{36}\.tmp)$/.test(name))) continue;
    if (await exists(entry.name)) continue;
    for (const name of media) await unlink(join(directory, name));
    await unlink(marker);
    await rmdir(directory);
    removed += media.length;
  }
  return removed;
}

if (process.argv[1] === "-") {
  const db = new PrismaClient();
  prune(process.env.WEDDING_MEDIA_DIR, id => db.weddingSite.findUnique({ where: { id }, select: { id: true } }))
    .then(count => console.log("Expired files removed:", count))
    .finally(() => db.$disconnect());
}
