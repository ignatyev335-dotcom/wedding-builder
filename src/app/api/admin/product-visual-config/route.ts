import { NextResponse } from "next/server";
import { z } from "zod";

import { writeAdminAuditLog } from "@/features/admin/server/audit-log";
import {
  defaultProductVisualConfig,
  parseProductVisualConfig,
  productVisualSettingKey,
} from "@/features/platform-visual/config";
import { getCurrentAdmin } from "@/lib/auth/admin-session";
import { prisma } from "@/lib/prisma";

const text = (limit: number) => z.string().trim().max(limit);
const edit = z.discriminatedUnion("screen", [
  z.object({ screen: z.literal("landing"), changes: z.strictObject({
    badge: text(120), title: text(180), subtitle: text(500), primaryCta: text(80), secondaryCta: text(80),
  }) }),
  z.object({ screen: z.literal("quiz"), changes: z.strictObject({
    badge: text(120), stepOneTitle: text(160), stepOneDescription: text(500), finalTitle: text(160), finalDescription: text(500),
  }) }),
  z.object({ screen: z.literal("constructor"), changes: z.strictObject({
    previewButtonText: text(80), publishButtonText: text(80),
  }) }),
]);

export async function GET() {
  const admin = await getCurrentAdmin();
  if (!admin || admin.role !== "ADMIN") {
    return NextResponse.json({ error: "Доступ запрещен." }, { status: 403 });
  }

  const setting = await prisma.systemSetting.findUnique({
    where: { key: productVisualSettingKey },
    select: { value: true },
  });

  return NextResponse.json({
    config: parseProductVisualConfig(setting?.value),
  });
}

export async function PATCH(request: Request) {
  const admin = await getCurrentAdmin();
  if (!admin || admin.role !== "ADMIN") {
    return NextResponse.json({ error: "Доступ запрещен." }, { status: 403 });
  }

  if (request.headers.get("sec-fetch-site") === "cross-site" || !request.headers.get("content-type")?.startsWith("application/json")) {
    return NextResponse.json({ error: "Неверный формат." }, { status: 400 });
  }
  const parsed = edit.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Проверьте длину полей." },
      { status: 400 },
    );
  }

  const { screen, changes } = parsed.data;
  const stored = await prisma.systemSetting.findUnique({ where: { key: productVisualSettingKey }, select: { value: true } });
  const current = parseProductVisualConfig(stored?.value);
  const defaults = defaultProductVisualConfig[screen] as Record<string, unknown>;
  const fields = Object.fromEntries(Object.entries(changes).map(([key, value]) => [key, value || defaults[key]]));
  const normalized = { ...current, [screen]: { ...current[screen], ...fields } };

  const setting = await prisma.systemSetting.upsert({
    where: { key: productVisualSettingKey },
    update: {
      label: "Визуальные настройки продукта",
      category: "PRODUCT",
      value: JSON.stringify(normalized),
      isSecret: false,
      updatedById: admin.id,
    },
    create: {
      key: productVisualSettingKey,
      label: "Визуальные настройки продукта",
      category: "PRODUCT",
      value: JSON.stringify(normalized),
      isSecret: false,
      updatedById: admin.id,
    },
    select: { id: true },
  });

  await writeAdminAuditLog({
    actor: admin,
    action: "product_visual.update",
    targetType: "SystemSetting",
    targetId: setting.id,
    description: `Обновлены тексты: ${{landing:"главная",quiz:"создание приглашения",constructor:"конструктор"}[screen]}`,
    metadata: { key: productVisualSettingKey },
  });

  return NextResponse.json({
    ok: true,
    config: normalized,
    fallback: defaultProductVisualConfig,
  });
}
