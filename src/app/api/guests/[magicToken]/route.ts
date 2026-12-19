import {
  guestAnswers, notifyHost, parseRequest, privateJson, readGuestAccess, replyFailure,
} from "@/app/api/guests/_lib/access";
import {
  isSameAnswer, normaliseReply, personalReceipt, replySchema, rsvpEnabled,
} from "@/app/api/guests/_lib/reply";
import { prisma } from "@/lib/prisma";

type Context = { params: Promise<{ magicToken: string }> };

export async function GET(_request: Request, { params }: Context) {
  try {
    const access = await readGuestAccess((await params).magicToken);
    if (!access) return privateJson({ error: "Ссылка гостя недоступна." }, 404);
    if (!rsvpEnabled(access.invitation)) return privateJson({ error: "Приём ответов закрыт." }, 403);
    return privateJson({
      guest: personalReceipt(access.guest),
      answers: guestAnswers(access.guest, access.invitation.customQuestions),
    });
  } catch (error) {
    return replyFailure(error);
  }
}

export async function PATCH(request: Request, { params }: Context) {
  try {
    const parsed = replySchema.safeParse(await parseRequest(request));
    if (!parsed.success) return privateJson({ error: "Проверьте ответы в анкете." }, 400);
    const { magicToken } = await params;
    const access = await readGuestAccess(magicToken);
    if (!access) return privateJson({ error: "Ссылка гостя недоступна." }, 404);
    const { site, guest, invitation } = access;
    if (!rsvpEnabled(invitation)) return privateJson({ error: "Приём ответов закрыт." }, 403);
    const input = parsed.data;
    const stale = () => privateJson({ error: "Ответ изменён в другом окне. Обновите страницу и проверьте анкету." }, 409);
    const outdated = input.revision && guest.updatedAt.toISOString() !== input.revision;
    // A companion removed in another tab cannot supply the omitted name.
    if (outdated && input.hasPlusOne && !guest.hasPlusOne) return stale();
    const data = normaliseReply({
      ...input,
      plusOneName: input.hasPlusOne && guest.hasPlusOne && input.plusOneName === undefined
        ? guest.plusOneName : input.plusOneName,
    }, guest.isCouple, invitation, guest.customAnswers);
    if (isSameAnswer(guest, data)) return privateJson({ guest: personalReceipt(guest) });

    if (outdated) return stale();
    const saved = await prisma.guest.updateMany({
      where: { id: guest.id, siteId: site.id, magicToken, updatedAt: guest.updatedAt },
      data: { ...data, respondedAt: new Date() },
    });
    if (!saved.count) {
      // A concurrent identical retry may have won the race; never notify twice.
      const current = await readGuestAccess(magicToken);
      if (!current || !isSameAnswer(current.guest, data)) return stale();
      return privateJson({ guest: personalReceipt(current.guest) });
    }
    const updated = { ...guest, ...data };
    await notifyHost(site, updated);
    return privateJson({ guest: personalReceipt(updated) });
  } catch (error) {
    return replyFailure(error);
  }
}
