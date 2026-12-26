import { createHash, randomUUID } from "node:crypto";
import { mkdir, rename, rm, stat, writeFile } from "node:fs/promises";
import { join } from "node:path";

export const mediaTypes = { jpg: "image/jpeg", png: "image/png", webp: "image/webp", mp3: "audio/mpeg" };
export const mediaName = /^[a-f0-9]{64}\.(?:jpg|png|webp|mp3)$/;
export const musicPath = /^\/api\/invitation-media\/[\w-]+\/[a-f0-9]{64}\.mp3$/;
const fields = [
  "heroImageDesktop", "heroImageMobile", "coverPhoto", "stripPhotos", "galleryPhotos", "venuePhoto", "footerPhoto",
  "dressMoodboard", "postWeddingHeroImage", "coordinatorPhoto", "giftQrCode", "customMusicDataUrl",
] as const;
type Media = Partial<Record<typeof fields[number], string | string[] | null>>;
export class InvalidMedia extends Error {}

export function hasMedia(data: Media, url: string) {
  return fields.some(key => {
    const value = data[key];
    return Array.isArray(value) ? value.includes(url) : value === url;
  });
}

function extension(bytes: Buffer, type: string) {
  if (bytes.length >= 12) {
    if (/^image\/jpe?g$/.test(type) && bytes.readUIntBE(0, 3) === 0xffd8ff) return "jpg";
    if (type === "image/png" && bytes.subarray(0, 8).toString("hex") === "89504e470d0a1a0a") return "png";
    if (type === "image/webp" && bytes.toString("latin1", 0, 4) === "RIFF" &&
        bytes.toString("latin1", 8, 12) === "WEBP") return "webp";
    if (type === "audio/mpeg" && (bytes.toString("latin1", 0, 3) === "ID3" ||
        (bytes.readUInt16BE() & 0xffe0) === 0xffe0)) return "mp3";
  }
  throw new InvalidMedia();
}

export async function storeMedia(data: Media, site: { id: string; slug: string }) {
  const root = process.env.WEDDING_MEDIA_DIR;
  if (!root) return; // Local environments without a persistent volume.
  const dir = join(root, site.id);
  const prefix = "/api/invitation-media/" + site.slug + "/";
  const seen = new Map<string, string>();
  async function save(value: string, audio: boolean) {
    if (value.startsWith("/api/invitation-media/")) {
      const file = value.slice(prefix.length);
      if (!value.startsWith(prefix) || !mediaName.test(file) || audio !== file.endsWith(".mp3") ||
          !(await stat(join(dir, file)).catch(() => null))?.isFile()) throw new InvalidMedia();
      return value;
    }
    if (!value.startsWith("data:")) return value;
    const match = /^data:(image\/(?:jpe?g|png|webp)|audio\/mpeg);base64,/.exec(value);
    if (!match || audio !== (match[1] === "audio/mpeg")) throw new InvalidMedia();
    const previous = seen.get(value);
    if (previous) return previous;
    const encoded = value.slice(match[0].length);
    const bytes = Buffer.from(encoded, "base64");
    if (bytes.toString("base64") !== encoded) throw new InvalidMedia();
    const file = createHash("sha256").update(site.id).update(bytes).digest("hex") + "." + extension(bytes, match[1]);
    const path = join(dir, file);
    if (!(await stat(path).catch(() => null))?.isFile()) {
      await mkdir(dir, { recursive: true, mode: 0o700 });
      const tmp = join(dir, randomUUID() + ".tmp");
      try {
        await writeFile(tmp, bytes, { flag: "wx", mode: 0o600, flush: true });
        await rename(tmp, path);
      } finally {
        await rm(tmp, { force: true });
      }
    }
    seen.set(value, prefix + file);
    return prefix + file;
  }
  // Serialize writes to bound decoded memory even for a full gallery.
  for (const key of fields) {
    const value = data[key];
    if (typeof value === "string") data[key] = await save(value, key === "customMusicDataUrl");
    if (Array.isArray(value)) {
      for (const [i, item] of value.entries()) value[i] = await save(item, false);
    }
  }
}
