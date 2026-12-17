"use client";

import { Check, ChevronDown } from "lucide-react";
import { useEffect, useId, useState, type CSSProperties, type ReactNode } from "react";

import type { CardStyleCode, CustomFontOption, DesignThemeOption, PhotoMaskCode } from "@/entities/wedding/model";
import { isAuthorDesign, isUniversalDesign } from "@/features/constructor/lib/design-editions";
import { getDesignThemeFontFace } from "@/features/constructor/lib/design-theme-style";
import { defaultPhotoChapterFinish, defaultPhotoComposer, photoPaletteCodes, studioPaletteCodes, photoPalettes, type PhotoComposer } from "@/features/constructor/lib/photo-composer";
import { defaultPhotoChapterIcons } from "@/features/constructor/lib/photo-chapters";
import { useWeddingStore } from "@/features/constructor/model/wedding-store";
import { editorialThemes } from "@/features/onboarding/lib/editorial-themes";
import { iconLabels, PhotoChapterPicker } from "./photo-chapter-picker";
import { PhotoLooks, type LookSnapshot } from "./photo-looks";
import { finishes, PhotoChapterFinishPicker } from "./photo-chapter-finish-picker";
import studio from "./studio.module.css";
import s from "./studio-decor-panel.module.css";

const masks = {
  RECTANGLE: "Прямоугольник", ARCH: "Арка", OVAL: "Овал",
} satisfies Record<PhotoMaskCode, string>;

const cards = {
  PLAIN: "Классика", ROUNDED: "Мягкие углы", SHARP: "Прямые формы", GLASS: "Матовое стекло",
  LIQUID: "Жидкое стекло", FLOATING: "Парящие блоки", AURORA: "Аврора", EDITORIAL: "Журнал",
  SILK: "Шёлк", MONOGRAM: "Вензель",
} satisfies Record<CardStyleCode, string>;

type Catalog = { designThemes: DesignThemeOption[]; customFonts: CustomFontOption[] };

// A saved option can outlive the catalog entry. Keep it visible even while offline.
function withCurrent<T extends { id: string }>(list: T[], selected: T | null) {
  return selected && !list.some(({ id }) => id === selected.id) ? [selected, ...list] : list;
}

export function PhotoPaletteControl({ settings, monogram }: { settings: PhotoComposer; monogram?: string }) {
  const setComposer = useWeddingStore((v) => v.setPhotoComposer);
  return (
    <section className={s.group} data-decor-group="palette" role="group" aria-label="Палитра приглашения">
      <h2>Палитра приглашения <span>{photoPalettes[settings.palette].label}</span></h2>
      <div className={monogram ? s.proofs : s.swatches}>
        {(monogram ? studioPaletteCodes : photoPaletteCodes).map((code) => {
          const { label, ink, accent, surface } = photoPalettes[code];
          const chosen = settings.palette === code;
          return (
            <button type="button" key={code} aria-pressed={chosen} data-composer-palette={code}
              aria-label={label} title={label} onClick={() => setComposer({ ...settings, palette: code })}>
              {monogram ? <>
                <span className={s.paper} aria-hidden="true"
                  style={{ backgroundColor: surface, color: ink, "--tone": accent } as CSSProperties}>
                  <span dir="auto">{monogram}</span>
                  {chosen && <Check size={18} strokeWidth={2.6}/>}
                </span>
                <span>{label}</span>
              </> : <span style={{ background: `linear-gradient(130deg, ${ink} 0 24%, ${accent} 24% 72%, ${surface} 72%)` }}>
                {chosen && <Check size={16} strokeWidth={2.6} aria-hidden="true"/>}
              </span>}
            </button>
          );
        })}
      </div>
    </section>
  );
}

function Detail({ title, value, children }: { title:string; value:string; children:ReactNode }) {
  const [open, setOpen] = useState(title === "Палитра");
  const id = useId();
  return <div className={s.detail}>
    <button className={s.disclosure} type="button" aria-expanded={open} aria-controls={id} onClick={() => setOpen(!open)}>
      {title}<span>{value}</span><ChevronDown size={17} aria-hidden="true"/>
    </button>
    <div id={id} className={s.choices}>{children}</div>
  </div>;
}

export function StudioDecorPanel({ previous, remember }: { previous?:LookSnapshot; remember:(look?:LookSnapshot) => void }) {
  const v = useWeddingStore();
  if (isAuthorDesign(v.currentTheme, v.designPolicy)) return null;
  if (!isUniversalDesign(v.currentTheme, v.designPolicy)) return <LegacyDecorPanel v={v}/>;

  const composer = v.photoComposer ?? defaultPhotoComposer;
  const monogram = [v.partnerOneName, v.partnerTwoName]
    .map(name => [...name.trim()][0]).filter(Boolean).join(" & ") || "А & М";
  return (
    <div className={s.panel} data-studio-decor>
      <PhotoLooks previous={previous} remember={remember}/>
      <Detail title="Палитра" value={photoPalettes[composer.palette].label}>
        <PhotoPaletteControl settings={composer} monogram={monogram}/>
      </Detail>
      <Detail title="Разделы" value={finishes[composer.chapterFinish ?? defaultPhotoChapterFinish]}>
        <PhotoChapterFinishPicker settings={composer} onChange={v.setPhotoComposer}/>
      </Detail>
      <Detail title="Иконки" value={iconLabels[composer.chapterIcons ?? defaultPhotoChapterIcons]}>
        <PhotoChapterPicker settings={composer} onChange={v.setPhotoComposer}/>
      </Detail>
    </div>
  );
}

function LegacyDecorPanel({ v }: { v: ReturnType<typeof useWeddingStore.getState> }) {
  const [catalog, setCatalog] = useState<Catalog | "error">();
  const selected = editorialThemes.find(({ code }) => code === v.currentTheme) ?? editorialThemes[0];
  const composer = v.currentTheme === "EDITORIAL" ? v.photoComposer : undefined;
  const tone = composer ? photoPalettes[composer.palette] : {
    surface: v.designTheme?.backgroundColor ?? selected.background,
    accent: v.designTheme?.primaryColor ?? selected.color,
  };
  const initials = [v.partnerOneName, v.partnerTwoName].map((name) => name.trim().slice(0, 1)).filter(Boolean).join(" и ") || "А и М";

  useEffect(() => {
    const controller = new AbortController();
    void fetch("/api/catalog", { cache: "no-store", signal: controller.signal })
      .then(async (response) => {
        if (!response.ok) throw new Error();
        const { designThemes, customFonts }: Catalog = await response.json();
        if (!controller.signal.aborted) setCatalog({ designThemes: designThemes ?? [], customFonts: customFonts ?? [] });
      })
      .catch(() => {
        if (!controller.signal.aborted) setCatalog("error");
      });
    return () => controller.abort();
  }, []);

  const available = catalog === "error" ? undefined : catalog;
  const themes = withCurrent(available?.designThemes ?? [], v.designTheme);
  const fonts = withCurrent(available?.customFonts ?? [], v.customFont);

  return (
    <div className={s.panel} data-studio-decor
      style={{ "--sample-accent": tone.accent, "--sample-paper": tone.surface } as CSSProperties}>
      <h1 className={studio.heading}>Оформление</h1>
      {composer ? <PhotoPaletteControl settings={composer}/> : (
        <section className={s.group} data-decor-group="palette" role="group" aria-label="Палитра приглашения">
          <h2>Палитра приглашения</h2>
          <div className={s.stack}>
            <button className={s.line} type="button" aria-pressed={!v.designTheme}
              onClick={() => v.setDesignTheme(null)}>
              <span className={s.tone} style={{ color: selected.color, background: selected.background }} aria-hidden="true"/>
              <span>Палитра макета</span>
              {!v.designTheme && <Check size={16} aria-hidden="true"/>}
            </button>
            {themes.map((theme) => (
              <button key={theme.id} className={s.line} type="button" aria-pressed={v.designTheme?.id === theme.id}
                onClick={() => v.setDesignTheme(theme)}>
                <span className={s.tone} style={{ color: theme.primaryColor, backgroundColor: theme.backgroundColor,
                  backgroundImage: theme.gradientCss ?? undefined }} aria-hidden="true"/>
                <span>{theme.name}<small>{theme.customFont?.name ?? theme.fontFamily.replaceAll("_", " ")}</small></span>
                {v.designTheme?.id === theme.id && <Check size={16} aria-hidden="true"/>}
              </button>
            ))}
          </div>
          {available && !themes.length && <p>Дополнительных палитр пока нет.</p>}
        </section>
      )}

      <section className={s.group} data-decor-group="fonts" role="group" aria-label="Шрифт блоков">
        <h2>Шрифт блоков</h2>
        <p>Шрифт имён меняется отдельно во вкладке «Обложка».</p>
        {fonts.length > 0 && <style>{fonts.map((font) => getDesignThemeFontFace(null, font)).join("\n")}</style>}
        <div className={s.stack}>
          <button type="button" className={s.line} aria-pressed={!v.customFont} onClick={() => v.setCustomFont(null)}>
            <span className={s.letters} aria-hidden="true">Аа</span>
            <span>Шрифт макета</span>
            {!v.customFont && <Check size={16} aria-hidden="true"/>}
          </button>
          {fonts.map((font) => (
            <button key={font.id} type="button" className={s.line} aria-pressed={v.customFont?.id === font.id}
              onClick={() => v.setCustomFont(font)}>
              <span className={s.letters} style={{ fontFamily: `"${font.family}", serif` }} aria-hidden="true">Аа</span>
              <span>{font.name}<small style={{ fontFamily: `"${font.family}", serif` }}>Дорогие гости!</small></span>
              {v.customFont?.id === font.id && <Check size={16} aria-hidden="true"/>}
            </button>
          ))}
        </div>
        {!available && <p role="status">{catalog === "error" ? "Библиотека временно недоступна." : "Загружаем библиотеку…"}</p>}
      </section>

      <section className={s.group} data-decor-group="mask" role="group" aria-label="Форма фотографий">
        <h2>Форма фотографий</h2>
        <p>Для снимков внутри приглашения, без изменений на обложке.</p>
        <div className={s.masks}>
          {(Object.keys(masks) as PhotoMaskCode[]).map((code) => (
            <button type="button" key={code} className={s.tile} data-photo-mask={code}
              aria-pressed={v.photoMask === code} onClick={() => v.setPhotoMask(code)}>
              <span className={s.mask} aria-hidden="true"/>
              {masks[code]}
            </button>
          ))}
        </div>
      </section>

      <section className={s.group} data-decor-group="cards" role="group" aria-label="Стиль карточек">
        <h2>Стиль карточек</h2>
        <div className={s.cards}>
          {(Object.keys(cards) as CardStyleCode[]).map((code) => (
            <button type="button" key={code} className={s.tile} data-card-style={code}
              aria-pressed={v.cardStyle === code} onClick={() => v.setCardStyle(code)}>
              <span className={s.sample} aria-hidden="true"><span>{initials}</span></span>
              {cards[code]}
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}
