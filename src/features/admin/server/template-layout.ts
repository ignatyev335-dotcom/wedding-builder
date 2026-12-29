import { z } from "zod";
import { sweetLayout } from "@/invitations/sweet/pack";
import { prisma } from "@/lib/prisma";
import { canPin, points, targets, type Point } from "@/invitations/kadr/anchors";
import { galleryStyles, isTimelineRow, spacingRange, stickerSlots, alignments, isUpload, artKeys, type Upload, fonts, layers, limits, variants, isTextSlot, templateText, type Block, type Layer, type Workshop } from "@/invitations/kadr/layout";

import { canvasTheme, cleanSeedDate, selectableEditorialThemes } from "@/features/onboarding/lib/editorial-themes";
import { isCanvas, editionForSlug, type CanvasSlug } from "@/invitations/registry";
import { vowLineLimit } from "@/features/constructor/lib/photo-composer";
import { coverPhotoCounts, designPreset } from "@/invitations/presets";
import type { Catalogue } from "@/features/onboarding/lib/demo-content";

const keyFor = (slug:string) => "TEMPLATE_LAYOUT_" + editionForSlug(slug) + "_V1";
const photo = z.string().max(180).regex(/^\/(?:uploads\/admin\/image-\d{13}-[a-f0-9-]{36}\.jpg|(?:invitations|vowly)\/[a-z\d_/-]+\.(?:webp|jpg|png))$/i);
const title = z.string().trim().min(1).max(120);
const message = z.string().max(1600);
const time = z.string().regex(/^(?:[01]\d|2[0-3]):[0-5]\d$/);
const demo = z.strictObject({
  first:title.max(32), second:title.max(32), date:z.string().refine(v=>!!cleanSeedDate(v)), time,
  brideLine:z.string().max(vowLineLimit), groomLine:z.string().max(vowLineLimit),
  message, greeting:title, photo, desktop:photo, frames:z.array(photo).length(2), count:z.number().int().min(0).max(3),
  gallery:z.array(photo).min(1).max(20), story:message, venue:photo, name:title, address:title.max(260), from:title.max(260),
  transfer:time, details:message, looks:z.array(photo).min(1).max(8), wishes:message, coordinator:title, portrait:photo,
  wedding:photo, thanks:message, events:z.array(z.strictObject({time,title})).min(1).max(25),
  faq:z.array(z.strictObject({question:title,answer:message})).min(1).max(15),
}).partial();
const bound = ([min,max]: readonly [number,number]) => z.number().min(min).max(max).optional();
const adjustment = z.strictObject({
  x: bound(limits.x), y: bound(limits.y), size: bound(limits.size), angle: bound(limits.angle),
  stretchX: bound(limits.stretchX), stretchY: bound(limits.stretchY), leading: bound(limits.leading),
  anchor: z.strictObject({target:z.enum(targets),point:z.enum(Object.keys(points) as Point[])}).optional(),
  text: z.string().max(400).optional(), align: z.enum(alignments).optional(),
  opacity: bound(limits.opacity), color: z.string().regex(/^#[0-9a-f]{6}$/i).optional(),
  font: z.enum(fontsAsKeys()).optional(), art: z.union([z.enum(artKeys),z.string().refine(isUpload).transform(value=>value as Upload)]).optional(),
  depth:z.number().int().min(0).max(100).optional(), group:z.number().int().min(1).max(16).optional(),
  locked:z.boolean().optional(), flipX:z.boolean().optional(), flipY:z.boolean().optional(), shadow:bound([0,40]),
});
const tuning = adjustment.extend({
  rows: z.record(z.string().regex(/^(?:[0-9]|[1-4][0-9])$/),
    adjustment.omit({art:true, anchor:true, text:true})).optional(),
  spacing: bound(spacingRange),
  gallery: z.enum(Object.keys(galleryStyles) as (keyof typeof galleryStyles)[]).optional(),
});
function fontsAsKeys() {
  return Object.keys(fonts) as (keyof typeof fonts)[];
}
const layout = z.partialRecord(z.enum(variants), z.partialRecord(z.enum(layers), tuning)).refine(layout =>
  layout["phone-GALLERY"]?.background?.gallery===layout["desktop-GALLERY"]?.background?.gallery &&
  Object.entries(layout).every(([key, group]) => {
    if (!group) return false;
    const block = (key.split("-")[1] ?? "HERO") as Block;
    const count = Number(key.slice(-1));
    return Object.entries(group).every(([id,entry]) => {
      if (!entry) return false;
      if (entry.rows && !isTimelineRow(block,id as Layer)) return false;
      if (entry.spacing!==undefined && id!=="background") return false;
      if (entry.gallery && (block!=="GALLERY" || id!=="background")) return false;
      if (entry.anchor && (!entry.art || !stickerSlots.some(slot=>slot===id)
        || !canPin(block,count,entry.anchor.target))) return false;
      return entry.text===undefined || isTextSlot(id as Layer)
        || (templateText(block,id as Layer)!==undefined && entry.text.length <= 120);
    });
  }));
const revision = z.number().int().nonnegative();
export const command = z.union([
  z.strictObject({ action: z.enum(["save","publish"]), revision, layout }),
  z.strictObject({ action: z.enum(["saveDemo","publishDemo"]), revision, demo }),
]);

export function validVariant(slug:string, input:z.infer<typeof command>) {
  const edition=editionForSlug(slug);
  const counts=coverPhotoCounts(edition);
  const multi=designPreset(edition).coverLimit>1;
  if ("demo" in input) return (input.demo.count===undefined || counts.includes(input.demo.count)) &&
    (!input.demo.frames || multi) && (!input.demo.desktop || !multi) &&
    (edition==="VOW" || input.demo.brideLine===undefined && input.demo.groomLine===undefined);
  return Object.keys(input.layout).every(key=>key.includes("-") || counts.includes(Number(key.slice(-1))));
}
const documentSchema = z.strictObject({
  name:title.max(48).optional(), revision, draft: layout, demo:demo.optional(),demoDraft:demo.optional(),
  releases: z.array(z.strictObject({ number: revision, at: z.string().max(40), layout })).max(8),
});

export async function readWorkshop(slug="eshche-kadr"): Promise<{ state: Workshop; value: string | null }> {
  const key=keyFor(slug);
  const setting = await prisma.systemSetting.findUnique({ where: { key }, select: { value: true } });
  if (!setting) return { state: { revision: 0, draft: slug==="sladko" ? sweetLayout : {}, releases: [] }, value: null };
  return { state: documentSchema.parse(JSON.parse(setting.value)), value: setting.value };
}

// Keep the draft and revision history on the server. An empty first release restores the original art.
export async function publishedLayout() {
  return (await readWorkshop()).state.releases[0]?.layout;
}

const canvasPrefix="TEMPLATE_LAYOUT_canvas-";
const slugFromKey=(key:string)=>key.slice("TEMPLATE_LAYOUT_".length,-3);

export async function newCanvas(name:string,actor:string) {
  const slug="canvas-"+crypto.randomUUID().replaceAll("-","").slice(0,12);
  await prisma.systemSetting.create({data:{
    key:keyFor(slug), label:name, category:"TEMPLATES", isSecret:false, updatedById:actor,
    value:JSON.stringify({name,revision:0,draft:{},releases:[]}),
  }});
  return slug;
}

export async function listCanvases() {
  const rows=await prisma.systemSetting.findMany({
    where:{key:{startsWith:canvasPrefix}},select:{key:true,label:true},orderBy:{key:"asc"},
  });
  return Object.fromEntries(rows.map(row=>[slugFromKey(row.key),{name:row.label}])) as Record<CanvasSlug,{name:string}>;
}

export async function visibleTheme(slug:string) {
  if(!isCanvas(slug)) return selectableEditorialThemes.find(t=>t.slug===slug);
  const {state}=await readWorkshop(slug);
  return state.name && state.releases.length ? canvasTheme(slug,state.name) : undefined;
}

export async function publishedCatalogue():Promise<Catalogue> {
  const entries = selectableEditorialThemes.map(theme=>[keyFor(theme.slug),theme.slug] as const);
  const keys = new Map<string,string>(entries);
  const rows = await prisma.systemSetting.findMany({where:{OR:[{key:{in:[...keys.keys()]}},{key:{startsWith:canvasPrefix}}]},select:{key:true,value:true}});
  const result:Catalogue={};
  for (const row of rows) {
    const slug = keys.get(row.key) ?? slugFromKey(row.key);
    if (!keys.has(row.key) && !isCanvas(slug)) continue;
    const state = documentSchema.parse(JSON.parse(row.value));
    if (isCanvas(slug) && (!state.releases.length || !state.name)) continue;
    result[slug] = {layout:state.releases[0]?.layout,demo:state.demo,...(state.name && {name:state.name})};
  }
  return result;
}

export async function saveWorkshop(input: z.infer<typeof command>, updatedById?: string | null, slug="eshche-kadr") {
  const key=keyFor(slug);
  const { state, value } = await readWorkshop(slug);
  if (state.revision !== input.revision) return null;
  const releases = state.releases.slice();
  if (input.action === "publish") {
    releases.unshift({ number: (releases[0]?.number ?? 0) + 1, at: new Date().toISOString(), layout: input.layout });
  }
  const next: Workshop = { ...state, revision: state.revision + 1, releases: releases.slice(0,8) };
  if ("layout" in input) next.draft = input.layout;
  else {
    next.demoDraft = input.demo;
    if (input.action==="publishDemo") next.demo = input.demo;
  }
  const data = { updatedById, value: JSON.stringify(next) };
  if (value === null) {
    try {
      await prisma.systemSetting.create({ data: { key, label: slug+" · вёрстка", category: "TEMPLATES", isSecret: false, ...data } });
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
