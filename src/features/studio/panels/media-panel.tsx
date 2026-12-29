"use client";

import { designPreset } from "@/invitations/presets";
import { StripEditor } from "@/features/constructor/ui/strip-editor";
import { isBook } from "@/invitations/russian-book/settings";

import { useStudioCoverDevice } from "../studio-cover-device";
import { studioScrollPort, touchDocumentQuery } from "../studio-scroll-port";
import { CasketCropEditor, CoverCropEditor } from "../cover-crop-editor";
import { CoverFocusEditor } from "../cover-focus-editor";
import {
  ArrowLeft, ArrowRight, Check, GripVertical, ImagePlus, Images, LoaderCircle,
  Smartphone, Trash2, Upload,
} from "lucide-react";
import Image from "next/image";
import { useContext, useRef, useState } from "react";
import { GalleryEditor } from "@/invitations/gallery-frame";
import { GalleryFraming } from "../gallery-framing";

import { hasCoverPhoto, isCoverPhoto } from "@/features/constructor/lib/cover-photo";
import { checkPhotoFile, imageToDataUrl, photoMimeTypes } from "@/features/constructor/lib/image-to-data-url";
import { centeredCrop } from "@/features/constructor/lib/photo-composer";
import { tieredDesignPolicy } from "@/entities/wedding/model";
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
  const Icon = multiple ? Images : prominent ? ImagePlus : target === "mobile" ? Smartphone : Upload;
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

type MediaScope = "all" | "cover" | "gallery";

export function MediaPanel({ scope = "all" }: { scope?: MediaScope }) {
  const state = useWeddingStore();
  const albumName = isBook(state) ? "Семейный альбом" : "Love Story";
  const editor = useContext(GalleryEditor);
  const selectedPhoto = state.galleryPhotos[editor?.selection.index ?? 0];
  const {
    siteId, currentTheme, heroImageDesktop, heroImageMobile, coverPhoto, galleryPhotos,
    addGalleryPhotos, removeGalleryPhoto, reorderGalleryPhotos, toggleExtraBlock, hiddenBlocks,
  } = state;
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [dragged, setDragged] = useState<number | null>(null);
  const { device, setDevice } = useStudioCoverDevice();
  const [phone, setPhone] = useState(false);
  const lock = useRef(false);
  const coverPanel = useRef<HTMLElement>(null);
  const live = () => useWeddingStore.getState().siteId === siteId;
  const composer = currentTheme === "EDITORIAL" ? state.photoComposer : undefined;
  const sharedCover = currentTheme === "EDITORIAL" && state.designPolicy === tieredDesignPolicy;
  const portrait = isPhotoTheme(currentTheme);
  const theme = editorialThemes.find((item) => item.code === currentTheme);
  const hidden = hiddenBlocks?.includes("GALLERY");
  const desktop = [heroImageDesktop, coverPhoto].find(isCoverPhoto) ?? null;
  const mobile = isCoverPhoto(heroImageMobile) && heroImageMobile !== desktop ? heroImageMobile : null;
  const hasPhoto = hasCoverPhoto(state);
  const useMobile = Boolean(mobile && (!desktop || (currentTheme === "FIREBIRD" ? device === "mobile" : phone)));
  const showCover = scope !== "gallery";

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
    setPhone(false);
    // Older projects duplicated coverPhoto in both display fields. Clear
    // this fallback so deleting/replacing a cover survives a reload.
    useWeddingStore.setState((current) => {
      const previous = [current.heroImageDesktop, current.coverPhoto].find(isCoverPhoto);
      const alternate = isCoverPhoto(current.heroImageMobile) && current.heroImageMobile !== previous
        ? current.heroImageMobile : null;
      const framing = current.photoComposer;
      return {
        ...(framing && { photoComposer: { ...framing,
          ...(framing.stripCrops && { stripCrops: [centeredCrop, ...framing.stripCrops.slice(1)] }),
          cropDesktop: photo || alternate ? centeredCrop : undefined,
          cropMobile: alternate ? framing.cropMobile ?? centeredCrop : photo ? centeredCrop : undefined,
        }}),
        heroImageDesktop: photo,
        coverPhoto: null,
        heroImageMobile: alternate,
        coverFocusDesktop: null, casketCrop: undefined,
        ...(photo ? { coverLayout: current.coverLayout ?? "AUTO" } : {}),
      };
    });
  }

  function pickCover(file: File, phone = false) {
    void change(() => imageToDataUrl(file, phone ? 1400 : 1920, 3_000_000), photo => {
      setPhone(phone);
      if (currentTheme === "FIREBIRD" && (phone || mobile)) setDevice(phone ? "mobile" : "desktop");
      if (phone) useWeddingStore.setState(state => {
        return {
          ...(state.photoComposer && { photoComposer: { ...state.photoComposer,
            cropDesktop: isCoverPhoto(state.heroImageDesktop) || isCoverPhoto(state.coverPhoto)
              ? state.photoComposer.cropDesktop : centeredCrop,
            cropMobile: centeredCrop,
          }}),
          heroImageMobile: photo, coverFocusMobile: null, casketMobileCrop: undefined, coverLayout: state.coverLayout ?? "AUTO",
          coverPhoto: state.heroImageDesktop && state.heroImageDesktop !== state.coverPhoto ? null : state.coverPhoto,
        };
      });
      else replaceCover(photo);
      if (window.matchMedia(touchDocumentQuery).matches) requestAnimationFrame(() => {
        const frame = coverPanel.current?.querySelector<HTMLElement>("[data-cover-crop-frame]");
        const area = frame?.closest<HTMLElement>("[data-studio-page]");
        if (!frame || !area) return;
        const port = studioScrollPort(area);
        const box = frame.getBoundingClientRect();
        const space = port.bottom - port.top;
        if (box.bottom > port.bottom || box.top < port.top) {
          port.move(port.position + box.top - port.top - Math.max(0, (space - box.height) / 2));
        }
      });
    }, phone ? "Снимок для телефона сохранён." : "Обложка сохранена.");
  }

  function removeCover() {
    if (!useMobile) return save(() => replaceCover(null), "Основной снимок удалён.");
    return save(() => {
      setPhone(false);
      useWeddingStore.setState(state => {
        return {
          ...(state.photoComposer && { photoComposer: { ...state.photoComposer,
            cropMobile: [state.heroImageDesktop, state.coverPhoto].some(isCoverPhoto) ? centeredCrop : undefined,
            cropDesktop: [state.heroImageDesktop, state.coverPhoto].some(isCoverPhoto) ? state.photoComposer.cropDesktop : undefined,
          }}),
          heroImageMobile: null,
          coverFocusMobile: null, casketMobileCrop: undefined,
          // An older editor used coverPhoto for a second, mobile-only frame.
          coverPhoto: state.heroImageDesktop && state.heroImageDesktop !== state.coverPhoto ? null : state.coverPhoto,
        };
      });
    }, "Снимок для телефона удалён.");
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
    }, photos => {
      editor?.select({index: galleryPhotos.length});
      addGalleryPhotos(photos);
    }, "Галерея сохранена.");
  }

  function move(from: number, to: number) {
    if (from === to || from < 0 || to < 0 || to >= galleryPhotos.length) return;
    void save(() => reorderGalleryPhotos(from, to), "Порядок фотографий изменён.");
  }

  return (
    <div className={s.media} data-testid="studio-media" data-media-scope={scope} aria-busy={busy}>
      {showCover && portrait && designPreset(composer?.edition).coverLimit > 1 ?
        <StripEditor busy={busy} change={change} device={device} setDevice={setDevice}/> : showCover && portrait && (
        <section ref={coverPanel} className={s.lead} aria-label="Обложка приглашения">
          {(scope === "all" || !desktop) && (
            <header className={s.intro}>
              {scope === "all" && <h2>Фото на обложке</h2>}
              {!hasPhoto && <p>{composer?.edition === "TEREM" ? "Добавьте портрет или оставьте ваши имена в резном окне."
                : composer?.edition === "SCARF" ? "Добавьте фото или оставьте на алом платке только ваши имена."
                : composer?.edition === "EMBOSS" ? "Добавьте портрет в овальную раму или оставьте монограмму с вашими инициалами."
                : composer?.edition === "PARTY" ? "Добавьте снимок в белую рамку или оставьте обложку с шарами и кольцами."
                : composer?.edition === "IRIS" ? "Добавьте фото в витражную рамку или оставьте обложку с оранжереей."
                : composer?.edition === "RECORD" ? "Добавьте крупное фото. Без него на обложке будут ваши имена и пластинка с кольцами."
                : composer?.edition === "VOLGA" ? "На компьютере имена появятся слева. Для лиц оставьте правую часть кадра."
                : composer?.edition === "LILAC" ? "Добавьте фото или оставьте ваши имена под букетом сирени." : composer?.edition === "HYDRANGEA" ? "Добавьте фото в обрамлении гортензий или оставьте обложку с вашими инициалами." : composer?.edition === "BLUE" ? "Без фото на обложке будут ваши имена над вечерней рекой." : composer?.edition === "RIVIERA" ? "Добавьте снимок в арку или оставьте обложку с видом на море." : composer?.edition === "SWEET" ? "Добавьте фото с атласной лентой по краю или оставьте обложку с вишнёвым тортом." : composer?.edition === "VINYL" ? "Добавьте фото на конверт пластинки или оставьте обложку с винилом." : composer?.edition === "SVET" ? "Без фотографии на обложке будут ваши имена и залитая солнцем лестница." : composer?.edition === "WIND" ? "Фото необязательно. Без него останутся ваши имена на синем фоне с белой тканью." : sharedCover
                ? "Одного фото хватит для телефона и компьютера."
                : currentTheme === "VILLA_TOSCANA" ? "Фото необязательно. Без снимка в арке останется тосканский пейзаж."
                : currentTheme === "WHISPER" ? "Без снимка на обложке останется льняная бумага."
                : "Выберите фото для публикации. Один снимок подойдёт для всех экранов."}</p>}
              {!desktop && mobile && <p>Пока снимок для телефона показывается на всех экранах.</p>}
            </header>
          )}

          {composer && (composer.edition === "FLASH" || composer.edition === "PARTY" || composer.edition === "OPERA") &&
            <div className={s.tone} role="group" aria-label="Обработка фотографий">
              <span>{composer.edition === "PARTY" ? "Фото обложки" : "Фотографии"}</span>
              <div>{[false, true].map(colorPhotos =>
                <button key={String(colorPhotos)} type="button" disabled={busy}
                  aria-pressed={!!composer.colorPhotos === colorPhotos}
                  onClick={() => state.setPhotoComposer({...composer, colorPhotos})}>
                  {colorPhotos ? "Цвет" : "Ч/Б"}
                </button>)}</div>
            </div>}
          {currentTheme === "FIREBIRD" ? <CasketCropEditor desktop={desktop} mobile={mobile} disabled={busy} device={device} setDevice={setDevice}/>
            : composer ? <CoverCropEditor desktop={desktop} mobile={mobile} values={composer} disabled={busy}
            onChange={(device, point) => {
              if (lock.current || !live()) return;
              useWeddingStore.setState(current => {
                if (!current.photoComposer) return current;
                return { photoComposer: { ...current.photoComposer,
                  [device === "mobile" ? "cropMobile" : "cropDesktop"]: point,
                }};
              });
            }} /> : (
            <CoverFocusEditor desktop={desktop} mobile={mobile} useMobile={useMobile} onSelect={setPhone} />
          )}
          {composer && desktop && mobile && <div className={s.row} role="group" aria-label="Какой файл заменить или удалить">
            <button type="button" className={s.source} aria-pressed={!useMobile} onClick={() => setPhone(false)}>Основной файл</button>
            <button type="button" className={s.source} aria-pressed={useMobile} onClick={() => setPhone(true)}>Файл телефона</button>
          </div>}

          <div className={s.row}>
            <FileControl target={useMobile ? "mobile" : "cover"} prominent={!hasPhoto} disabled={busy}
              title={hasPhoto ? "Заменить фото" : "Загрузить фото обложки"}
              onPick={([file]) => pickCover(file, useMobile)} />
            {hasPhoto && (
              <button type="button" className={s.clear} disabled={busy}
                aria-label={useMobile ? "Удалить фото для телефона" : "Удалить основное фото"}
                onClick={() => void removeCover()}>
                <Trash2 size={17} aria-hidden /> Удалить
              </button>
            )}
          </div>

          {/* Only offer the missing source. When both exist, replacement and
              removal belong to the same photo as the focus rectangle. */}
          {(!sharedCover || mobile) && (!mobile || !desktop) && <div className={s.secondary}>
            <FileControl target={mobile ? "cover" : "mobile"} disabled={busy}
              title={mobile ? "Добавить основное фото" : "Добавить фото для телефона"}
              onPick={([file]) => pickCover(file, !mobile)} />
            <p>{mobile ? "Для большого экрана подойдёт горизонтальный кадр."
              : "Необязательно. Для телефона можно выбрать отдельный вертикальный кадр."}</p>
          </div>}
        </section>
      )}
      {showCover && !portrait && hasPhoto && (
        <div className={s.held}>
          <p>В шаблоне «{theme?.name}» вместо фото иллюстрация. Снимки обложки сохранены в черновике.</p>
          <button type="button" className={s.clear} disabled={busy}
            onClick={() => void save(() => useWeddingStore.setState((state) => ({
              heroImageDesktop: null, heroImageMobile: null, coverPhoto: null,
              coverFocusDesktop: null, casketCrop: undefined, coverFocusMobile: null, casketMobileCrop: undefined,
              ...(state.photoComposer && { photoComposer: { ...state.photoComposer, cropMobile: undefined, cropDesktop: undefined } }),
            })), "Снимки прошлой обложки удалены.")}>
            <Trash2 size={17} aria-hidden /> Удалить фото обложки
          </button>
        </div>
      )}
      {scope === "cover" && !portrait && !hasPhoto && (
        <p className={s.held}>На обложке «{theme?.name}» уже есть иллюстрация. Для своего фото выберите шаблон «Вдвоём».</p>
      )}

      <div className={s.feedback} role="status" aria-live="polite">
        {notice && <>{busy ? <LoaderCircle className="spin" size={16} aria-hidden /> : <Check size={16} aria-hidden />}{notice}</>}
      </div>
      {error && <p className={s.error} data-media-error role="alert">{error}</p>}

      {scope !== "cover" && <section className={s.album} aria-label={albumName}>
        <div className={s.albumTitle}>
          <h2>{albumName}</h2><span>{galleryPhotos.length} из {GALLERY_LIMIT}</span>
        </div>
        {hidden ? (
          <div className={s.held}>
            <p>Сейчас галерея скрыта от гостей.</p>
            <button type="button" disabled={busy} className={s.clear}
              onClick={() => void save(() => toggleExtraBlock("GALLERY"), "Галерея включена.")}>
              Показывать {isBook(state) ? "альбом" : albumName}
            </button>
          </div>
        ) : editor && galleryPhotos.length ? null : <p>{galleryPhotos.length > 1
          ? "Меняйте порядок стрелками или перетаскивайте кадры."
          : scope === "all" && !portrait && !hasPhoto
            ? "В шаблоне «" + theme?.name + "» на обложке иллюстрация. Фотографии можно показать в галерее."
            : "Выберите любимые кадры. Порядок фотографий можно изменить в любой момент."}</p>}

        {galleryPhotos.length < GALLERY_LIMIT && (
          <FileControl target="gallery" title={isBook(state) ? "Добавить фото в альбом" : "Добавить фото в Love Story"} disabled={busy} onPick={pickGallery} />
        )}

        {galleryPhotos.length > 0 && (editor ? <GalleryFraming busy={busy} move={move}
          remove={i=>void save(()=>removeGalleryPhoto(i), "Снимок удалён из галереи.")}
          cover={portrait && isCoverPhoto(selectedPhoto) && selectedPhoto !== desktop
            ? i=>void save(()=>replaceCover(galleryPhotos[i]), "Обложка сохранена.") : undefined}
        /> :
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
      </section>}
    </div>
  );
}
