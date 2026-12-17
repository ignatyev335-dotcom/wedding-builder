import { getCurrentUser } from "@/lib/auth/session";
import { prisma } from "@/lib/prisma";
import { isStudioStep } from "@/features/studio/visits";

export async function POST(request: Request, { params }: { params: Promise<{ siteId: string }> }) {
  if (request.headers.get("sec-fetch-site") === "cross-site"
    || !request.headers.get("content-type")?.startsWith("application/json")) {
    return new Response(null, { status: 400 });
  }
  const input = await request.json().catch(() => null);
  if (!isStudioStep(input?.step)) return new Response(null, { status: 400 });
  const user = await getCurrentUser();
  if (user?.role !== "USER") return new Response(null, { status: 403 });
  const { siteId } = await params;
  // Check ownership and write in the same statement. Reloads and concurrent tabs
  // cannot move the original timestamp or change the project's autosave version.
  await prisma.$executeRaw`
    INSERT INTO "StudioVisit" ("weddingSiteId", step, "createdAt")
      SELECT id, ${input.step}, CURRENT_TIMESTAMP AT TIME ZONE 'UTC' FROM "WeddingSite" WHERE id = ${siteId} AND "userId" = ${user.id}
    ON CONFLICT ("weddingSiteId", step) DO NOTHING
  `;
  return new Response(null, { status: 204 });
}
