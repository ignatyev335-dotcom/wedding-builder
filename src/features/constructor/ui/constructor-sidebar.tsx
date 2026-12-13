"use client";

import {
  ArrowUp,
  ArrowDown,
  Check,
  Clock3,
  ChevronDown,
  Gift,
  Heart,
  GripVertical,
  Images,
  Music2,
  Plus,
  Sparkles,
  Trash2,
  UserRound,
} from "lucide-react";
import { useEffect, useState } from "react";
import Image from "next/image";

import type {
  AudioTrackOption,
  BuilderModule,
  CardStyleCode,
  ContentBlockCode,
  CountdownStyleCode,
  CustomFontOption,
  DesignThemeOption,
  InvitationTemplateOption,
  PhotoMaskCode,
} from "@/entities/wedding/model";
import { useWeddingStore } from "@/features/constructor/model/wedding-store";
import { flushPendingEdits, openSavedView, registerEditorMedia } from "@/features/constructor/lib/persist-site-extras";
import { editorialThemes } from "@/features/onboarding/lib/editorial-themes";
import { InvitationCover } from "@/features/constructor/ui/theme/invitation-cover";
import styles from "./editor-controls.module.css";
import { checkPhotoFile, imageToDataUrl, photoMimeTypes } from "@/features/constructor/lib/image-to-data-url";
import { musicLimitMB, prepareMusicUpload, readMusicUpload } from "@/features/constructor/lib/music-upload";
import { MediaPanel } from "@/features/constructor/ui/media-panel";

type ConstructorTab =
  | "content"
  | "styles"
  | "music"
  | "media"
  | "after"
  | "crew";
type ContentSection =
  | "HERO"
  | "WISHLIST"
  | "COORDINATOR"
  | "FAQ"
  | BuilderModule;
type StylePanelTab = "THEME" | "FONTS" | "MODULES" | "CARDS";
type PhotoTarget = "dress" | "coordinator" | "after";

const moduleLabels: Record<BuilderModule, string> = {
  RSVP: "Умный опрос гостей",
  DRESS_CODE: "Пожелания по стилю",
  TIMELINE: "План дня",
  TRANSFER: "Забота о дороге",
  MAP: "Место встречи",
  COUNTDOWN: "Таймер",
};

const palettePresets = [
  {
    title: "Шалфей и айвори",
    colors: ["#F5F0E6", "#D8D4C4", "#AEB7A1", "#74806B", "#3E4A3D"],
  },
  {
    title: "Пыльная роза",
    colors: ["#F8EDEA", "#E8CBC8", "#C99898", "#986C72", "#684B52"],
  },
  {
    title: "Шампань",
    colors: ["#FFF9ED", "#EEDFC3", "#D2B98B", "#A48659", "#66523A"],
  },
  {
    title: "Терракота",
    colors: ["#F5E5D5", "#DDB89A", "#C17C5D", "#8E513F", "#5C3931"],
  },
  {
    title: "Дымчато-синий",
    colors: ["#EEF2F3", "#CCD8DD", "#91A8B3", "#5F7783", "#344955"],
  },
  {
    title: "Черный и золото",
    colors: ["#F5F1E8", "#D7C6A3", "#A8894F", "#4A443B", "#171817"],
  },
] as const;

const invitationTemplateCategories = [
  { value: "all", label: "Все" },
  { value: "classic", label: "Классика" },
  { value: "warm", label: "Теплые" },
  { value: "modern", label: "Современные" },
  { value: "funny", label: "С юмором" },
  { value: "minimal", label: "Минимализм" },
] as const;

const countdownStyles: Array<{ code: CountdownStyleCode; title: string }> = [
  { code: "AUTO", title: "По шаблону" },
  { code: "MINIMAL", title: "Минимализм" },
  { code: "TILES", title: "Карточки" },
  { code: "FLIP", title: "Табло" },
];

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

export function ConstructorSidebar({
  activeTab,
  detailSection,
}: {
  activeTab: ConstructorTab;
  detailSection?: ContentSection;
}) {
  const [openSections, setOpenSections] = useState<ContentSection[]>(detailSection ? [detailSection] : [
    "HERO",
    "TIMELINE",
    "DRESS_CODE",
  ]);
  const [activeInvitationTemplate, setActiveInvitationTemplate] = useState<
    string | null
  >(null);
  const [templateCategory, setTemplateCategory] = useState("all");
  const [catalogTracks, setCatalogTracks] = useState<AudioTrackOption[]>([]);
  const [catalogTemplates, setCatalogTemplates] = useState<
    InvitationTemplateOption[]
  >([]);
  const [catalogThemes, setCatalogThemes] = useState<DesignThemeOption[]>([]);
  const [catalogFonts, setCatalogFonts] = useState<CustomFontOption[]>([]);
  const [catalogLoading, setCatalogLoading] = useState(true);
  const [catalogError, setCatalogError] = useState("");
  const [musicError, setMusicError] = useState("");
  const [musicBusy, setMusicBusy] = useState(false);
  const [photoBusy, setPhotoBusy] = useState(false);
  const [photoError, setPhotoError] = useState<{ target: PhotoTarget; message: string }>();
  const [stylePanelTab, setStylePanelTab] = useState<StylePanelTab>("THEME");
  const [draggedBlock, setDraggedBlock] = useState<ContentBlockCode | null>(null);
  const normalizeTemplateCategory = (value?: string | null) =>
    (value ?? "classic").trim().toLowerCase();
  const templateCategoryAliases: Record<string, string[]> = {
    classic: ["classic", "классика", "classic_text"],
    warm: ["warm", "теплые", "тёплые", "heartfelt", "soul"],
    modern: ["modern", "современные", "fresh", "new", "editorial"],
    funny: ["funny", "humor", "humour", "с юмором", "шутливые"],
    minimal: ["minimal", "minimalism", "минимализм"],
  };
  const filteredTemplates =
    templateCategory === "all"
      ? catalogTemplates
      : catalogTemplates.filter((template) =>
          (templateCategoryAliases[templateCategory] ?? [templateCategory]).includes(
            normalizeTemplateCategory(template.category),
          ),
        );
  const {
    siteId,
    partnerOneName,
    partnerTwoName,
    weddingDate,
    ceremonyTime,
    venueName,
    venueAddress,
    mapLatitude,
    mapLongitude,
    designTheme,
    currentTheme,
    hiddenBlocks = [],
    language,
    customFont,
    photoMask,
    cardStyle,
    blockOrder,
    moduleVisibility,
    musicTrack,
    musicTrackTitle,
    customMusicDataUrl,
    customMusicName,
    countdownTitle,
    timerStyle,
    countdownStyle,
    timelineEvents,
    colorPalette,
    dressMoodboard,
    faqItems,
    coordinatorName,
    coordinatorRole,
    coordinatorPhoto,
    coordinatorTelegram,
    coordinatorWhatsapp,
    coordinatorPhone,
    coordinatorMapLink,
    crewTimings,
    wishlistText,
    wishlistItems,
    noFlowersEnabled,
    noFlowersText,
    transferDescription,
    transferTime,
    transferMeetingPoint,
    invitationText,
    postWeddingMode,
    postWeddingAutoEnabled,
    postWeddingHeroImage,
    postWeddingPhotoUrl,
    postWeddingThankYouText,
    heroImageDesktop,
    heroImageMobile,
    coverPhoto,
    setNames,
    setWeddingDate,
    setCeremonyTime,
    setVenueName,
    setVenueAddress,
    setMapCoordinates,
    setDesignTheme,
    setCurrentTheme,
    toggleExtraBlock,
    setCustomFont,
    setPhotoMask,
    setCardStyle,
    reorderBlocks,
    toggleModule,
    setMusicTrack,
    setCustomMusic,
    setCountdownTitle,
    setTimerStyle,
    addTimelineEvent,
    updateTimelineEvent,
    removeTimelineEvent,
    setPaletteColor,
    setColorPalette,
    addPaletteColor,
    removePaletteColor,
    addDressMoodboardPhotos,
    removeDressMoodboardPhoto,
    addFaqItem,
    updateFaqItem,
    removeFaqItem,
    setCoordinatorField,
    addCrewTiming,
    updateCrewTiming,
    removeCrewTiming,
    setWishlistText,
    setNoFlowersEnabled,
    setNoFlowersText,
    setTransferDescription,
    setTransferTime,
    setTransferMeetingPoint,
    addWishlistItem,
    updateWishlistItem,
    removeWishlistItem,
    setInvitationText,
    setPostWeddingMode,
    setPostWeddingAutoEnabled,
    setPostWeddingHeroImage,
    setPostWeddingPhotoUrl,
    setPostWeddingThankYouText,
  } = useWeddingStore();
  const selectedLayout = editorialThemes.find((item) => item.code === currentTheme);
  const applyInvitationTemplate = (template: InvitationTemplateOption) => {
    const firstName = partnerOneName.trim();
    const secondName = partnerTwoName.trim();
    const names = [firstName, secondName].filter(Boolean).join(" и ");
    setInvitationText(
      template.content
        .replaceAll("{names}", names)
        .replaceAll("{partnerOne}", firstName)
        .replaceAll("{partnerTwo}", secondName),
    );
    setActiveInvitationTemplate(template.id);
  };

  useEffect(() => {
    let active = true;

    void fetch("/api/catalog", { cache: "no-store" })
      .then(async (response) => {
        if (!response.ok) throw new Error("Не удалось загрузить библиотеку.");
        return (await response.json()) as {
          tracks: AudioTrackOption[];
          templates: InvitationTemplateOption[];
          designThemes: DesignThemeOption[];
          customFonts: CustomFontOption[];
        };
      })
      .then((catalog) => {
        if (!active) return;
        setCatalogTracks(catalog.tracks);
        setCatalogTemplates(catalog.templates);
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
  }, []);

  const toggleSection = (section: ContentSection) => {
    setOpenSections((sections) =>
      sections.includes(section)
        ? sections.filter((current) => current !== section)
        : [...sections, section],
    );
  };

  const uploadCustomMusic = async (file?: File) => {
    if (!file || musicBusy) return;
    setMusicError("");
    setMusicBusy(true);
    try {
      // Don't replace a working song or enqueue an edit if this selection cannot be saved.
      const track = prepareMusicUpload(file);
      await registerEditorMedia(siteId, () => readMusicUpload(track), (url) => setCustomMusic(url, file.name));
    } catch (error) {
      setMusicError(error instanceof Error ? error.message : "Не удалось загрузить MP3.");
    } finally {
      setMusicBusy(false);
    }
  };

  const uploadPhotos = async (target: PhotoTarget, input: HTMLInputElement) => {
    const files = Array.from(input.files ?? []);
    input.value = "";
    if (!files.length || photoBusy) return;
    setPhotoBusy(true);
    setPhotoError(undefined);
    try {
      await registerEditorMedia(siteId, async () => {
        files.forEach(checkPhotoFile);
        if (target !== "dress") return [await imageToDataUrl(files[0], 900)];
        const existing = useWeddingStore.getState().dressMoodboard;
        const available = 4 - existing.length;
        if (files.length > available) throw new Error("Сейчас можно добавить ещё " + available + " фото.");
        const remaining = 3_900_000 - existing.reduce((sum, photo) => sum + photo.length, 0);
        if (remaining < files.length * 25_000) throw new Error("Недостаточно места. Удалите один из крупных снимков.");
        const limit = Math.max(25_000, Math.floor(remaining / available));
        const photos: string[] = [];
        for (const file of files) photos.push(await imageToDataUrl(file, 900, limit));
        return photos;
      }, photos => {
        if (target === "dress") addDressMoodboardPhotos(photos);
        else if (target === "after") setPostWeddingHeroImage(photos[0]);
        else setCoordinatorField("coordinatorPhoto", photos[0]);
      });
    } catch (error) {
      setPhotoError({ target, message: error instanceof Error ? error.message : "Не удалось загрузить фото." });
    } finally {
      setPhotoBusy(false);
    }
  };

  return (
    <aside className="constructor-sidebar is-mobile-editor">
      <div className="constructor-editor">
        {activeTab === "content" && (
          <>
            {!detailSection && <EditorHeading
              eyebrow="Содержание"
              title="Расскажите вашу историю"
              description="Все изменения сразу отражаются в предпросмотре."
            />}

            {(!detailSection || detailSection === "HERO") && <div className="content-accordion">
              <ContentAccordionHeader
                title="Главный блок"
                isOpen={openSections.includes("HERO")}
                onOpen={() => toggleSection("HERO")}
              />
              {openSections.includes("HERO") && (
                <div className="accordion-body">
                  <div className="constructor-field-grid">
                    <label className="constructor-field">
                      <span>Жених</span>
                      <input
                        value={partnerOneName}
                        onBlur={flushPendingEdits}
                        maxLength={60}
                        placeholder="Жених"
                        onChange={(event) =>
                          setNames(event.target.value, partnerTwoName)
                        }
                      />
                    </label>
                    <label className="constructor-field">
                      <span>Невеста</span>
                      <input
                        value={partnerTwoName}
                        onBlur={flushPendingEdits}
                        maxLength={60}
                        placeholder="Невеста"
                        onChange={(event) =>
                          setNames(partnerOneName, event.target.value)
                        }
                      />
                    </label>
                  </div>
                  <label className="constructor-field">
                    <span>Дата свадьбы</span>
                    <input
                      type="date"
                      value={weddingDate}
                      onBlur={flushPendingEdits}
                      onChange={(event) => setWeddingDate(event.target.value)}
                    />
                  </label>
                  <label className="constructor-field">
                    <span>Время начала</span>
                    <input
                      type="time"
                      step={60}
                      value={ceremonyTime}
                      onChange={(event) => setCeremonyTime(event.target.value)}
                      onBlur={flushPendingEdits}
                    />
                  </label>
                  <label className="constructor-field invitation-copy-field">
                    <span>Текст приглашения</span>
                    <div className="tone-chips" aria-label="Категория текста">
                      {invitationTemplateCategories.map((category) => (
                        <button
                          className={
                            templateCategory === category.value
                              ? "is-selected"
                              : ""
                          }
                          key={category.value}
                          type="button"
                          onClick={() => setTemplateCategory(category.value)}
                        >
                          {category.label}
                        </button>
                      ))}
                    </div>
                    <div className="tone-chips" aria-label="Шаблон текста">
                      {filteredTemplates.map((template) => (
                        <button
                          className={
                            activeInvitationTemplate === template.id
                              ? "is-selected"
                              : ""
                          }
                          key={template.id}
                          type="button"
                          onClick={() => applyInvitationTemplate(template)}
                        >
                          {template.title}
                        </button>
                      ))}
                    </div>
                    {catalogLoading && (
                      <small className="catalog-message">Загружаем шаблоны...</small>
                    )}
                    {!catalogLoading && catalogTemplates.length === 0 && (
                      <small className="catalog-message">
                        Шаблоны появятся после добавления в админке.
                      </small>
                    )}
                    <textarea
                      maxLength={1000}
                      value={invitationText}
                      onChange={(event) => {
                        setInvitationText(event.target.value);
                        setActiveInvitationTemplate(null);
                      }}
                      onBlur={flushPendingEdits}
                    />
                  </label>
                </div>
              )}
            </div>}

            {!postWeddingMode && detailSection !== "HERO" && (
              <>
                {!detailSection && <><div className="editor-section-heading">
                  <span>Блоки сайта</span>
                  <small>Меняйте порядок стрелками или перетаскиванием. Скрытые блоки сохраняют текст и фотографии.</small>
                </div>

                <div className={styles.extraVisibility}>
                  {(["WELCOME", "GALLERY"] as const).map((block) => (
                    <button
                      key={block}
                      type="button"
                      role="switch"
                      aria-checked={!hiddenBlocks.includes(block)}
                      onClick={() => toggleExtraBlock(block)}
                    >
                      <span>{block === "WELCOME" ? "Приветствие" : "Галерея"}</span>
                      <span className={hiddenBlocks.includes(block) ? "switch" : "switch is-on"} aria-hidden="true"><i /></span>
                    </button>
                  ))}
                </div></>}
                <div className="content-accordion-list">
                  {blockOrder.map((block) => {
                if (detailSection && detailSection !== block) return null;
                if (block === "WISHLIST") {
                  return (
                    <DraggableContentBlock
                      block={block}
                      draggedBlock={draggedBlock}
                      key={block}
                      onDragEnd={() => setDraggedBlock(null)}
                      onDragOver={(over) => {
                        if (draggedBlock && draggedBlock !== over) {
                          reorderBlocks(draggedBlock, over);
                        }
                      }}
                      onDragStart={setDraggedBlock}
                    >
                      <div className="content-accordion">
                        <ContentAccordionHeader
                          title="Подарки и пожелания"
                          isOpen={openSections.includes("WISHLIST")}
                          onOpen={() => toggleSection("WISHLIST")}
                          enabled={!hiddenBlocks.includes("WISHLIST")}
                          onToggle={() => toggleExtraBlock("WISHLIST")}
                        />
                        {openSections.includes("WISHLIST") && (
                          <div className="accordion-body wishlist-editor">
                            <div className="wishlist-intro-card">
                              <Gift size={18} />
                              <div>
                                <strong>Вишлист без неловкости</strong>
                                <small>
                                  Добавьте идеи подарков или впечатлений. Гости увидят аккуратные карточки со ссылками, без QR-кодов и просьб о дистанционном переводе.
                                </small>
                              </div>
                            </div>
                            <label className="constructor-field">
                              <span>Текст перед вишлистом</span>
                              <textarea
                                value={wishlistText}
                                maxLength={500}
                                onChange={(event) => setWishlistText(event.target.value)}
                                onBlur={flushPendingEdits}
                              />
                            </label>
                            <div className="no-flowers-setting">
                              <strong>Без цветов</strong>
                              <button
                                className={`switch ${noFlowersEnabled ? "is-on" : ""}`}
                                type="button"
                                role="switch"
                                aria-checked={noFlowersEnabled}
                                onClick={() => setNoFlowersEnabled(!noFlowersEnabled)}
                              >
                                <i />
                              </button>
                            </div>
                            {noFlowersEnabled && (
                              <label className="constructor-field">
                                <span>Текст пожелания без цветов</span>
                                <textarea
                                  value={noFlowersText}
                                  maxLength={700}
                                  onChange={(event) => setNoFlowersText(event.target.value)}
                                  onBlur={flushPendingEdits}
                                />
                              </label>
                            )}
                            {wishlistItems.map((item) => (
                              <div className="wishlist-editor-row" key={item.id}>
                                <Gift size={15} />
                                <select
                                  value={item.type}
                                  aria-label="Тип подарка"
                                  onChange={(event) => {
                                    updateWishlistItem(
                                      item.id,
                                      "type",
                                      event.target.value,
                                    );
                                  }}
                                >
                                  <option value="ITEM">Вещь</option>
                                  <option value="EXPERIENCE">Впечатление</option>
                                </select>
                                <input
                                  value={item.title}
                                  maxLength={100}
                                  aria-label="Название подарка"
                                  placeholder="Название"
                                  onChange={(event) =>
                                    updateWishlistItem(item.id, "title", event.target.value)
                                  }
                                  onBlur={flushPendingEdits}
                                />
                                <input
                                  value={item.url}
                                  maxLength={500}
                                  type="url"
                                  aria-label="Ссылка на подарок"
                                  placeholder="https://..."
                                  onChange={(event) =>
                                    updateWishlistItem(item.id, "url", event.target.value)
                                  }
                                  onBlur={flushPendingEdits}
                                />
                                <button
                                  type="button"
                                  aria-label={`Удалить ${item.title}`}
                                  onClick={() => removeWishlistItem(item.id)}
                                >
                                  <Trash2 size={14} />
                                </button>
                              </div>
                            ))}
                            <button
                              className="add-event-button"
                              type="button"
                              disabled={wishlistItems.length >= 8}
                              onClick={addWishlistItem}
                            >
                              <Plus size={16} /> Добавить подарок
                            </button>
                          </div>
                        )}
                      </div>
                    </DraggableContentBlock>
                  );
                }

                if (block === "COORDINATOR") {
                  return (
                    <DraggableContentBlock
                      block={block}
                      draggedBlock={draggedBlock}
                      key={block}
                      onDragEnd={() => setDraggedBlock(null)}
                      onDragOver={(over) => {
                        if (draggedBlock && draggedBlock !== over) {
                          reorderBlocks(draggedBlock, over);
                        }
                      }}
                      onDragStart={setDraggedBlock}
                    >
                      <div className="content-accordion">
                        <ContentAccordionHeader
                          title="Организатор / координатор"
                          isOpen={openSections.includes("COORDINATOR")}
                          onOpen={() => toggleSection("COORDINATOR")}
                          enabled={!hiddenBlocks.includes("COORDINATOR")}
                          onToggle={() => toggleExtraBlock("COORDINATOR")}
                        />
                        {openSections.includes("COORDINATOR") && (
                          <div className="accordion-body coordinator-editor">
                            <div className="coordinator-photo-editor">
                              {coordinatorPhoto ? (
                                <figure>
                                  <Image
                                    src={coordinatorPhoto}
                                    alt="Фото координатора"
                                    fill
                                    unoptimized
                                  />
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setCoordinatorField(
                                        "coordinatorPhoto",
                                        null,
                                      );
                                    }}
                                  >
                                    <Trash2 size={12} />
                                  </button>
                                </figure>
                              ) : (
                                <label>
                                  <UserRound size={19} />
                                  <span>Добавить фото</span>
                                  <input
                                    type="file"
                                    accept={photoMimeTypes}
                                    disabled={photoBusy}
                                    onChange={(event) => void uploadPhotos("coordinator", event.currentTarget)}
                                  />
                                </label>
                              )}
                            </div>
                            {photoError?.target === "coordinator" && <p role="alert">{photoError.message}</p>}
                            {([
                              ["coordinatorName", "Имя", coordinatorName, 160],
                              ["coordinatorRole", "Должность", coordinatorRole, 160],
                              [
                                "coordinatorTelegram",
                                "Ссылка на Telegram",
                                coordinatorTelegram, 500,
                              ],
                              [
                                "coordinatorWhatsapp",
                                "Ссылка на WhatsApp",
                                coordinatorWhatsapp, 500,
                              ],
                              [
                                "coordinatorPhone",
                                "Номер телефона",
                                coordinatorPhone, 80,
                              ],
                              [
                                "coordinatorMapLink",
                                "Ссылка на карту / маршрут",
                                coordinatorMapLink, 1000,
                              ],
                            ] as const).map(([field, label, value, maxLength]) => (
                              <label className="constructor-field" key={field}>
                                <span>{label}</span>
                                <input
                                  value={value}
                                  maxLength={maxLength}
                                  placeholder={
                                    field === "coordinatorName"
                                      ? "Анна"
                                      : field === "coordinatorRole"
                                        ? "Координатор свадьбы"
                                        : field === "coordinatorPhone"
                                          ? "+7 999 123-45-67"
                                          : "https://..."
                                  }
                                  onChange={(event) =>
                                    setCoordinatorField(field, event.target.value)
                                  }
                                  onBlur={flushPendingEdits}
                                />
                              </label>
                            ))}
                          </div>
                        )}
                      </div>
                    </DraggableContentBlock>
                  );
                }

                if (block === "FAQ") {
                  return (
                    <DraggableContentBlock
                      block={block}
                      draggedBlock={draggedBlock}
                      key={block}
                      onDragEnd={() => setDraggedBlock(null)}
                      onDragOver={(over) => {
                        if (draggedBlock && draggedBlock !== over) {
                          reorderBlocks(draggedBlock, over);
                        }
                      }}
                      onDragStart={setDraggedBlock}
                    >
                      <div className="content-accordion">
                        <ContentAccordionHeader
                          title="Частые вопросы"
                          isOpen={openSections.includes("FAQ")}
                          onOpen={() => toggleSection("FAQ")}
                          enabled={!hiddenBlocks.includes("FAQ")}
                          onToggle={() => toggleExtraBlock("FAQ")}
                        />
                        {openSections.includes("FAQ") && (
                          <div className="accordion-body faq-editor">
                            <p>Добавьте ответы на вопросы, которые гости задают чаще всего.</p>
                            {faqItems.map((item, index) => (
                              <div className="faq-editor-item" key={item.id}>
                                <span>Вопрос {index + 1}</span>
                                <input
                                  value={item.question}
                                  maxLength={240}
                                  placeholder="Можно ли приехать с детьми?"
                                  onChange={(event) =>
                                    updateFaqItem(
                                      item.id,
                                      "question",
                                      event.target.value,
                                    )
                                  }
                                  onBlur={flushPendingEdits}
                                />
                                <textarea
                                  rows={3}
                                  value={item.answer}
                                  maxLength={1000}
                                  placeholder="Напишите короткий и заботливый ответ"
                                  onChange={(event) =>
                                    updateFaqItem(
                                      item.id,
                                      "answer",
                                      event.target.value,
                                    )
                                  }
                                  onBlur={flushPendingEdits}
                                />
                                <button
                                  type="button"
                                  onClick={() => removeFaqItem(item.id)}
                                >
                                  <Trash2 size={14} /> Удалить
                                </button>
                              </div>
                            ))}
                            <button
                              className="add-event-button"
                              type="button"
                              disabled={faqItems.length >= 12}
                              onClick={() => addFaqItem()}
                            >
                              <Plus size={15} /> Добавить вопрос
                            </button>
                          </div>
                        )}
                      </div>
                    </DraggableContentBlock>
                  );
                }

                const contentModule = block as BuilderModule;

                return (
                  <DraggableContentBlock
                    block={block}
                    draggedBlock={draggedBlock}
                    key={block}
                    onDragEnd={() => setDraggedBlock(null)}
                    onDragOver={(over) => {
                      if (draggedBlock && draggedBlock !== over) {
                        reorderBlocks(draggedBlock, over);
                      }
                    }}
                    onDragStart={setDraggedBlock}
                  >
                    <div className="content-accordion">
                  <ContentAccordionHeader
                    title={moduleLabels[contentModule]}
                    isOpen={openSections.includes(contentModule)}
                    onOpen={() => toggleSection(contentModule)}
                    enabled={moduleVisibility[contentModule]}
                    onToggle={() => toggleModule(contentModule)}
                  />

                  {openSections.includes(contentModule) && (
                    <div className="accordion-body">
                      {contentModule === "TIMELINE" && (
                        <div className="timeline-editor">
                          {timelineEvents.map((event) => (
                            <div className="timeline-editor-row" key={event.id}>
                              <input
                                type="time"
                                value={event.time}
                                aria-label="Время события"
                                onChange={(changeEvent) =>
                                  updateTimelineEvent(
                                    event.id,
                                    "time",
                                    changeEvent.target.value,
                                  )
                                }
                              />
                              <input
                                value={event.title}
                                aria-label="Название события"
                                maxLength={240}
                                onChange={(changeEvent) =>
                                  updateTimelineEvent(
                                    event.id,
                                    "title",
                                    changeEvent.target.value,
                                  )
                                }
                              />
                              <button
                                type="button"
                                aria-label={`Удалить ${event.title}`}
                                onClick={() => removeTimelineEvent(event.id)}
                              >
                                <Trash2 size={15} />
                              </button>
                            </div>
                          ))}
                          <button
                            className="add-event-button"
                            type="button"
                            disabled={timelineEvents.length >= 100}
                            onClick={addTimelineEvent}
                          >
                            <Plus size={16} /> Добавить событие
                          </button>
                        </div>
                      )}

                      {contentModule === "DRESS_CODE" && (
                        <div className="palette-editor">
                          <p>Подберите от трех до пяти оттенков для образов гостей</p>
                          <div className="palette-presets">
                            {palettePresets.map((preset) => (
                              <button
                                type="button"
                                key={preset.title}
                                onClick={() => setColorPalette([...preset.colors])}
                              >
                                <span>{preset.title}</span>
                                <i aria-hidden="true">
                                  {preset.colors.map((color) => (
                                    <b
                                      key={color}
                                      style={{ backgroundColor: color }}
                                    />
                                  ))}
                                </i>
                              </button>
                            ))}
                          </div>
                          <div className="palette-color-grid">
                            {colorPalette.map((color, index) => (
                              <label className="min-w-0 w-full" key={`${index}-${color}`}>
                                <div className="relative h-12 w-12">
                                  <input
                                    className="!h-12 !w-12 cursor-pointer rounded-full border border-stone-200 shadow-sm transition-transform active:scale-95"
                                    type="color"
                                    value={color}
                                    aria-label={`Цвет палитры ${index + 1}`}
                                    onInput={(event) =>
                                      setPaletteColor(index, event.currentTarget.value)
                                    }
                                    onBlur={flushPendingEdits}
                                  />
                                  <Check
                                    className="pointer-events-none absolute inset-0 m-auto text-white drop-shadow"
                                    size={18}
                                    strokeWidth={3}
                                  />
                                </div>
                                <span className="w-full truncate text-center text-xs text-stone-500">
                                  {color.toUpperCase()}
                                </span>
                                <button
                                  type="button"
                                  disabled={colorPalette.length <= 3}
                                  aria-label={`Удалить цвет ${index + 1}`}
                                  onClick={() => removePaletteColor(index)}
                                >
                                  <Trash2 size={12} />
                                </button>
                              </label>
                            ))}
                          </div>
                          {colorPalette.length < 5 && (
                            <button
                              className="palette-add"
                              type="button"
                              onClick={() => addPaletteColor()}
                            >
                              <Plus size={14} /> Добавить оттенок
                            </button>
                          )}
                          <div className="dress-moodboard-editor">
                            <div>
                              <strong>Примеры образов</strong>
                              <small>Загрузите до 4 фото, чтобы гостям было проще понять стиль</small>
                            </div>
                            <div className="dress-moodboard-grid">
                              {dressMoodboard.map((photo, index) => (
                                <figure key={`${photo.slice(-16)}-${index}`}>
                                  <Image
                                    src={photo}
                                    alt={`Референс образа ${index + 1}`}
                                    fill
                                    unoptimized
                                  />
                                  <button
                                    type="button"
                                    aria-label={`Удалить референс ${index + 1}`}
                                    disabled={photoBusy}
                                    onClick={() => removeDressMoodboardPhoto(index)}
                                  >
                                    <Trash2 size={12} />
                                  </button>
                                </figure>
                              ))}
                              {dressMoodboard.length < 4 && (
                                <label>
                                  <Images size={18} />
                                  <span>Загрузить примеры</span>
                                  <input
                                    type="file"
                                    multiple
                                    accept={photoMimeTypes}
                                    disabled={photoBusy}
                                    onChange={(event) => void uploadPhotos("dress", event.currentTarget)}
                                  />
                                </label>
                              )}
                            </div>
                            {photoError?.target === "dress" && <p role="alert">{photoError.message}</p>}
                          </div>
                        </div>
                      )}

                      {contentModule === "MAP" && (
                        <div className="venue-editor">
                          <label>
                            <span>Название площадки</span>
                            <input
                              value={venueName}
                              maxLength={160}
                              placeholder="Усадьба «Лесная»"
                              onChange={(event) => setVenueName(event.target.value)}
                              onBlur={flushPendingEdits}
                            />
                          </label>
                          <AddressAutocomplete
                            value={venueAddress}
                            onChange={setVenueAddress}
                            onSelect={(suggestion) => setVenueAddress(suggestion.address, suggestion)}
                            onBlur={flushPendingEdits}
                          />
                          <div className="venue-coordinate-grid">
                            <label>
                              <span>Широта</span>
                              <input
                                type="number"
                                step="any"
                                value={mapLatitude ?? ""}
                                min={-90}
                                max={90}
                                placeholder="55.751244"
                                onChange={(event) =>
                                  setMapCoordinates(
                                    event.target.value
                                      ? Number(event.target.value)
                                      : null,
                                    mapLongitude,
                                  )
                                }
                                onBlur={flushPendingEdits}
                              />
                            </label>
                            <label>
                              <span>Долгота</span>
                              <input
                                type="number"
                                step="any"
                                value={mapLongitude ?? ""}
                                min={-180}
                                max={180}
                                placeholder="37.618423"
                                onChange={(event) =>
                                  setMapCoordinates(
                                    mapLatitude,
                                    event.target.value
                                      ? Number(event.target.value)
                                      : null,
                                  )
                                }
                                onBlur={flushPendingEdits}
                              />
                            </label>
                          </div>
                          <small>
                            Координаты необязательны: без них карта построится по адресу.
                          </small>
                        </div>
                      )}

                      {contentModule === "TRANSFER" && (
                        <div className="transfer-editor">
                          <small>Время и место сбора можно указать позже.</small>
                          <label>
                            <span>Описание трансфера</span>
                            <textarea
                              rows={4}
                              value={transferDescription}
                              maxLength={700}
                              placeholder="Автобус будет ждать гостей..."
                              onChange={(event) =>
                                setTransferDescription(event.target.value)
                              }
                              onBlur={flushPendingEdits}
                            />
                          </label>
                          <div>
                            <label>
                              <span>Время сбора</span>
                              <input
                                type="time"
                                value={transferTime}
                                onChange={(event) =>
                                  setTransferTime(event.target.value)
                                }
                                onBlur={flushPendingEdits}
                              />
                            </label>
                            <label>
                              <span>Место сбора</span>
                              <input
                                value={transferMeetingPoint}
                                maxLength={300}
                                placeholder="Метро, площадь или отель"
                                onChange={(event) =>
                                  setTransferMeetingPoint(event.target.value)
                                }
                                onBlur={flushPendingEdits}
                              />
                            </label>
                          </div>
                        </div>
                      )}

                      {contentModule === "COUNTDOWN" && (
                        <div className="countdown-editor">
                          <label>
                            <span>Заголовок таймера</span>
                            <input
                              value={countdownTitle}
                              maxLength={160}
                              placeholder="До свадьбы осталось"
                              onChange={(event) =>
                                setCountdownTitle(event.target.value)
                              }
                              onBlur={flushPendingEdits}
                            />
                          </label>
                          <div className="countdown-style-picker">
                            {countdownStyles.map((style) => (
                              <button
                                className={
                                  (timerStyle ?? countdownStyle) === style.code
                                    ? "is-selected"
                                    : ""
                                }
                                key={style.code}
                                type="button"
                                onClick={() => setTimerStyle(style.code)}
                              >
                                <i className={`timer-swatch timer-${style.code.toLowerCase()}`}>
                                  08
                                </i>
                                {style.title}
                              </button>
                            ))}
                          </div>
                        </div>
                      )}

                      {contentModule !== "TIMELINE" &&
                        contentModule !== "DRESS_CODE" &&
                        contentModule !== "MAP" &&
                        contentModule !== "TRANSFER" &&
                        contentModule !== "COUNTDOWN" && (
                        <p className="module-helper">
                          Блок включен в структуру приглашения.
                        </p>
                      )}
                    </div>
                  )}
                    </div>
                  </DraggableContentBlock>
                );
                  })}
                </div>
              </>
            )}
          </>
        )}

        {activeTab === "styles" && (
          <>
            <EditorHeading
              eyebrow="Внешний вид"
              title="Настройте характер сайта"
              description="Все данные останутся на месте: меняются только настроение, шрифты и оформление блоков."
            />

            <div className="style-panel-tabs" role="tablist" aria-label="Разделы оформления">
              {([
                ["THEME", "Тема"],
                ["FONTS", "Шрифты"],
                ["MODULES", "Модули"],
                ["CARDS", "Карточки"],
              ] as Array<[StylePanelTab, string]>).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  role="tab"
                  aria-selected={stylePanelTab === id}
                  className={stylePanelTab === id ? "is-active" : ""}
                  onClick={() => setStylePanelTab(id)}
                >
                  {label}
                </button>
              ))}
            </div>

            {stylePanelTab === "THEME" && (
              <div className="style-tab-panel">
                <div className="editor-section-heading">
                  <span>Оформление приглашения</span>
                  <small>Примерьте другой макет. Имена, программа, фото и ответы гостей сохранятся.</small>
                </div>
                <div className={styles.layouts} role="group" aria-label="Макет приглашения">
                  {editorialThemes.map((theme) => (
                    <button
                      type="button"
                      key={theme.code}
                      data-editor-theme={theme.slug}
                      aria-label={theme.name}
                      aria-pressed={currentTheme === theme.code}
                      onClick={() => setCurrentTheme(theme.code)}
                    >
                      <span className={styles.thumbnail} aria-hidden="true">
                        <InvitationCover
                          theme={theme.code}
                          partnerOneName={partnerOneName}
                          partnerTwoName={partnerTwoName}
                          weddingDate={weddingDate}
                          language={language}
                          photo={heroImageDesktop || coverPhoto}
                          mobilePhoto={heroImageMobile}
                          compact
                        />
                      </span>
                      <strong>{theme.name}</strong>
                    </button>
                  ))}
                </div>
                <p className={styles.themeNote}>
                  {selectedLayout?.note ?? "Текущий макет останется без изменений, пока вы не выберете новый."}
                </p>
                {catalogThemes.length > 0 && (
                  <div className="editor-section-heading">
                    <span>Дополнительные палитры</span>
                    <small>Можно сменить цвет и шрифт текущего макета.</small>
                  </div>
                )}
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
            )}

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
                  <span>Типографика</span>
                  <small>Используйте шрифт макета или выберите дополнительный из библиотеки.</small>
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
          <>
            <EditorHeading
              eyebrow="Музыкальное настроение"
              title="Музыка приглашения"
              description="Выберите спокойную композицию из библиотеки или загрузите свой MP3."
            />
            <div className="default-track-list">
              {catalogTracks.map((track) => {
                const selected = musicTrack === track.id;

                return (
                  <article
                    className={selected ? "is-selected" : ""}
                    key={track.id}
                  >
                    <div>
                      <Music2 size={17} />
                      <span>
                        <strong>{track.title}</strong>
                        <small>{track.artist}</small>
                      </span>
                    </div>
                    <audio controls preload="none" src={track.fileUrl} />
                    <button
                      type="button"
                      disabled={musicBusy}
                      onClick={() => { setMusicError(""); setMusicTrack(selected ? null : track); }}
                    >
                      {selected ? <Check size={14} /> : null}
                      {selected ? "Выбрано" : "Выбрать"}
                    </button>
                  </article>
                );
              })}
            </div>
            {catalogLoading && (
              <p className="catalog-message">Загружаем музыкальную библиотеку...</p>
            )}
            {!catalogLoading && catalogTracks.length === 0 && (
              <p className="catalog-message">
                В библиотеке пока нет треков. Администратор может добавить их в панели управления.
              </p>
            )}
            {catalogError && <p className="telegram-error">{catalogError}</p>}
            <div className="music-choice-divider">
              <span>или загрузите свою композицию</span>
            </div>
            <label className="custom-music-upload">
              <Music2 size={23} />
              <span>
                <strong>
                  {customMusicName ||
                    musicTrackTitle ||
                    "Выбрать MP3 с вашего устройства"}
                </strong>
                <small>{musicBusy ? "Сохраняем музыку…" : "MP3 до " + musicLimitMB + " МБ"}</small>
              </span>
              <input
                type="file"
                accept=".mp3,audio/mpeg"
                disabled={musicBusy}
                onChange={(event) => {
                  const file = event.currentTarget.files?.[0];
                  event.currentTarget.value = "";
                  void uploadCustomMusic(file);
                }}
              />
            </label>
            {customMusicDataUrl && (
              <div className="custom-music-preview">
                <audio controls src={customMusicDataUrl} />
                <button
                  type="button"
                  disabled={musicBusy}
                  onClick={() => { setMusicError(""); setCustomMusic(null, null); }}
                >
                  <Trash2 size={14} /> Удалить
                </button>
              </div>
            )}
            {musicError && <p className="telegram-error" role="alert">{musicError}</p>}
            <p className="music-policy-note">
              Гости смогут включить музыку кнопкой в приглашении.
              Загружая файл, вы подтверждаете право на его использование согласно
              Пользовательскому соглашению.
            </p>
          </>
        )}

        {activeTab === "media" && <MediaPanel />}

        {activeTab === "after" && (
          <>
            <EditorHeading
              eyebrow="Версия после события"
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
                  onChange={(event) => void uploadPhotos("after", event.currentTarget)}
                />
                {photoError?.target === "after" && <small role="alert">{photoError.message}</small>}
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
              eyebrow="Crew mode"
              title="Тайминг для команды"
              description="Строгий технический план для ведущего, декораторов, фотографа и площадки."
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
    </aside>
  );
}

function ContentAccordionHeader({
  title,
  isOpen,
  onOpen,
  enabled,
  onToggle,
}: {
  title: string;
  isOpen: boolean;
  onOpen: () => void;
  enabled?: boolean;
  onToggle?: () => void;
}) {
  return (
    <div className="content-accordion-header">
      <button type="button" aria-expanded={isOpen} onClick={onOpen}>
        <ChevronDown className={isOpen ? "is-open" : ""} size={17} />
        <span>{title}</span>
      </button>
      {onToggle && (
        <button
          className={`switch ${enabled ? "is-on" : ""}`}
          type="button"
          role="switch"
          aria-checked={enabled}
          aria-label={title}
          onClick={onToggle}
        >
          <i />
        </button>
      )}
    </div>
  );
}

function EditorHeading({
  eyebrow,
  title,
  description,
}: {
  eyebrow: string;
  title: string;
  description: string;
}) {
  return (
    <header className="editor-heading">
      <span>{eyebrow}</span>
      <h2 className="text-3xl leading-tight tracking-tight sm:text-5xl md:text-6xl lg:text-7xl">{title}</h2>
      <p>{description}</p>
    </header>
  );
}

type AddressSuggestion = {
  address: string;
  latitude: number;
  longitude: number;
  provider: string;
};

function AddressAutocomplete({
  value,
  onChange,
  onSelect,
  onBlur,
}: {
  value: string;
  onChange: (value: string) => void;
  onSelect: (suggestion: AddressSuggestion) => void;
  onBlur: () => void;
}) {
  const [suggestions, setSuggestions] = useState<AddressSuggestion[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isFocused, setIsFocused] = useState(false);

  useEffect(() => {
    if (!isFocused || value.trim().length < 3) {
      return;
    }

    const controller = new AbortController();
    const timeout = window.setTimeout(() => {
      setIsLoading(true);
      fetch(`/api/geocode?q=${encodeURIComponent(value)}`, {
        signal: controller.signal,
      })
        .then(async (response) => {
          if (!response.ok) return { suggestions: [] };
          return (await response.json()) as {
            suggestions: AddressSuggestion[];
          };
        })
        .then((data) => setSuggestions(data.suggestions))
        .catch((error: unknown) => {
          if (!(error instanceof DOMException && error.name === "AbortError")) {
            setSuggestions([]);
          }
        })
        .finally(() => setIsLoading(false));
    }, 350);

    return () => {
      window.clearTimeout(timeout);
      controller.abort();
    };
  }, [isFocused, value]);

  return (
    <label className="address-autocomplete">
      <span>Адрес площадки</span>
      <input
        value={value}
        maxLength={300}
        autoComplete="off"
        placeholder="Начните вводить адрес"
        onFocus={() => setIsFocused(true)}
        onChange={(event) => onChange(event.target.value)}
        onBlur={() => {
          window.setTimeout(() => setIsFocused(false), 120);
          onBlur();
        }}
      />
      {isFocused &&
        value.trim().length >= 3 &&
        (isLoading || suggestions.length > 0) && (
        <div className="address-suggestions">
          {isLoading && <small>Ищем подходящие адреса...</small>}
          {!isLoading &&
            suggestions.map((suggestion) => (
              <button
                type="button"
                key={`${suggestion.latitude}-${suggestion.longitude}`}
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => {
                  onSelect(suggestion);
                  setSuggestions([]);
                  setIsFocused(false);
                }}
              >
                <strong>{suggestion.address}</strong>
                <small>
                  {suggestion.provider === "yandex"
                    ? "Яндекс Карты"
                    : "OpenStreetMap"}
                </small>
              </button>
            ))}
        </div>
      )}
    </label>
  );
}

function DraggableContentBlock({
  block,
  draggedBlock,
  children,
  onDragStart,
  onDragOver,
  onDragEnd,
}: {
  block: ContentBlockCode;
  draggedBlock: ContentBlockCode | null;
  children: React.ReactNode;
  onDragStart: (block: ContentBlockCode) => void;
  onDragOver: (block: ContentBlockCode) => void;
  onDragEnd: () => void;
}) {
  const blockOrder = useWeddingStore((state) => state.blockOrder);
  const reorder = useWeddingStore((state) => state.reorderBlocks);
  const index = blockOrder.indexOf(block);
  const name = block === "WISHLIST" ? "Подарки"
    : block === "COORDINATOR" ? "Координатор"
    : block === "FAQ" ? "Частые вопросы" : moduleLabels[block];
  return (
    <div
      data-form-block={block}
      className={`draggable-content-block ${styles.movable} ${
        draggedBlock === block ? "is-dragging" : ""
      }`}
      draggable
      onDragStart={(event) => {
        event.dataTransfer.effectAllowed = "move";
        event.dataTransfer.setData("text/plain", block);
        onDragStart(block);
      }}
      onDragOver={(event) => {
        event.preventDefault();
        event.dataTransfer.dropEffect = "move";
        onDragOver(block);
      }}
      onDragEnd={onDragEnd}
      onDrop={(event) => {
        event.preventDefault();
        onDragEnd();
      }}
    >
      <div className={styles.arrange}>
        <button
          type="button"
          disabled={index <= 0}
          aria-label={name + ": переместить выше"}
          onClick={() => reorder(block, blockOrder[index - 1])}
        >
          <ArrowUp size={15} />
        </button>
        <span title="Перетащить блок" aria-hidden="true"><GripVertical size={15} /></span>
        <button
          type="button"
          disabled={index >= blockOrder.length - 1}
          aria-label={name + ": переместить ниже"}
          onClick={() => reorder(block, blockOrder[index + 1])}
        >
          <ArrowDown size={15} />
        </button>
      </div>
      {children}
    </div>
  );
}

