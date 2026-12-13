"use client";

import {
  ArrowLeft,
  ArrowRight,
  GripVertical,
  ImagePlus,
  Images,
  LoaderCircle,
  Sparkles,
  Trash2,
  Upload,
} from "lucide-react";
import Image from "next/image";
import { useState } from "react";

import { imageToDataUrl } from "@/features/constructor/lib/image-to-data-url";
import { persistSiteExtras } from "@/features/constructor/lib/persist-site-extras";
import { useWeddingStore } from "@/features/constructor/model/wedding-store";

import styles from "./media-controls.module.css";

const GALLERY_LIMIT = 30;

const stockLooks = [
  {
    id: "sage",
    title: "Шалфей и молоко",
    desktop: svgPreset("#eef4ea", "#ccd8c6", "SAGE"),
    mobile: svgPreset("#eef4ea", "#dfe8db", "VOWLY"),
  },
  {
    id: "pearl",
    title: "Жемчужный свет",
    desktop: svgPreset("#f7f2ea", "#e3d8c8", "PEARL"),
    mobile: svgPreset("#fbf6ef", "#e9ddd0", "VOWLY"),
  },
  {
    id: "evening",
    title: "Вечернее золото",
    desktop: svgPreset("#1f1b18", "#8c744c", "GOLD"),
    mobile: svgPreset("#231f1b", "#b89a63", "VOWLY"),
  },
];

export function MediaPanel() {
  const {
    siteId,
    heroImageDesktop,
    heroImageMobile,
    galleryPhotos,
    setHeroImageDesktop,
    setHeroImageMobile,
    addGalleryPhotos,
    removeGalleryPhoto,
    reorderGalleryPhotos,
  } = useWeddingStore();
  const [useStock, setUseStock] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState("");
  const [draggedPhoto, setDraggedPhoto] = useState<number | null>(null);

  const currentProject = () => useWeddingStore.getState().siteId === siteId;
  const save = async (action: () => void | Promise<void>) => {
    if (isSaving || !currentProject()) return;
    setIsSaving(true);
    setError("");
    try {
      await action();
      if (currentProject()) await persistSiteExtras();
    } catch (saveError) {
      setError(
        saveError instanceof Error
          ? saveError.message
          : "Не удалось сохранить фотографии.",
      );
    } finally {
      setIsSaving(false);
    }
  };

  const uploadCover = async (
    file: File | undefined,
    target: "desktop" | "mobile",
  ) => {
    if (!file) return;
    await save(async () => {
      const photo = await imageToDataUrl(file, target === "desktop" ? 1800 : 1100);
      if (!currentProject()) return;
      if (target === "desktop") setHeroImageDesktop(photo);
      else setHeroImageMobile(photo);
    });
  };

  const uploadGallery = async (files: FileList | null) => {
    const available = GALLERY_LIMIT - galleryPhotos.length;
    if (!files?.length || available <= 0) return;
    const selected = Array.from(files).slice(0, available);
    await save(async () => {
      const photos: string[] = [];
      // Decode one full-resolution photograph at a time on phones.
      for (const file of selected) {
        if (!currentProject()) return;
        photos.push(await imageToDataUrl(file, 1200));
      }
      if (currentProject()) addGalleryPhotos(photos);
    });
  };

  const pickPhotos = (input: HTMLInputElement) => {
    void uploadGallery(input.files);
    input.value = "";
  };

  const dropPhoto = async (overIndex: number) => {
    if (draggedPhoto === null || draggedPhoto === overIndex) {
      setDraggedPhoto(null);
      return;
    }

    await save(() => reorderGalleryPhotos(draggedPhoto, overIndex));
    setDraggedPhoto(null);
  };

  const applyStockLook = async (look: (typeof stockLooks)[number]) => {
    await save(() => {
      setHeroImageDesktop(look.desktop);
      setHeroImageMobile(look.mobile);
    });
  };

  return (
    <>
      <header className="media-heading">
        <span>Медиа</span>
        <h2>Фото и визуальная основа</h2>
        <p>
          Загрузите свои обложки и Love Story или выберите лаконичную заготовку,
          если пока не хотите использовать личные фотографии.
        </p>
      </header>

      {error && <p className={styles.error} data-media-error role="alert">{error}</p>}

      <section className="media-stock-toggle">
        <div>
          <strong>Не использовать свои фото</strong>
          <small>
            Скроем загрузку обложек и покажем готовые спокойные варианты.
          </small>
        </div>
        <button
          className={`switch ${useStock ? "is-on" : ""}`}
          type="button"
          role="switch"
          aria-label="Не использовать свои фото"
          aria-checked={useStock}
          disabled={isSaving}
          onClick={() => setUseStock((value) => !value)}
        >
          <i />
        </button>
      </section>

      {useStock ? (
        <section className="media-section">
          <div className="media-section-title">
            <Sparkles size={18} />
            <div>
              <strong>Галерея заготовок</strong>
              <small>
                Выберите одну палитру для обеих обложек.
              </small>
            </div>
          </div>
          <div className="stock-look-grid">
            {stockLooks.map((look) => (
              <button
                type="button"
                key={look.id}
                disabled={isSaving}
                onClick={() => void applyStockLook(look)}
              >
                <Image src={look.mobile} alt={look.title} fill unoptimized />
                <span>{look.title}</span>
              </button>
            ))}
          </div>
        </section>
      ) : (
        <>
          <section className="media-section">
            <div className="media-section-title">
              <ImagePlus size={18} />
              <div>
                <strong>Главные обложки</strong>
                <small>
                  Два кадра помогают сохранить композицию на компьютере и
                  телефоне.
                </small>
              </div>
            </div>
            <div className="hero-upload-grid">
              <HeroUpload
                image={heroImageDesktop}
                title="Для компьютера"
                hint="Горизонтальный кадр, рекомендуем 16:9"
                disabled={isSaving}
                onRemove={() => void save(() => setHeroImageDesktop(null))}
                onUpload={(file) => void uploadCover(file, "desktop")}
              />
              <HeroUpload
                image={heroImageMobile}
                title="Для телефона"
                hint="Вертикальный кадр, рекомендуем 4:5"
                mobile
                disabled={isSaving}
                onRemove={() => void save(() => setHeroImageMobile(null))}
                onUpload={(file) => void uploadCover(file, "mobile")}
              />
            </div>
          </section>

          <section className="media-section">
            <div className="media-section-title">
              <Images size={18} />
              <div>
                <strong>Галерея Love Story</strong>
                <small>
                  {galleryPhotos.length} из {GALLERY_LIMIT}. Для смены порядка
                  используйте стрелки или перетащите фото.
                </small>
              </div>
            </div>

            <label className="gallery-bulk-upload">
              <Upload size={17} />
              <span>
                <strong>Выбрать несколько фотографий</strong>
                <small>Можно загрузить всю серию одним действием</small>
              </span>
              <input
                type="file"
                multiple
                disabled={isSaving || galleryPhotos.length >= GALLERY_LIMIT}
                accept="image/jpeg,image/png,image/webp"
                onChange={(event) => pickPhotos(event.currentTarget)}
              />
            </label>

            <div className={"gallery-upload-grid " + styles.grid}>
              {galleryPhotos.map((photo, index) => (
                <div
                  className={draggedPhoto === index ? "is-dragging" : ""}
                  draggable={!isSaving}
                  key={`${photo.slice(-20)}-${index}`}
                  onDragStart={(event) => {
                    event.dataTransfer.effectAllowed = "move";
                    setDraggedPhoto(index);
                  }}
                  onDragOver={(event) => {
                    event.preventDefault();
                    event.dataTransfer.dropEffect = "move";
                  }}
                  onDrop={(event) => {
                    event.preventDefault();
                    void dropPhoto(index);
                  }}
                  onDragEnd={() => setDraggedPhoto(null)}
                >
                  <Image src={photo} alt={`Love Story ${index + 1}`} fill unoptimized />
                  <span className="gallery-drag-handle" aria-hidden="true">
                    <GripVertical size={13} />
                    {index + 1}
                  </span>
                  <button
                    type="button"
                    aria-label={`Удалить фото ${index + 1}`}
                    disabled={isSaving}
                    onClick={() => void save(() => removeGalleryPhoto(index))}
                  >
                    <Trash2 size={13} />
                  </button>
                  {galleryPhotos.length > 1 && (
                    <div className={styles.order}>
                      <button
                        type="button"
                        data-gallery-move="prev"
                        aria-label={`Переместить фото ${index + 1} назад`}
                        disabled={isSaving || index === 0}
                        onClick={() => void save(() => reorderGalleryPhotos(index, index - 1))}
                      >
                        <ArrowLeft size={17} />
                      </button>
                      <button
                        type="button"
                        data-gallery-move="next"
                        aria-label={`Переместить фото ${index + 1} вперёд`}
                        disabled={isSaving || index === galleryPhotos.length - 1}
                        onClick={() => void save(() => reorderGalleryPhotos(index, index + 1))}
                      >
                        <ArrowRight size={17} />
                      </button>
                    </div>
                  )}
                </div>
              ))}
              {galleryPhotos.length < GALLERY_LIMIT && (
                <label className="gallery-add">
                  <ImagePlus size={19} />
                  <span>Добавить</span>
                  <input
                    type="file"
                    multiple
                    disabled={isSaving}
                    accept="image/jpeg,image/png,image/webp"
                    onChange={(event) => pickPhotos(event.currentTarget)}
                  />
                </label>
              )}
            </div>
          </section>
        </>
      )}

      {isSaving && (
        <p className="media-status">
          <LoaderCircle className="spin" size={14} /> Сохраняем...
        </p>
      )}
    </>
  );
}

function HeroUpload({
  image,
  title,
  hint,
  mobile = false,
  disabled,
  onUpload,
  onRemove,
}: {
  image: string | null;
  title: string;
  hint: string;
  mobile?: boolean;
  disabled: boolean;
  onUpload: (file?: File) => void;
  onRemove: () => void;
}) {
  return (
    <div className="hero-upload-card">
      <div>
        <strong>{title}</strong>
        <small>{hint}</small>
      </div>
      {image ? (
        <div className={`cover-upload-preview ${mobile ? "is-mobile" : ""}`}>
          <Image src={image} alt={title} fill unoptimized />
          <button type="button" disabled={disabled} onClick={onRemove}>
            <Trash2 size={15} /> Удалить
          </button>
        </div>
      ) : (
        <label className={`media-dropzone ${mobile ? "is-mobile" : ""}`}>
          <Upload size={21} />
          <strong>Загрузить фото</strong>
          <small>JPG, PNG или WebP</small>
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            disabled={disabled}
            onChange={(event) => {
              onUpload(event.currentTarget.files?.[0]);
              event.currentTarget.value = "";
            }}
          />
        </label>
      )}
    </div>
  );
}

function svgPreset(background: string, accent: string, label: string) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="1600" viewBox="0 0 1200 1600"><defs><radialGradient id="g" cx="30%" cy="15%" r="80%"><stop offset="0" stop-color="${accent}"/><stop offset="0.42" stop-color="${background}"/><stop offset="1" stop-color="#fffaf2"/></radialGradient></defs><rect width="1200" height="1600" fill="url(#g)"/><circle cx="970" cy="240" r="180" fill="${accent}" opacity=".18"/><circle cx="220" cy="1320" r="250" fill="#ffffff" opacity=".32"/><text x="600" y="820" fill="#2d2a26" font-family="Georgia" font-size="72" text-anchor="middle" letter-spacing="12">${label}</text></svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}
