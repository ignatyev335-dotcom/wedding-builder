"use client";

import {
  Check,
  Clock3,
  Heart,
  Images,
  Plus,
  Sparkles,
  Trash2,
} from "lucide-react";
import { useEffect, useState } from "react";

import type {
  AudioTrackOption,
  CardStyleCode,
  CustomFontOption,
  DesignThemeOption,
  PhotoMaskCode,
} from "@/entities/wedding/model";
import { useWeddingStore } from "@/features/constructor/model/wedding-store";
import { flushPendingEdits, openSavedView, registerEditorMedia } from "@/features/constructor/lib/persist-site-extras";
import styles from "./editor-controls.module.css";
import studio from "@/features/studio/studio.module.css";
import { checkPhotoFile, imageToDataUrl, photoMimeTypes } from "@/features/constructor/lib/image-to-data-url";
import { MusicPanel } from "@/features/constructor/ui/music-panel";
import { MediaPanel } from "@/features/constructor/ui/media-panel";

type ConstructorTab = "styles" | "music" | "media" | "after" | "crew";
type StylePanelTab = "THEME" | "FONTS" | "MODULES" | "CARDS";

const photoMaskOptions: Array<{ code: PhotoMaskCode; title: string }> = [
  { code: "RECTANGLE", title: "Прямоугольник" },
  { code: "ARCH", title: "Арка" },
  { code: "OVAL", title: "Овал" },
];

const cardStyleOptions: Array<{
  code: CardStyleCode;
  title: string;
  description: string;
}> = [
  { code: "PLAIN", title: "Классика", description: "Чистые спокойные карточки" },
  { code: "ROUNDED", title: "Мягкие углы", description: "Большие радиусы и уютная пластика" },
  { code: "SHARP", title: "Прямые формы", description: "Строгая сетка без скруглений" },
  { code: "GLASS", title: "Матовое стекло", description: "Полупрозрачность и мягкий blur" },
  { code: "LIQUID", title: "Liquid Glass", description: "Прозрачный объем в духе Apple" },
  { code: "FLOATING", title: "Парящие блоки", description: "Воздух, тени и легкий объем" },
  { code: "AURORA", title: "Аврора", description: "Мягкое градиентное свечение" },
  { code: "EDITORIAL", title: "Журнал", description: "Крупная типографика и тонкие линии" },
  { code: "SILK", title: "Шелк", description: "Мягкие светлые слои и тени" },
  { code: "MONOGRAM", title: "Вензель", description: "Тонкая рамка с акцентом" },
];

export function ConstructorSidebar({ activeTab }: { activeTab: ConstructorTab }) {
  const [catalogTracks, setCatalogTracks] = useState<AudioTrackOption[]>([]);
  const [catalogThemes, setCatalogThemes] = useState<DesignThemeOption[]>([]);
  const [catalogFonts, setCatalogFonts] = useState<CustomFontOption[]>([]);
  const [catalogLoading, setCatalogLoading] = useState(true);
  const [catalogError, setCatalogError] = useState("");
  const [photoBusy, setPhotoBusy] = useState(false);
  const [photoError, setPhotoError] = useState("");
  const [stylePanelTab, setStylePanelTab] = useState<StylePanelTab>("THEME");
  const {
    siteId, partnerOneName, partnerTwoName, currentTheme, photoComposer, designTheme, customFont, photoMask, cardStyle, crewTimings,
    postWeddingMode, postWeddingAutoEnabled, postWeddingHeroImage, postWeddingPhotoUrl, postWeddingThankYouText,
    setDesignTheme, setCustomFont, setPhotoMask, setCardStyle,
    addCrewTiming, updateCrewTiming, removeCrewTiming,
    setPostWeddingMode, setPostWeddingAutoEnabled, setPostWeddingHeroImage, setPostWeddingPhotoUrl, setPostWeddingThankYouText,
  } = useWeddingStore();
  const usesPhotoPalette = currentTheme === "EDITORIAL" && Boolean(photoComposer);

  useEffect(() => {
    if (activeTab !== "styles" && activeTab !== "music") return;
    let active = true;

    void fetch("/api/catalog", { cache: "no-store" })
      .then(async (response) => {
        if (!response.ok) throw new Error("Не удалось загрузить библиотеку.");
        return (await response.json()) as {
          tracks: AudioTrackOption[];
          designThemes: DesignThemeOption[];
          customFonts: CustomFontOption[];
        };
      })
      .then((catalog) => {
        if (!active) return;
        setCatalogTracks(catalog.tracks);
        setCatalogThemes(catalog.designThemes);
        setCatalogFonts(catalog.customFonts ?? []);
        setCatalogError("");
      })
      .catch(() => {
        if (active) setCatalogError("Библиотека временно недоступна.");
      })
      .finally(() => {
        if (active) setCatalogLoading(false);
      });

    return () => {
      active = false;
    };
  }, [activeTab]);

  const uploadAfterPhoto = async (input: HTMLInputElement) => {
    const file = input.files?.[0];
    input.value = "";
    if (!file || photoBusy) return;
    setPhotoBusy(true);
    setPhotoError("");
    try {
      checkPhotoFile(file);
      await registerEditorMedia(siteId, () => imageToDataUrl(file, 900), setPostWeddingHeroImage);
    } catch (error) {
      setPhotoError(error instanceof Error ? error.message : "Не удалось загрузить фото.");
    } finally {
      setPhotoBusy(false);
    }
  };

  return (
    <div className={styles.root}>
        {activeTab === "styles" && (
          <>
            <EditorHeading

              title="Расширенный дизайн"
              description={usesPhotoPalette
                ? "Шрифты блоков, форма фото и карточки. Цвета и надпись обложки меняются в настройках «Фотостудии»."
                : "Палитра, шрифт блоков, форма фото и карточки. Обложка настраивается на вкладке «Дизайн»."}
            />

            <div className="style-panel-tabs" role="group" aria-label="Разделы оформления">
              {([
                ["THEME", "Палитра"],
                ["FONTS", "Шрифты"],
                ["MODULES", "Форма фото"],
                ["CARDS", "Карточки"],
              ] as Array<[StylePanelTab, string]>).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  aria-pressed={stylePanelTab === id}
                  className={stylePanelTab === id ? "is-active" : ""}
                  onClick={() => setStylePanelTab(id)}
                >
                  {label}
                </button>
              ))}
            </div>

            {stylePanelTab === "THEME" && (usesPhotoPalette
              ? <p className="style-note">Палитра «Фотостудии» меняет и обложку, и блоки. Нажмите «К дизайну», чтобы выбрать оттенок.</p>
              : (
              <div className="style-tab-panel">
                {catalogThemes.length > 0 ? (
                  <div className="editor-section-heading">
                    <span>Дополнительные палитры</span>
                    <small>Цвет и типографика будут применены к текущему макету.</small>
                  </div>
                ) : <p className="style-note">{catalogLoading ? "Загружаем палитры…" : catalogError || "Дополнительных палитр пока нет."}</p>}
                <div className="constructor-theme-list">
                  {catalogThemes.map((theme) => (
                    <button
                      key={theme.id}
                      className={`constructor-theme-card ${
                        designTheme?.id === theme.id ? "is-selected" : ""
                      }`}
                      style={{
                        color: theme.textColor,
                        backgroundColor: theme.backgroundColor,
                        backgroundImage: theme.gradientCss ?? undefined,
                        borderColor: theme.primaryColor,
                      }}
                      type="button"
                      aria-pressed={designTheme?.id === theme.id}
                      onClick={() => setDesignTheme(theme)}
                    >
                      <span
                        className="theme-sample"
                        style={{
                          color: theme.backgroundColor,
                          backgroundColor: theme.primaryColor,
                        }}
                      >
                        A &amp; A
                      </span>
                      <span>
                        <strong>{theme.name}</strong>
                        <small>
                          {theme.customFont?.name ?? theme.fontFamily.replaceAll("_", " ")}
                        </small>
                      </span>
                      <i>{designTheme?.id === theme.id && <Check size={15} />}</i>
                    </button>
                  ))}
                </div>
                {designTheme && (
                  <button type="button" className={styles.clearTheme} onClick={() => setDesignTheme(null)}>
                    Вернуть палитру макета
                  </button>
                )}
              </div>
            ))}

            {stylePanelTab === "FONTS" && (
              <div className="style-tab-panel">
                <style>
                  {catalogFonts
                    .map(
                      (font) =>
                        `@font-face{font-family:${JSON.stringify(font.family)};src:url(${JSON.stringify(
                          font.fileUrl,
                        )}) format(${JSON.stringify(font.format)});font-display:swap;}`,
                    )
                    .join("\n")}
                </style>
                <div className="editor-section-heading">
                  <span>Шрифт блоков</span>
                  <small>Шрифт имён на обложке можно выбрать отдельно.</small>
                </div>
                <div className="font-style-picker">
                  <button
                    type="button"
                    className={customFont ? "font-option-card" : "font-option-card is-selected"}
                    aria-pressed={!customFont}
                    onClick={() => setCustomFont(null)}
                  >
                    <span>{partnerOneName} &amp; {partnerTwoName}</span>
                    <strong>Шрифт макета</strong>
                  </button>
                  {catalogFonts.map((font) => (
                    <button
                      key={font.id}
                      type="button"
                      className={`font-option-card ${customFont?.id === font.id ? "is-selected" : ""}`}
                      aria-pressed={customFont?.id === font.id}
                      onClick={() => setCustomFont(font)}
                    >
                      <span style={{ fontFamily: `"${font.family}", serif` }}>
                        {partnerOneName} &amp; {partnerTwoName}
                      </span>
                      <strong>{font.name}</strong>
                      <small>
                        {font.family} · {font.format.toUpperCase()}
                      </small>
                    </button>
                  ))}
                </div>

              </div>
            )}

            {stylePanelTab === "MODULES" && (
              <div className="style-tab-panel">
                <div className="editor-section-heading">
                  <span>Фото и модули</span>
                  <small>Форма фотографий влияет на галерею, мудборд, команду и декоративные изображения</small>
                </div>
                <div className="photo-mask-picker">
                  {photoMaskOptions.map((option) => (
                    <button
                      className={photoMask === option.code ? "is-selected" : ""}
                      key={option.code}
                      type="button"
                      aria-pressed={photoMask === option.code}
                      onClick={() => setPhotoMask(option.code)}
                    >
                      <i className={`mask-swatch mask-${option.code.toLowerCase()}`} />
                      <span>{option.title}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {stylePanelTab === "CARDS" && (
              <div className="style-tab-panel">
                <div className="editor-section-heading">
                  <span>Стиль карточек</span>
                  <small>Материал и форма смысловых блоков на сайте</small>
                </div>
                <div className="card-style-picker">
                  {cardStyleOptions.map((option) => (
                    <button
                      className={cardStyle === option.code ? "is-selected" : ""}
                      key={option.code}
                      type="button"
                      aria-pressed={cardStyle === option.code}
                      onClick={() => setCardStyle(option.code)}
                    >
                      <i className={`card-style-swatch style-${option.code.toLowerCase()}`}>
                        <span>V</span>
                      </i>
                      <strong>{option.title}</strong>
                      <small>{option.description}</small>
                    </button>
                  ))}
                </div>
                <div className="style-note">
                  <Sparkles size={18} />
                  <span>
                    Карточки меняют только визуальный материал блоков. Тексты, гости, фото и настройки не теряются.
                  </span>
                </div>
              </div>
            )}
          </>
        )}

        {activeTab === "music" && (
          <MusicPanel tracks={catalogTracks} loading={catalogLoading} catalogError={catalogError} />
        )}

        {activeTab === "media" && <MediaPanel />}

        {activeTab === "after" && (
          <>
            <EditorHeading

              title="Сайт после свадьбы"
              description="Заранее подготовьте благодарственную версию: после даты свадьбы гости увидят теплый текст, Love Story и ссылку на готовые фотографии."
            />
            <section className="post-wedding-control-card">
              <div className="post-wedding-control-main">
                <span>
                  <Heart size={17} /> Автоматический режим
                </span>
                <strong>Включить после свадьбы</strong>
                <small>
                  Сайт сам переключится в 00:00 на следующий день после мероприятия. В праздник ничего вручную делать не придется.
                </small>
              </div>
              <button
                className={`switch ${postWeddingAutoEnabled ? "is-on" : ""}`}
                type="button"
                role="switch"
                aria-label="Включить после свадьбы"
                aria-checked={postWeddingAutoEnabled}
                onClick={() => setPostWeddingAutoEnabled(!postWeddingAutoEnabled)}
              >
                <i />
              </button>
            </section>
            <section className="post-wedding-control-card is-soft">
              <div className="post-wedding-control-main">
                <span>
                  <Images size={17} /> Предпросмотр
                </span>
                <strong>Показать режим в превью</strong>
                <small>
                  Только для проверки в конструкторе. После перезагрузки режим не включится сам.
                </small>
              </div>
              <button
                className={`switch ${postWeddingMode ? "is-on" : ""}`}
                type="button"
                role="switch"
                aria-label="Показать режим после свадьбы в предпросмотре"
                aria-checked={postWeddingMode}
                onClick={() => setPostWeddingMode(!postWeddingMode)}
              >
                <i />
              </button>
            </section>
            <div className="post-wedding-settings">
              <label className="constructor-field">
                <span>Обложка после свадьбы</span>
                <input
                  type="file"
                  accept={photoMimeTypes}
                  disabled={photoBusy}
                  onChange={(event) => void uploadAfterPhoto(event.currentTarget)}
                />
                {photoError && <small role="alert">{photoError}</small>}
                {postWeddingHeroImage && (
                  <button
                    className="ghost-button"
                    type="button"
                    onClick={() => setPostWeddingHeroImage(null)}
                    disabled={photoBusy}
                  >
                    Убрать фото
                  </button>
                )}
                <small>
                  Можно поставить уже свадебный кадр: платье, букет, первый танец или общее фото.
                </small>
              </label>
              <label className="constructor-field">
                <span>Текст благодарности</span>
                <textarea
                  value={postWeddingThankYouText}
                  maxLength={1200}
                  onChange={(event) =>
                    setPostWeddingThankYouText(event.target.value)
                  }
                  onBlur={flushPendingEdits}
                />
              </label>
              <label className="constructor-field post-wedding-link-field">
                <span>Ссылка на готовые фотографии</span>
                <input
                  type="url"
                  value={postWeddingPhotoUrl}
                  maxLength={1000}
                  placeholder="https://disk.yandex.ru/..."
                  onChange={(event) =>
                    setPostWeddingPhotoUrl(event.target.value)
                  }
                  onBlur={flushPendingEdits}
                />
                <small>
                  Love Story останется на сайте, а эта ссылка откроет гостям готовые фотографии после свадьбы.
                </small>
              </label>
            </div>
          </>
        )}

        {activeTab === "crew" && (
          <>
            <EditorHeading

              title="План для команды"
              description="Отдельное расписание для ведущего, декораторов и площадки. Гости его не видят."
            />
            <div className="crew-link-note">
              <Clock3 size={18} />
              <div>
                {siteId && siteId !== "quiz-draft" ? (
                  <>
                    <a
                      className={styles.crewLink}
                      href={"/wedding/" + encodeURIComponent(siteId) + "/crew"}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={(event) => {
                        event.preventDefault();
                        void openSavedView(event.currentTarget.href);
                      }}
                    >
                      Открыть план команды
                    </a>
                    <small>После публикации внутри появится отдельная ссылка для подрядчиков.</small>
                  </>
                ) : <small>План команды появится после сохранения проекта.</small>}
              </div>
            </div>
            <div className="crew-editor">
              {crewTimings.map((item, index) => (
                <div className="crew-editor-row" key={item.id}>
                  <span>{index + 1}</span>
                  <input
                    type="time"
                    value={item.time}
                    aria-label="Время"
                    onChange={(event) =>
                      updateCrewTiming(item.id, "time", event.target.value)
                    }
                    onBlur={flushPendingEdits}
                  />
                  <input
                    value={item.description}
                    maxLength={500}
                    aria-label="Описание задачи"
                    placeholder="Монтаж декора"
                    onChange={(event) =>
                      updateCrewTiming(
                        item.id,
                        "description",
                        event.target.value,
                      )
                    }
                    onBlur={flushPendingEdits}
                  />
                  <input
                    value={item.contactPerson}
                    maxLength={200}
                    aria-label="Контактное лицо"
                    placeholder="Анна, координатор"
                    onChange={(event) =>
                      updateCrewTiming(
                        item.id,
                        "contactPerson",
                        event.target.value,
                      )
                    }
                    onBlur={flushPendingEdits}
                  />
                  <button
                    type="button"
                    aria-label={`Удалить пункт ${index + 1}`}
                    onClick={() => removeCrewTiming(item.id)}
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              ))}
              <button
                className="add-event-button"
                type="button"
                disabled={crewTimings.length >= 60}
                onClick={() => addCrewTiming()}
              >
                <Plus size={15} /> Добавить пункт тайминга
              </button>
            </div>
          </>
        )}
    </div>
  );
}

function EditorHeading({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
  return (
    <header className={styles.header}>
      <h1 className={studio.heading}>{title}</h1>
      <p className={studio.caption}>{description}</p>
    </header>
  );
}
