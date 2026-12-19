"use client";

import { ChevronLeft, ChevronRight, X } from "lucide-react";
import Image from "next/image";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import type { CountdownStyleCode, LanguageCode } from "@/entities/wedding/model";
import { ceremonyStart } from "./theme/invitation-time";
import { CountdownArt } from "./theme/countdown-art";
import { VillaCountdown } from "./theme/villa-chapters";
import villaStyle from "./theme/villa-chapters.module.css";
import { useGalleryFrame } from "@/invitations/gallery-frame";
import { VillaAlbum } from "./villa-keepsakes";

export function LoveStoryGallery({ photos, villaLanguage }: { photos: string[]; villaLanguage?: LanguageCode }) {
  const carouselWords = villaLanguage ? {
    RU: ["Открыть фотографию", "Предыдущая фотография", "Следующая фотография", "Закрыть галерею", "Полноэкранная галерея"],
    EN: ["Open photograph", "Previous photograph", "Next photograph", "Close gallery", "Full-screen gallery"],
    ZH: ["打开照片", "上一张照片", "下一张照片", "关闭相册", "全屏相册"],
  }[villaLanguage] : null;
  const dialog = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const carouselRef = useRef<HTMLDivElement>(null);
  const touchStartX = useRef<number | null>(null);
  const {index:activePhoto,select:setActivePhoto,frame,editing} = useGalleryFrame(photos.length);
  useEffect(() => {
    if (!editing) return;
    const track = carouselRef.current;
    const slide = track?.children.item(activePhoto) as HTMLElement | null;
    if (!track || !slide) return;
    // On phones the preview is display:none until the eye button is tapped.
    const observer = new ResizeObserver(() => {
      if (!track.clientWidth) return;
      track.scrollLeft = slide.offsetLeft - (track.clientWidth - slide.offsetWidth) / 2;
    });
    observer.observe(track);
    return () => observer.disconnect();
  }, [activePhoto, editing, photos]);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  const isVillaDialog = Boolean(villaLanguage && lightboxIndex !== null);
  useEffect(() => {
    if (!isVillaDialog || !dialog.current) return;
    const node = dialog.current;
    const opener = trigger.current;
    const focusables = () => [...node.querySelectorAll<HTMLButtonElement>("button:not([disabled])")];
    focusables()[0]?.focus({ preventScroll: true });
    const trap = (e: KeyboardEvent) => {
      if (e.key !== "Tab") return;
      const all = focusables();
      const first = all.at(0), last = all.at(-1);
      const active = document.activeElement;
      if (e.shiftKey && (active === first || !node.contains(active))) {
        e.preventDefault();
        last?.focus();
      } else if (!e.shiftKey && (active === last || !node.contains(active))) {
        e.preventDefault();
        first?.focus();
      }
    };
    document.addEventListener("keydown", trap);
    return () => {
      document.removeEventListener("keydown", trap);
      if (opener?.isConnected) opener.focus({ preventScroll: true });
    };
  }, [isVillaDialog]);
  const showPrevious = useCallback(() =>
    setLightboxIndex((index) =>
      index === null ? null : (index - 1 + photos.length) % photos.length,
    ), [photos.length]);
  const showNext = useCallback(() =>
    setLightboxIndex((index) =>
      index === null ? null : (index + 1) % photos.length,
    ), [photos.length]);

  useEffect(() => {
    if (lightboxIndex === null) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setLightboxIndex(null);
      if (event.key === "ArrowLeft") showPrevious();
      if (event.key === "ArrowRight") showNext();
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [lightboxIndex, showNext, showPrevious]);

  const scrollToPhoto = (index: number) => {
    const carousel = carouselRef.current;
    const slide = carousel?.children.item(index) as HTMLElement | null;

    if (!carousel || !slide) {
      return;
    }

    carousel.scrollTo({
      left: slide.offsetLeft - (carousel.clientWidth - slide.offsetWidth) / 2,
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
    });
  };

  const updateActivePhoto = () => {
    const carousel = carouselRef.current;
    if (!carousel?.clientWidth) return;

    const center = carousel.scrollLeft + carousel.clientWidth / 2;
    let closestIndex = 0;
    let closestDistance = Number.POSITIVE_INFINITY;

    Array.from(carousel.children).forEach((child, index) => {
      const slide = child as HTMLElement;
      const slideCenter = slide.offsetLeft + slide.clientWidth / 2;
      const distance = Math.abs(center - slideCenter);

      if (distance < closestDistance) {
        closestDistance = distance;
        closestIndex = index;
      }
    });

    if (closestIndex !== activePhoto) setActivePhoto(closestIndex);
  };

  return (
    <div className="love-story-carousel">
      {carouselWords ? <VillaAlbum photos={photos} labels={carouselWords} open={(index, button) => {
        trigger.current = button;
        setLightboxIndex(index);
      }}/> : <>
      <div
        className="love-story-track"
        ref={carouselRef}
        onScroll={updateActivePhoto}
      >
        {photos.map((photo, index) => (
          <figure key={`${photo.slice(-20)}-${index}`}>
            <button
              className="love-story-open"
              type="button"
              aria-label={carouselWords ? carouselWords[0] + " " + (index + 1) : `Открыть фотографию ${index + 1} на весь экран`}
              onClick={(event) => {
                event.stopPropagation();
                setLightboxIndex(index);
              }}
            >
              <Image
                src={photo}
                data-story-frame=""
                style={frame(index)}
                alt={`Love Story ${index + 1}`}
                width={560}
                height={700}
                unoptimized
              />
            </button>
          </figure>
        ))}
      </div>
      <div className="love-story-controls">
        <button
          type="button"
          aria-label={carouselWords?.[1] ?? "Предыдущая фотография"}
          disabled={activePhoto === 0}
          onClick={(event) => {
            event.stopPropagation();
            if (editing) setActivePhoto(activePhoto - 1);
            else scrollToPhoto(Math.max(0, activePhoto - 1));
          }}
        >
          <ChevronLeft size={16} />
        </button>
        <span>
          {activePhoto + 1} / {photos.length}
        </span>
        <button
          type="button"
          aria-label={carouselWords?.[2] ?? "Следующая фотография"}
          disabled={activePhoto === photos.length - 1}
          onClick={(event) => {
            event.stopPropagation();
            if (editing) setActivePhoto(activePhoto + 1);
            else scrollToPhoto(Math.min(photos.length - 1, activePhoto + 1));
          }}
        >
          <ChevronRight size={16} />
        </button>
      </div>
      </>}
      {lightboxIndex !== null &&
        createPortal(
          <div
            className={`love-story-lightbox ${villaLanguage ? villaStyle.lightbox : ""}`}
            ref={villaLanguage ? dialog : undefined}
            role="dialog"
            aria-modal="true"
            aria-label={carouselWords?.[4] ?? "Полноэкранная галерея Love Story"}
            onClick={() => setLightboxIndex(null)}
          >
            <button
              className="lightbox-close"
              type="button"
              aria-label={carouselWords?.[3] ?? "Закрыть галерею"}
              onClick={() => setLightboxIndex(null)}
            >
              <X size={22} />
            </button>
            {(!villaLanguage || photos.length > 1) && <button
              className="lightbox-previous"
              type="button"
              aria-label={carouselWords?.[1] ?? "Предыдущая фотография"}
              onClick={(event) => {
                event.stopPropagation();
                showPrevious();
              }}
            >
              <ChevronLeft size={26} />
            </button>}
            <div
              className="lightbox-stage"
              onClick={(event) => event.stopPropagation()}
              onTouchStart={(event) => {
                touchStartX.current = event.touches[0]?.clientX ?? null;
              }}
              onTouchEnd={(event) => {
                if (touchStartX.current === null) return;
                const endX = event.changedTouches[0]?.clientX ?? touchStartX.current;
                const delta = endX - touchStartX.current;
                touchStartX.current = null;
                if (Math.abs(delta) < 45) return;
                if (delta > 0) showPrevious();
                else showNext();
              }}
            >
              <Image
                key={`${lightboxIndex}-${photos[lightboxIndex]}`}
                src={photos[lightboxIndex]}
                alt={`Love Story ${lightboxIndex + 1}`}
                width={1600}
                height={1200}
                unoptimized
              />
              <span aria-live={villaLanguage ? "polite" : undefined}>{lightboxIndex + 1} / {photos.length}</span>
            </div>
            {(!villaLanguage || photos.length > 1) && <button
              className="lightbox-next"
              type="button"
              aria-label={carouselWords?.[2] ?? "Следующая фотография"}
              onClick={(event) => {
                event.stopPropagation();
                showNext();
              }}
            >
              <ChevronRight size={26} />
            </button>}
          </div>,
          document.body,
        )}
    </div>
  );
}

export function Countdown({
  weddingDate,
  ceremonyTime,
  style,
  language,
  collection,
  villa = false,
}: {
  weddingDate: string;
  ceremonyTime: string;
  style: Exclude<CountdownStyleCode, "AUTO">;
  language: LanguageCode;
  collection: boolean;
  villa?: boolean;
}) {
  const target = useMemo(
    () => ceremonyStart(weddingDate, ceremonyTime),
    [ceremonyTime, weddingDate],
  );
  const [remaining, setRemaining] = useState(() =>
    Math.max(0, target - Date.now()),
  );

  useEffect(() => {
    const update = () => setRemaining(Math.max(0, target - Date.now()));
    update();
    const interval = window.setInterval(update, 1000);
    return () => window.clearInterval(interval);
  }, [target]);

  const days = Math.floor(remaining / 86_400_000);
  const hours = Math.floor((remaining / 3_600_000) % 24);
  const minutes = Math.floor((remaining / 60_000) % 60);
  const seconds = Math.floor((remaining / 1000) % 60);

  if (villa) return <VillaCountdown values={[days, hours, minutes, seconds]} language={language}/>;
  return <CountdownArt style={style} values={[days, hours, minutes, seconds]} language={language} collection={collection} />;
}
