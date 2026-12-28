"use client";

import { defaultThanks, legacyThanks } from "@/entities/wedding/model";
import { Eye, Heart } from "lucide-react";
import { useState } from "react";

import { useWeddingStore } from "@/features/constructor/model/wedding-store";
import { flushPendingEdits, registerEditorMedia } from "@/features/constructor/lib/persist-site-extras";
import styles from "./editor-controls.module.css";
import studio from "../studio.module.css";
import { ChapterHeading } from "../chapter-heading";
import { TextPicker } from "../text-picker";
import { checkPhotoFile, imageToDataUrl, photoMimeTypes } from "@/features/constructor/lib/image-to-data-url";

type AfterWeddingProps = { onPreview: (button: HTMLButtonElement) => void };

export function AfterWeddingPanel(props: AfterWeddingProps) {
  const [photoBusy, setPhotoBusy] = useState(false);
  const [photoError, setPhotoError] = useState("");
  const {
    siteId, currentTheme,
    postWeddingAutoEnabled, postWeddingHeroImage, postWeddingPhotoUrl, postWeddingThankYouText,
    setPostWeddingAutoEnabled, setPostWeddingHeroImage, setPostWeddingPhotoUrl, setPostWeddingThankYouText,
  } = useWeddingStore();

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
            <EditorHeading
              title="Сайт после свадьбы"
              description="Подготовьте обложку, слова благодарности и ссылку на фотографии. Гости откроют их по прежней ссылке на приглашение."
            />
            <section className="post-wedding-control-card">
              <div className="post-wedding-control-main">
                <span>
                  <Heart size={17} /> Автоматический режим
                </span>
                <strong>Включить после свадьбы</strong>
                <small>
                  Гости увидят эту версию с 00:00 по Москве на следующий день после свадьбы.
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
            <div className="post-wedding-control-main">
              <button type="button" className={studio.next} aria-controls="studio-preview"
                onClick={event => props.onPreview(event.currentTarget)}>
                <Eye size={18} aria-hidden="true" /> Посмотреть превью
              </button>
              <small>Просмотр не меняет то, что видят гости.</small>
            </div>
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
                  Без нового фото гости увидят только благодарность. Обложка приглашения и Love Story останутся в редакторе.
                </small>
              </label>
              <ChapterHeading code="POST_WEDDING"/>
              <label className="constructor-field">
                <span>Текст благодарности</span>
                <textarea
                  value={currentTheme === "EDITORIAL" && postWeddingThankYouText === legacyThanks ? defaultThanks : postWeddingThankYouText}
                  maxLength={1200}
                  onChange={(event) =>
                    setPostWeddingThankYouText(event.target.value)
                  }
                  onBlur={flushPendingEdits}
                />
              </label>
              <TextPicker field="thanks" value={postWeddingThankYouText} change={setPostWeddingThankYouText}/>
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
                  Кнопка «Смотреть фотографии» появится, когда вы добавите свадебный снимок и ссылку на альбом.
                </small>
              </label>
            </div>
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
