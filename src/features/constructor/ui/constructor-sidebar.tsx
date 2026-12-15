"use client";

import {
  Heart,
  Images,
} from "lucide-react";
import { useEffect, useState } from "react";

import type { AudioTrackOption } from "@/entities/wedding/model";
import { useWeddingStore } from "@/features/constructor/model/wedding-store";
import { flushPendingEdits, registerEditorMedia } from "@/features/constructor/lib/persist-site-extras";
import styles from "./editor-controls.module.css";
import studio from "@/features/studio/studio.module.css";
import { checkPhotoFile, imageToDataUrl, photoMimeTypes } from "@/features/constructor/lib/image-to-data-url";
import { MusicPanel } from "@/features/constructor/ui/music-panel";

type ConstructorTab = "music" | "after";

export function ConstructorSidebar({ activeTab }: { activeTab: ConstructorTab }) {
  const [catalogTracks, setCatalogTracks] = useState<AudioTrackOption[]>([]);
  const [catalogLoading, setCatalogLoading] = useState(true);
  const [catalogError, setCatalogError] = useState("");
  const [photoBusy, setPhotoBusy] = useState(false);
  const [photoError, setPhotoError] = useState("");
  const {
    siteId,
    postWeddingMode, postWeddingAutoEnabled, postWeddingHeroImage, postWeddingPhotoUrl, postWeddingThankYouText,
    setPostWeddingMode, setPostWeddingAutoEnabled, setPostWeddingHeroImage, setPostWeddingPhotoUrl, setPostWeddingThankYouText,
  } = useWeddingStore();

  useEffect(() => {
    if (activeTab !== "music") return;
    let active = true;

    void fetch("/api/catalog", { cache: "no-store" })
      .then(async (response) => {
        if (!response.ok) throw new Error("Не удалось загрузить библиотеку.");
        return (await response.json()) as {
          tracks: AudioTrackOption[];
        };
      })
      .then((catalog) => {
        if (!active) return;
        setCatalogTracks(catalog.tracks);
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
        {activeTab === "music" && (
          <MusicPanel tracks={catalogTracks} loading={catalogLoading} catalogError={catalogError} />
        )}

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
