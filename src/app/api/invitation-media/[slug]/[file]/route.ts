import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { cookies } from "next/headers";
import { hasMedia, mediaName, mediaTypes } from "@/features/wedding/server/media";
import { hasValidWeddingAccess, weddingAccessCookieName } from "@/features/wedding/server/private-access";
import { readPublishedInvitation } from "@/features/wedding/server/publication";
import { getCurrentAdmin } from "@/lib/auth/admin-session";
import { getCurrentUser } from "@/lib/auth/session";
import { prisma } from "@/lib/prisma";

const missing = () => new Response(null, { status: 404, headers: { "Cache-Control": "no-store" } });

export async function GET(request: Request, context: { params: Promise<{ slug: string; file: string }> }) {
  const root = process.env.WEDDING_MEDIA_DIR;
  const { slug, file } = await context.params;
  if (!root || !mediaName.test(file)) return missing();
  const site = await prisma.weddingSite.findUnique({
    where: { slug },
    select: { id: true, userId: true, status: true, pinCode: true, publishedSnapshot: true },
  });
  if (!site) return missing();
  const url = "/api/invitation-media/" + slug + "/" + file;
  const unlocked = !site.pinCode || hasValidWeddingAccess(site.id, site.pinCode,
    (await cookies()).get(weddingAccessCookieName(site.id))?.value);
  const live = unlocked ? await readPublishedInvitation(site) : null;
  if (!live || !hasMedia(live, url)) {
    const user = await getCurrentUser();
    if (user?.id !== site.userId && user?.role !== "ADMIN" && !(await getCurrentAdmin())) return missing();
  }
  const bytes = await readFile(join(root, site.id, file)).catch(() => null);
  if (!bytes) return missing();
  const headers = new Headers({
    "Content-Type": mediaTypes[file.split(".")[1] as keyof typeof mediaTypes],
    "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff",
    "Cross-Origin-Resource-Policy": "same-origin", "Accept-Ranges": "bytes",
  });
  const size = bytes.length;
  const range = /^bytes=(\d*)-(\d*)$/.exec(request.headers.get("range") ?? "");
  let start = 0, end = size - 1;
  if (range) {
    start = range[1] ? Number(range[1]) : Math.max(0, size - Number(range[2]));
    if (range[1] && range[2]) end = Math.min(end, Number(range[2]));
    if (start > end) {
      headers.set("Content-Range", "bytes */" + size);
      return new Response(null, { status: 416, headers });
    }
    headers.set("Content-Range", "bytes " + start + "-" + end + "/" + size);
  }
  headers.set("Content-Length", String(end - start + 1));
  return new Response(bytes.subarray(start, end + 1), { headers, status: range ? 206 : 200 });
}
