export const variants = ["phone0","phone1","phone2","phone3","desktop0","desktop1","desktop2","desktop3"] as const;
export type Variant = typeof variants[number];
export const layers = ["names","date","underline","arrow","strip","tape","label","clip"] as const;
export type Layer = typeof layers[number];
export const fonts = {
  Kadr: "Kadr, Impact, sans-serif",
  Pen: "Pen, cursive",
  Georgia: "Georgia, serif",
  Arial: "Arial, sans-serif",
};
export const limits = { x: [-65,65], y: [-85,85], size: [40,180], angle: [-90,90], opacity: [0,100] } as const;
export type Property = keyof typeof limits;
export type Tuning = Partial<Record<Property, number>> & { font?: keyof typeof fonts; color?: string };
export type Layout = Partial<Record<Variant, Partial<Record<Layer, Tuning>>>>;
export type Revision = { number: number; at: string; layout: Layout };
export type Workshop = { revision: number; draft: Layout; releases: Revision[] };

export function variant(desktop: boolean, count: number): Variant {
  return variants[(desktop ? 4 : 0) + count];
}

// Only emit style values from the supported vocabulary. Distances follow the cover, not the browser.
export function layerProps(layout: Layout | undefined, count: number, layer: Layer) {
  const values: Record<string,string> = {};
  const data = { "data-layer": layer, "data-phone": false, "data-desktop": false, "data-phone-font": false, "data-desktop-font": false };
  for (const device of ["phone","desktop"] as const) {
    const tuning = layout?.[variant(device === "desktop", count)]?.[layer];
    if (!tuning) continue;
    data[device === "phone" ? "data-phone" : "data-desktop"] = true;
    data[device === "phone" ? "data-phone-font" : "data-desktop-font"] = !!tuning.font;
    const prefix = "--" + device + "-";
    values[prefix+"move"] = (tuning.x ?? 0)+"cqw "+(tuning.y ?? 0)+"cqw";
    values[prefix+"scale"] = String((tuning.size ?? 100)/100);
    values[prefix+"angle"] = (tuning.angle ?? 0)+"deg";
    values[prefix+"opacity"] = String((tuning.opacity ?? 100)/100);
    values[prefix+"color"] = tuning.color ?? "inherit";
    values[prefix+"font"] = tuning.font ? fonts[tuning.font] : "inherit";
  }
  return { ...data, style: values as import("react").CSSProperties };
}
