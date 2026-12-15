import { NextResponse } from "next/server";

import { readPublicationState } from "@/features/wedding/server/publication";
import { getCurrentUser, isSiteOwnerOrAdmin } from "@/lib/auth/session";

const headers = { "Cache-Control": "private, no-store" };

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ siteId: string }> },
) {
  try {
    const { siteId } = await params;
    const user = await getCurrentUser();
    if (!user || !(await isSiteOwnerOrAdmin(user, siteId))) {
      return NextResponse.json({ error: "Недостаточно прав." }, { status: 403, headers });
    }

    const state = await readPublicationState(siteId, user);
    if (!state) return NextResponse.json({ error: "Проект не найден." }, { status: 404, headers });
    return NextResponse.json(state, { headers });
  } catch {
    return NextResponse.json({ error: "Не удалось проверить публикацию." }, { status: 500, headers });
  }
}
