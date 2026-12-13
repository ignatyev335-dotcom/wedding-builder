"use client";

import { CoverFocusEditor } from "@/features/studio/cover-focus-editor";
import {
  ArrowLeft, ArrowRight, Check, GripVertical, ImagePlus, Images, LoaderCircle,
  Smartphone, Trash2, Upload,
} from "lucide-react";
import Image from "next/image";
import { useRef, useState } from "react";

import { hasCoverPhoto, isCoverPhoto } from "@/features/constructor/lib/cover-photo";
import { checkPhotoFile, imageToDataUrl, photoMimeTypes } from "@/features/constructor/lib/image-to-data-url";
import { registerEditorMedia } from "@/features/constructor/lib/persist-site-extras";
import { useWeddingStore } from "@/features/constructor/model/wedding-store";
import { editorialThemes, isPhotoTheme } from "@/features/onboarding/lib/editorial-themes";

import s from "./media-controls.module.css";

const GALLERY_LIMIT = 30;
const GALLERY_BUDGET = 3_900_000;

type Target = "cover" | "mobile" | "gallery";

// The native input covers the label, so both a keyboard and a dropped file
// work without a synthetic click, including on mobile Safari.
function FileControl({ target, title, disabled, onPick, prominent = false }: {
  target: Target;
  title: string;
  disabled: boolean;
  onPick: (files: File[]) => void;
  prominent?: boolean;
}) {
  const multiple = target === "gallery";
  const Icon = multiple ? Images : prominent ? ImagePlus : Upload;
  return (
    <label className={prominent ? s.drop : s.pick} data-disabled={disabled}>
      <Icon size={prominent ? 28 : 17} aria-hidden />
      <strong>{title}</strong>
      {prominent && <small>JPG, PNG или WebP · до 25 МБ</small>}
      <input type="file" multiple={multiple} disabled={disabled} accept={photoMimeTypes}
        aria-label={title} data-testid={target + "-photo-input"}
        onChange={(event) => {
          const files = Array.from(event.currentTarget.files ?? []);
          event.currentTarget.value = "";
          if (files.length) onPick(files);
        }} />
    </label>
  );
}

export function MediaPanel() {
  const state = useWeddingStore();
  const {
    siteId, currentTheme, heroImageDesktop, heroImageMobile, coverPhoto, galleryPhotos,
    addGalleryPhotos, removeGalleryPhoto, reorderGalleryPhotos, toggleExtraBlock, hiddenBlocks,
  } = state;
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [dragged, setDragged] = useState<number | null>(null);
  const lock = useRef(false);
  const live = () => useWeddingStore.getState().siteId === siteId;
  const portrait = isPhotoTheme(currentTheme);
  const theme = editorialThemes.find((item) => item.code === currentTheme);
  const hidden = hiddenBlocks?.includes("GALLERY");
  const desktop = [heroImageDesktop, coverPhoto].find(isCoverPhoto) ?? null;
  const mobile = isCoverPhoto(heroImageMobile) && heroImageMobile !== desktop ? heroImageMobile : null;
  const hasPhoto = hasCoverPhoto(state);

  async function change<T>(prepare: () => Promise<T>, apply: (result: T) => void, success: string) {
    if (lock.current || !live()) return;
    lock.current = true;
    setBusy(true);
    setError("");
    setNotice("Обрабатываем фотографии…");
    try {
      await registerEditorMedia(siteId, prepare, (result) => {
        apply(result);
        setNotice("Сохраняем…");
      });
      if (live()) setNotice(success);
    } catch (reason) {
      setNotice("");
      setError(reason instanceof Error ? reason.message : "Не удалось сохранить фотографии.");
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }

  function save(action: () => void, success: string) {
    return change(async () => undefined, action, success);
  }

  function replaceCover(photo: string | null) {
    // Older projects duplicated coverPhoto in both display fields. Clear
    // this fallback so deleting/replacing a cover survives a reload.
    useWeddingStore.setState((current) => {
      const previous = [current.heroImageDesktop, current.coverPhoto].find(isCoverPhoto);
      return {
        heroImageDesktop: photo,
        coverPhoto: null,
        heroImageMobile: isCoverPhoto(current.heroImageMobile) && current.heroImageMobile !== previous
          ? current.heroImageMobile : null,
        coverFocusDesktop: null,
        ...(photo ? { coverLayout: current.coverLayout ?? "AUTO" } : {}),
      };
    });
  }

  function pickCover(file: File, phone = false) {
    void change(() => imageToDataUrl(file, phone ? 1400 : 1920, 3_000_000), photo => {
      if (phone) useWeddingStore.setState(state => ({
        heroImageMobile: photo, coverFocusMobile: null, coverLayout: state.coverLayout ?? "AUTO",
        coverPhoto: state.heroImageDesktop && state.heroImageDesktop !== state.coverPhoto ? null : state.coverPhoto,
      }));
      else replaceCover(photo);
    }, phone ? "Снимок для телефона сохранён." : "Обложка сохранена.");
  }

  function pickGallery(files: File[]) {
    void change(async () => {
      const existing = useWeddingStore.getState().galleryPhotos;
      const room = GALLERY_LIMIT - existing.length;
      if (files.length > room) {
        throw new Error("В галерее до 30 фотографий. Сейчас можно добавить ещё " + room + ".");
      }
      files.forEach(checkPhotoFile);
      const photos: string[] = [];
      const remaining = GALLERY_BUDGET - existing.reduce((sum, photo) => sum + photo.length, 0);
      if (remaining < files.length * 25_000) {
        throw new Error("Галерея уже занимает много места. Удалите один из крупных снимков и повторите.");
      }
      // Decode one file at a time and keep the full changed gallery within
      // the request budget. A failed batch never partially changes the store.
      const limit = Math.floor(remaining / Math.max(room, files.length));
      for (const file of files) {
        if (!live()) throw new Error("Проект изменился. Выберите фотографии заново.");
        setNotice("Обрабатываем фото " + (photos.length + 1) + " из " + files.length + "…");
        photos.push(await imageToDataUrl(file, 1200, Math.max(25_000, limit)));
      }
      return photos;
    }, addGalleryPhotos, "Галерея сохранена.");
  }

  function move(from: number, to: number) {
    if (from === to || from < 0 || to < 0 || to >= galleryPhotos.length) return;
    void save(() => reorderGalleryPhotos(from, to), "Порядок фотографий изменён.");
  }

  return (
    <div className={s.media} data-testid="studio-media" aria-busy={busy}>
      <header className={s.intro}>
        <h2>{portrait ? "Фото на обложке" : "Фотографии"}</h2>
        <p>{!portrait
          ? "В дизайне «" + theme?.name + "» обложка нарисована. Личные снимки можно добавить в галерею."
          : !desktop && mobile
            ? "Сейчас снимок для телефона используется на всех экранах."
            : "Достаточно одного снимка для всех экранов. Выберите кадр, где вы близко друг к другу и лица не у края."}</p>
      </header>

      {portrait ? (
        <section className={s.lead} aria-label="Обложка приглашения">
          <CoverFocusEditor/>
          <div className={s.row}>
            <FileControl target="cover" prominent={!desktop} disabled={busy}
              title={desktop ? (mobile ? "Заменить основное фото" : "Заменить фото") : "Загрузить фото обложки"}
              onPick={([file]) => pickCover(file)} />
            {desktop && (
              <button type="button" className={s.clear} disabled={busy} aria-label="Удалить основное фото"
                onClick={() => void save(() => replaceCover(null), "Основной снимок удалён.")}>
                <Trash2 size={17} aria-hidden /> Удалить
              </button>
            )}
          </div>
          <div className={s.phone}>
            <div className={s.phoneCaption}>
              <Smartphone size={19} aria-hidden />
              <div>
                <h3>Отдельный кадр для телефона</h3>
                <p>{mobile ? "На телефоне будет этот снимок." : "Необязательно. Подойдёт вертикальное фото 4:5."}</p>
              </div>
            </div>
            {mobile && <div className={s.mobilePhoto} data-testid="mobile-photo-preview">
              <Image src={mobile} alt="Фото для мобильной обложки" fill unoptimized />
            </div>}
            <div className={s.row}>
              <FileControl target="mobile" disabled={busy} title={mobile ? "Заменить кадр" : "Добавить фото для телефона"}
                onPick={([file]) => pickCover(file, true)} />
              {mobile && (
                <button type="button" className={s.clear} disabled={busy} aria-label="Удалить фото для телефона"
                  onClick={() => void save(() => useWeddingStore.setState(state => ({
                    heroImageMobile: null,
                    coverFocusMobile: null,
                    // The oldest editor used coverPhoto for the phone when a separate desktop image existed.
                    coverPhoto: state.heroImageDesktop && state.heroImageDesktop !== state.coverPhoto ? null : state.coverPhoto,
                  })), "Отдельный кадр удалён.")}>
                  <Trash2 size={17} aria-hidden /> Удалить
                </button>
              )}
            </div>
          </div>
          {!hasPhoto && <p className={s.guide}>Для публикации новой обложки нужен ваш снимок. Без фото можно выбрать «План сада» или «Фарфор» в разделе «Дизайн».</p>}
        </section>
      ) : hasPhoto && (
        <div className={s.held}>
          <p>Фото прошлой обложки осталось в черновике. На этой обложке его не будет.</p>
          <button type="button" className={s.clear} disabled={busy}
            onClick={() => void save(() => useWeddingStore.setState({
              heroImageDesktop: null, heroImageMobile: null, coverPhoto: null,
              coverFocusDesktop: null, coverFocusMobile: null,
            }), "Снимки прошлой обложки удалены.")}>
            <Trash2 size={17} aria-hidden /> Удалить фото обложки
          </button>
        </div>
      )}

      <div className={s.feedback} role="status" aria-live="polite">
        {notice && <>{busy ? <LoaderCircle className="spin" size={16} aria-hidden /> : <Check size={16} aria-hidden />}{notice}</>}
      </div>
      {error && <p className={s.error} data-media-error role="alert">{error}</p>}

      <section className={s.album} aria-label="Галерея">
        <div className={s.albumTitle}>
          <h2>Галерея</h2><span>{galleryPhotos.length} из {GALLERY_LIMIT}</span>
        </div>
        {hidden ? (
          <div className={s.held}>
            <p>Сейчас галерея скрыта от гостей.</p>
            <button type="button" disabled={busy} className={s.clear}
              onClick={() => void save(() => toggleExtraBlock("GALLERY"), "Галерея включена.")}>
              Показывать галерею
            </button>
          </div>
        ) : <p>{galleryPhotos.length > 1
          ? "Меняйте порядок стрелками или перетаскивайте кадры."
          : "Добавьте фотографии, которые хотите показать гостям."}</p>}

        {galleryPhotos.length < GALLERY_LIMIT && (
          <FileControl target="gallery" title="Добавить фото в галерею" disabled={busy} onPick={pickGallery} />
        )}

        {galleryPhotos.length > 0 && (
          <ol className={s.grid}>
            {galleryPhotos.map((photo, index) => (
              <li key={photo.slice(-28) + "-" + index} draggable={!busy} data-dragging={dragged === index}
                onDragStart={(event) => {
                  event.dataTransfer.effectAllowed = "move";
                  event.dataTransfer.setData("text/plain", String(index));
                  setDragged(index);
                }}
                onDragOver={(event) => {
                  event.preventDefault();
                  event.dataTransfer.dropEffect = "move";
                }}
                onDrop={(event) => {
                  event.preventDefault();
                  if (dragged !== null) move(dragged, index);
                  setDragged(null);
                }}
                onDragEnd={() => setDragged(null)}>
                <div className={s.thumbnail}>
                  <Image src={photo} alt={"Снимок " + (index + 1)} draggable={false} fill unoptimized />
                  <span aria-hidden><GripVertical size={13} />{index + 1}</span>
                  <button type="button" disabled={busy} aria-label={"Удалить фото " + (index + 1)}
                    onClick={() => void save(() => removeGalleryPhoto(index), "Снимок удалён из галереи.")}>
                    <Trash2 size={17} aria-hidden />
                  </button>
                </div>
                {galleryPhotos.length > 1 && (
                  <div className={s.order}>
                    <button type="button" data-gallery-move="prev" aria-label={"Переместить фото " + (index + 1) + " назад"}
                      disabled={busy || index === 0} onClick={() => move(index, index - 1)}>
                      <ArrowLeft size={18} aria-hidden />
                    </button>
                    <button type="button" data-gallery-move="next" aria-label={"Переместить фото " + (index + 1) + " вперёд"}
                      disabled={busy || index === galleryPhotos.length - 1} onClick={() => move(index, index + 1)}>
                      <ArrowRight size={18} aria-hidden />
                    </button>
                  </div>
                )}
                {portrait && isCoverPhoto(photo) && photo !== desktop && (
                  <button type="button" className={s.useCover} disabled={busy}
                    aria-label={"Сделать фото " + (index + 1) + " обложкой"}
                    onClick={() => void save(() => replaceCover(photo), "Обложка сохранена.")}>
                    На обложку
                  </button>
                )}
              </li>
            ))}
          </ol>
        )}
      </section>
    </div>
  );
}
