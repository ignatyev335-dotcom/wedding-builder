import { createHash } from "node:crypto";
import type { Metadata } from "next";

import type { WeddingBuilderData } from "@/entities/wedding/model";
import { coverSources } from "@/features/constructor/lib/cover-sources";
import { afterWedding, invitationDay } from "@/features/constructor/ui/theme/invitation-time";
import { designPreset, separateCalendar } from "@/invitations/presets";
import { fixedSlug } from "@/invitations/registry";

type Publication = { id: string; slug: string; createdAt: Date; publishedAt: Date | null };
const dateFormat = new Intl.DateTimeFormat("ru-RU", {
  day: "numeric", month: "long", year: "numeric", timeZone: "UTC",
});

function name(value: string) {
  return Array.from(value.slice(0, 120).replace(/[\p{Cc}\p{Cf}]/gu, "").replace(/\s+/g, " ").trim())
    .slice(0, 60).join("");
}

// Never pass a guest, the whole snapshot or even a gallery fallback to the renderer.
export function weddingCard(site: Publication, data: WeddingBuilderData) {
  const composer = data.photoComposer;
  const first = name(data.partnerOneName);
  const second = name(data.partnerTwoName);
  const day = invitationDay(data.weddingDate);
  if (!site.publishedAt || !first || !second || !day ||
      composer?.textMode === "HIDDEN" || composer?.textMode === "CUSTOM") return null;

  const after = data.postWeddingAutoEnabled === true && afterWedding(data.weddingDate);
  const edition = composer?.edition;
  const strip = designPreset(edition).coverLimit > 1;
  const cover = coverSources(data, strip ? "desktop" : "mobile").photo;
  const photo = after ? data.postWeddingHeroImage : cover || (strip ? data.stripPhotos?.[0] : null);
  const crop = after ? undefined : strip ? composer?.stripCrops?.[cover ? 0 : 1]
    : composer?.cropMobile ?? composer?.cropDesktop;
  const showDate = !after && !data.hiddenBlocks?.includes("CALENDAR") &&
    (separateCalendar(data) || composer?.textMode !== "NAMES");
  const card = {
    first, second, after, date: showDate ? dateFormat.format(day).replace(/ г\.$/, "") : "",
    design: fixedSlug(edition) ?? "in-frame",
    monochrome: (edition === "FLASH" || edition === "PARTY" || edition === "OPERA") && !composer?.colorPhotos,
    crop,
  };
  const source = typeof photo === "string" && photo.length <= 4_000_000 ? photo : "";
  // The slug can contain both names. Locate candidates via (status, createdAt),
  // then match the exact publication and visible revision, including the Moscow day switch.
  const hash = createHash("sha256").update(JSON.stringify([site.id, site.slug, site.publishedAt, card]))
    .update(source).digest("base64url");
  return { ...card, source, key: site.createdAt.getTime().toString(36) + "-" + hash + ".jpg" };
}

export type WeddingCard = NonNullable<ReturnType<typeof weddingCard>>;

export function cardMetadata(card: WeddingCard): Metadata {
  const title = card.first + " и " + card.second;
  const caption = card.after ? "Спасибо, что были с нами!" : "Приглашение на свадьбу";
  const description = [caption, card.date].filter(Boolean).join(" · ");
  const images = [{
    url: "https://parazovet.ru/api/wedding-card/" + card.key,
    width: 1200, height: 630, type: "image/jpeg", alt: title + ". " + description,
  }];
  return {
    openGraph: { type: "website", locale: "ru_RU", title, description, images },
    twitter: { card: "summary_large_image", title, description, images },
  };
}
