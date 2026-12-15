import { useId, type CSSProperties } from "react";

import type { CountdownStyleCode, LanguageCode } from "@/entities/wedding/model";
import { weddingCopy } from "@/features/wedding/lib/wedding-copy";
import { Sculpture, type SculptureStyle } from "./countdown-sculpture";
import s from "./countdown-atelier.module.css";

type Style = Exclude<CountdownStyleCode, "AUTO">;

const compositions = {
  MINIMAL: [136, "row"], ARCH: [238, "crown"], BOTANICAL: [182, "spread"],
  LETTER: [216, "letter"], RIBBON: [138, "row"], SEAL: [246, "crown"],
  PETALS: [202, "spread"], VOWS: [195, "bands"], PEARL: [158, "row"],
  TILES: [151, "row"], CRYSTAL: [164, "row"], DIAL: [231, "face"],
} as const satisfies Record<SculptureStyle, readonly [number, string]>;

type AtelierStyle = keyof typeof compositions;
export function isAtelierStyle(style: Style): style is AtelierStyle {
  return Object.hasOwn(compositions, style);
}

const units = ["days", "hours", "minutes", "seconds"] as const;

/** The sculpture is decorative; the guest reads and copies real text. */
export function AtelierCountdown({ style, values, language, compact }: {
  style: AtelierStyle;
  values: readonly [number, number, number, number];
  language: LanguageCode;
  compact: boolean;
}) {
  const proof = "atelier-" + useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const Container = compact ? "span" : "div";
  const [height, layout] = compositions[style];
  return (
    <Container className={s.atelier} style={{ "--plate-height": height } as CSSProperties}
      data-countdown-edition="atelier" data-countdown-art={style}
      data-countdown-layout={layout}
      data-countdown-style={compact ? undefined : style}
      data-countdown-sample={compact || undefined}
      aria-hidden={compact || undefined} role={compact ? undefined : "timer"} lang={language.toLowerCase()}>
      <Sculpture style={style} proof={proof} height={height} compact={compact}/>
      <span className={s.readings}>
        {units.map((unit, i) => {
          const value = String(values[i]).padStart(2, "0");
          return (
            <span className={s.unit} key={unit} data-countdown-unit={unit}>
              <span className={s.window}>
                <strong className={s.figure} style={{ "--places": value.length } as CSSProperties}
                  data-countdown-value={unit} data-digits={value.length} suppressHydrationWarning>{value}</strong>
              </span>
              <small className={s.unitLabel}>{weddingCopy[language][unit]}</small>
            </span>
          );
        })}
      </span>
    </Container>
  );
}
