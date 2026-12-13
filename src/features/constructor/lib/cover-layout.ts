import type { CoverFocus, CoverLayoutCode } from "@/entities/wedding/model";

type Size = { width: number; height: number };
type Direction = Exclude<CoverLayoutCode, "AUTO" | "BELOW">;
type Placement =
  | { placement: "BELOW" }
  | { placement: "BESIDE"; column: number }
  | { placement: Direction; cropX: number; cropY: number };
type Options = {
  frame: Size;
  image: Size;
  caption: Size;
  layout: CoverLayoutCode;
  focus?: CoverFocus | null;
  compact?: boolean;
};

export const coverTopInset = 54; // Room for the music and language controls.
const directions: Direction[] = ["BOTTOM", "TOP", "LEFT", "RIGHT"];

// CSS object-position is a fraction of the *overflow*, not of the source.
// Solve the interval of offsets which keeps both edges of the marked area
// visible inside the available space. Prefer its centre; never force a crop.
function position(size: number, viewport: number, start: number, extent: number, from: number, to: number) {
  const overflow = Math.max(0, size - viewport);
  const a = size * start;
  const b = size * (start + extent);
  const min = Math.max(0, b - to);
  const max = Math.min(overflow, a - from);
  if (min > max + .0001) return null;
  if (overflow < .0001) return .5;
  return Math.min(1, Math.max(min, Math.min(max, (a + b - from - to) / 2)) / overflow);
}

/** All sizes are measured CSS pixels, except focus, a rectangle in source fractions. */
export function placeCover({ frame, image, caption, layout, focus, compact }: Options): Placement {
  const { width, height } = frame;
  if (![width, height, image.width, image.height].every(n => Number.isFinite(n) && n > 0)) {
    return { placement: "BELOW" };
  }
  // A portrait takes advantage of a wide screen beside the lettering; a phone
  // or a wide photo gets the full width with a separate caption underneath.
  const fraction = (image.width / image.height) / (width / height);
  const clear: Placement = width >= 760 && width > height && fraction < .8
    ? { placement: "BESIDE", column: Math.min(.60, Math.max(.4, fraction)) }
    : { placement: "BELOW" };
  if (layout === "BELOW" || (!focus && layout === "AUTO")) return clear;
  const inset = compact ? 0 : coverTopInset;
  if (caption.height + inset > height || caption.width > width) return clear;
  // Manual overlays are opt-in. Once a zone is marked it wins over placement.
  if (!focus) return layout === "AUTO" ? clear : { placement: layout, cropX: .5, cropY: .25 };
  const scale = Math.max(width / image.width, height / image.height);
  const gap = compact ? 4 : Math.max(18, Math.min(width, height) * .04);
  const order = layout === "AUTO" ? directions : [layout, ...directions.filter(d => d !== layout)];
  for (const placement of order) {
    const x = position(image.width * scale, width, focus.x, focus.width,
      placement === "LEFT" ? caption.width + gap : 0,
      placement === "RIGHT" ? width - caption.width - gap : width);
    const y = position(image.height * scale, height, focus.y, focus.height,
      placement === "TOP" ? caption.height + inset + gap : 0,
      placement === "BOTTOM" ? height - caption.height - gap : height);
    if (x != null && y != null) return { placement, cropX: x, cropY: y };
  }
  return clear;
}
