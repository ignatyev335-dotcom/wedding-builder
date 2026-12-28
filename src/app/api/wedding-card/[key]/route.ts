import { weddingCard } from "@/features/wedding/server/og/card";
import { renderCard } from "@/features/wedding/server/og/render";
import { publishedView } from "@/features/wedding/server/publication-policy";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const headers = {
  "Cache-Control": "private, no-store",
  "X-Robots-Tag": "noindex, nofollow, noarchive, noimageindex",
  "X-Content-Type-Options": "nosniff",
};
const missing = () => new Response(null, { status: 404, headers });
let active = 0;

export async function GET(request: Request, context: { params: Promise<{ key: string }> }) {
  const { key } = await context.params;
  const match = /^([0-9a-z]{8,9})-[\w-]{43}\.jpg$/.exec(key);
  if (!match || new URL(request.url).search) return missing();
  const createdAt = new Date(parseInt(match[1], 36));
  if (active >= 2) {
    return new Response(null, { status: 503, headers: { ...headers, "Retry-After": "2" } });
  }
  active++;
  try {
    // No owner/guest cookies or preview exceptions. The indexed timestamp isn't
    // unique; only an exact match to a live, PIN-free snapshot can produce bytes.
    const sites = await prisma.weddingSite.findMany({
      where: { createdAt, status: "PUBLISHED", pinCode: null },
      select: { id: true, slug: true, createdAt: true, updatedAt: true, publishedAt: true, publishedSnapshot: true },
      take: 4,
    });
    for (const site of sites) {
      const invitation = publishedView(site.publishedSnapshot);
      const card = invitation && weddingCard(site, invitation);
      if (!card || card.key !== key) continue;
      const { id, slug, updatedAt } = site;
      const bytes = await renderCard(card, { id, slug });
      // Recheck after decoding: a revocation or replacement may have raced the render.
      const current = await prisma.weddingSite.findUnique({
        where: { id, updatedAt, status: "PUBLISHED", pinCode: null },
        select: { id: true },
      });
      if (!current) return missing();
      return new Response(bytes, { headers: { ...headers, "Content-Type": "image/jpeg" } });
    }
    return missing();
  } catch {
    return missing();
  } finally {
    active--;
  }
}
