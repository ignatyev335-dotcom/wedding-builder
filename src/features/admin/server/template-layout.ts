import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { alignments, artKeys, fonts, layers, limits, variants, isTextSlot, templateText, type Block, type Layer, type Workshop } from "@/invitations/kadr/layout";

const key = "TEMPLATE_LAYOUT_KADR_V1";
const bound = ([min,max]: readonly [number,number]) => z.number().min(min).max(max).optional();
const tuning = z.strictObject({
  x: bound(limits.x), y: bound(limits.y), size: bound(limits.size), angle: bound(limits.angle),
  stretchX: bound(limits.stretchX), stretchY: bound(limits.stretchY), leading: bound(limits.leading),
  text: z.string().max(400).optional(), align: z.enum(alignments).optional(),
  opacity: bound(limits.opacity), color: z.string().regex(/^#[0-9a-f]{6}$/i).optional(),
  font: z.enum(fontsAsKeys()).optional(), art: z.enum(artKeys).optional(),
});
function fontsAsKeys() {
  return Object.keys(fonts) as (keyof typeof fonts)[];
}
const layout = z.partialRecord(z.enum(variants), z.partialRecord(z.enum(layers), tuning)).refine(layout =>
  Object.entries(layout).every(([key, group]) => {
    if (!group) return false;
    const block = (key.split("-")[1] ?? "HERO") as Block;
    return Object.entries(group).every(([key,entry]) => entry.text===undefined || isTextSlot(key as Layer)
      || (templateText(block,key as Layer)!==undefined && entry.text.length <= 120));
  }));
const revision = z.number().int().nonnegative();
export const command = z.strictObject({ action: z.enum(["save","publish"]), revision, layout });
const documentSchema = z.strictObject({
  revision, draft: layout,
  releases: z.array(z.strictObject({ number: revision, at: z.string().max(40), layout })).max(8),
});

export async function readWorkshop(): Promise<{ state: Workshop; value: string | null }> {
  const setting = await prisma.systemSetting.findUnique({ where: { key }, select: { value: true } });
  if (!setting) return { state: { revision: 0, draft: {}, releases: [] }, value: null };
  return { state: documentSchema.parse(JSON.parse(setting.value)), value: setting.value };
}

// Keep the draft and revision history on the server. An empty first release restores the original art.
export async function publishedLayout() {
  return (await readWorkshop()).state.releases[0]?.layout;
}

export async function saveWorkshop(input: z.infer<typeof command>, updatedById?: string | null) {
  const { state, value } = await readWorkshop();
  if (state.revision !== input.revision) return null;
  const releases = state.releases.slice();
  if (input.action === "publish") {
    releases.unshift({ number: (releases[0]?.number ?? 0) + 1, at: new Date().toISOString(), layout: input.layout });
  }
  const next: Workshop = { revision: state.revision + 1, draft: input.layout, releases: releases.slice(0,8) };
  const data = { updatedById, value: JSON.stringify(next) };
  if (value === null) {
    try {
      await prisma.systemSetting.create({ data: { key, label: "Ещё кадр · вёрстка", category: "TEMPLATES", isSecret: false, ...data } });
    } catch (error) {
      if (error && typeof error === "object" && "code" in error && error.code === "P2002") return null;
      throw error;
    }
  } else {
    const result = await prisma.systemSetting.updateMany({ where: { key, value }, data });
    if (!result.count) return null;
  }
  return next;
}
