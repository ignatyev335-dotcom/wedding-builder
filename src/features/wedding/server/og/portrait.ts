import { createHash } from "node:crypto";
import { open, realpath } from "node:fs/promises";
import { join } from "node:path";
import sharp from "sharp";

import { mediaName } from "@/features/wedding/server/media";
import type { WeddingCard } from "@/features/wedding/server/og/card";

type Site = { id: string; slug: string };
const maxBytes = 3_000_000;

async function readPhoto(source: string, site: Site) {
  const inline = /^data:image\/(?:jpe?g|png|webp);base64,/.exec(source);
  if (inline) {
    if (source.length > 4_000_000) return null;
    const raw = source.slice(inline[0].length);
    const bytes = Buffer.from(raw, "base64");
    return bytes.toString("base64") === raw ? bytes : null;
  }

  const root = process.env.WEDDING_MEDIA_DIR;
  const prefix = "/api/invitation-media/" + site.slug + "/";
  if (!root || !source.startsWith(prefix) || !/^[\w-]+$/.test(site.id)) return null;
  const file = source.slice(prefix.length);
  if (!mediaName.test(file) || file.endsWith(".mp3")) return null;
  const path = join(await realpath(root), site.id, file);
  if (await realpath(path) !== path) return null;
  const handle = await open(path, "r");
  try {
    const stat = await handle.stat();
    if (!stat.isFile() || stat.size > maxBytes) return null;
    const bytes = Buffer.alloc(stat.size);
    if ((await handle.read(bytes)).bytesRead !== stat.size) return null;
    // Match storeMedia's site-bound filename even if a file was replaced.
    const hash = createHash("sha256").update(site.id).update(bytes).digest("hex");
    return hash === file.slice(0, 64) ? bytes : null;
  } finally {
    await handle.close();
  }
}

export async function portrait(card: WeddingCard, site: Site, width: number, height: number) {
  if (!card.source) return null;
  try {
    const bytes = await readPhoto(card.source, site);
    // Never hand arbitrary file formats (in particular SVG) to a decoder.
    if (!bytes || bytes.length < 12 || !(
      bytes.readUIntBE(0, 3) === 0xffd8ff ||
      bytes.toString("hex", 0, 8) === "89504e470d0a1a0a" ||
      (bytes.toString("latin1", 0, 4) === "RIFF" && bytes.toString("latin1", 8, 12) === "WEBP")
    )) return null;
    const photo = sharp(bytes, { limitInputPixels: 12_000_000, autoOrient: true }).timeout({ seconds: 2 });
    const { autoOrient: size, pages } = await photo.metadata();
    if ((pages ?? 1) > 1 || Math.max(size.width, size.height) > 8192) return null;
    const { x = .5, y = .5, zoom = 1, fit } = card.crop ?? {};
    if (fit !== "CONTAIN") {
      const scale = Math.max(width / size.width, height / size.height) * zoom;
      const w = Math.max(1, Math.round(width / scale));
      const h = Math.max(1, Math.round(height / scale));
      photo.extract({
        left: Math.round((size.width - w) * x), top: Math.round((size.height - h) * y),
        width: w, height: h,
      });
    }
    if (card.monochrome) photo.grayscale();
    return await photo.resize(width, height, { fit: "inside" }).png().toBuffer({ resolveWithObject: true });
  } catch {
    // Removed or undecodable media uses the same composition as an optional portrait.
    return null;
  }
}
