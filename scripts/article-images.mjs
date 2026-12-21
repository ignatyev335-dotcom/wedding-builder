import { fileURLToPath } from "node:url";
import { mkdir, readdir, stat } from "node:fs/promises";
import sharp from "sharp";

const source = new URL("../src/features/planning/plates/", import.meta.url);
const target = new URL("../public/articles/frames/", import.meta.url);
await mkdir(target, { recursive: true });

for (const name of await readdir(source)) {
  if (!/^\d+\.webp$/.test(name)) continue;
  const sheet = Number.parseInt(name, 10);
  const file = fileURLToPath(new URL(name, source));
  const side = sheet === 0 ? 3 : 4;
  const { width, height } = await sharp(file).metadata();
  const { mtimeMs } = await stat(file);
  for (let tile = 0; tile < side * side; tile++) {
    const output = fileURLToPath(new URL(`${sheet}-${tile}.webp`, target));
    if ((await stat(output).catch(() => null))?.mtimeMs >= mtimeMs) continue;
    const crop = {
      left: Math.round(tile % side * width / side) + 7,
      top: Math.round(Math.floor(tile / side) * height / side) + 7,
      width: Math.floor(width / side) - 14,
      height: Math.floor(height / side) - 14,
    };
    await sharp(file).extract(crop).webp({ quality: 91 }).toFile(output);
  }
}
