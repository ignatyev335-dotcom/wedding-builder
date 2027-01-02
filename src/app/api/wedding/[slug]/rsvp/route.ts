import { randomBytes } from "node:crypto";

import {
  notifyHost, parseRequest, privateJson, readPublicAccess, replyFailure, responseFields,
} from "@/app/api/guests/_lib/access";
import {
  isSameAnswer, newReplySchema, normaliseReply, personalReceipt, responseKey, rsvpEnabled,
} from "@/app/api/guests/_lib/reply";
import { prisma } from "@/lib/prisma";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ slug: string }> },
) {
  try {
    const body = await parseRequest(request);
    // An older writer must reject the entire lookup envelope, not insert its contents.
    const lookup = body !== null && typeof body === "object" && "lookup" in body;
    const parsed = newReplySchema.safeParse(lookup ? body.lookup : body);
    if (!parsed.success) return privateJson({ error: "Проверьте имя и ответы в анкете." }, 400);
    const { slug } = await params;
    const access = await readPublicAccess(slug);
    if (!access) return privateJson({ error: "Приглашение недоступно. Откройте ссылку заново." }, 404);
    const { site, invitation } = access;
    if (!rsvpEnabled(invitation)) return privateJson({ error: "Приём ответов закрыт." }, 403);

    const data = normaliseReply(parsed.data, false, invitation);
    const id = responseKey(site.id, parsed.data.requestId);
    // PostgreSQL guarantees only one insert, even if a network retry reaches another worker.
    // The edit credential is independent of the client-generated idempotency key.
    const { count } = lookup ? { count: 0 } : await prisma.guest.createMany({
      data: [{
        ...data,
        id, siteId: site.id, name: parsed.data.name, phone: "",
        inviteLanguage: parsed.data.language ?? invitation.language,
        magicToken: randomBytes(24).toString("base64url"), respondedAt: new Date(),
      }],
      skipDuplicates: true,
    });
    const guest = await prisma.guest.findFirst({ where: { id, siteId: site.id }, select: responseFields });
    if (!guest || guest.name !== parsed.data.name || !isSameAnswer(guest, data)) {
      return privateJson({ error: "Не удалось подтвердить первоначальный ответ. Уточните у пары, какой ответ сохранился." }, 409);
    }
    if (count) await notifyHost(site, guest);
    return privateJson({ guest: personalReceipt(guest) }, count ? 201 : 200);
  } catch (error) {
    return replyFailure(error);
  }
}
