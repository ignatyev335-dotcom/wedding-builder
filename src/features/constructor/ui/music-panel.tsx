"use client";

import { Check, Music2, Pause, Play, Trash2, Upload } from "lucide-react";
import { useRef, useState } from "react";

import type { AudioTrackOption } from "@/entities/wedding/model";
import { effectiveDesign, isUniversalDesign } from "@/features/constructor/lib/design-editions";
import { musicLimitMB, prepareMusicUpload, readMusicUpload } from "@/features/constructor/lib/music-upload";
import { registerEditorMedia } from "@/features/constructor/lib/persist-site-extras";
import { useWeddingStore } from "@/features/constructor/model/wedding-store";
import { isFolkCollectionTheme } from "@/features/onboarding/lib/editorial-themes";
import { folkTrackDetails } from "@/features/onboarding/lib/folk-soundtracks";
import s from "./music-panel.module.css";

type Props = { tracks: AudioTrackOption[]; loading: boolean; catalogError: string };

const retiredTracks = new Set([
  "vowly-original-letter", "vowly-original-film", "vowly-original-garden",
  "vowly-folk-honey", "vowly-folk-silver", "vowly-folk-thread",
]);
const arrangements: Record<string, string> = {
  "vowly-journal-promise": "Фортепиано и виолончель · 1:10",
  "vowly-journal-waltz": "Камерный вальс · 1:10",
};

export function MusicPanel({ tracks, loading, catalogError }: Props) {
  const store = useWeddingStore();
  const { siteId, currentTheme, setMusicTrack, setCustomMusic } = store;
  const { musicTrack, musicTrackTitle, musicTrackUrl, customMusicName, customMusicDataUrl } = effectiveDesign(store);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [preview, setPreview] = useState<string>();
  const [playing, setPlaying] = useState<string>();
  const player = useRef<HTMLAudioElement | null>(null);
  const folk = isFolkCollectionTheme(currentTheme);
  const rankedTracks = isUniversalDesign(currentTheme, store.designPolicy)
    ? tracks.filter(track => !retiredTracks.has(track.id))
    : folk ? [...tracks].sort((a,b) => Number(Boolean(folkTrackDetails(b.id))) - Number(Boolean(folkTrackDetails(a.id)))) : tracks;
  const missing = !loading && musicTrack && !rankedTracks.some(track => track.id === musicTrack);

  function stopPreview() {
    player.current?.pause();
    player.current = null;
    setPreview(undefined);
    setPlaying(undefined);
  }

  async function upload(file?: File) {
    if (!file || busy) return;
    setError("");
    setBusy(true);
    try {
      // Preserve the working selection if validation or file reading fails.
      const track = prepareMusicUpload(file);
      await registerEditorMedia(siteId, () => readMusicUpload(track), (url) => {
        stopPreview();
        setCustomMusic(url, file.name);
      });
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Не удалось загрузить MP3.");
    } finally {
      setBusy(false);
    }
  }

  function listen(id: string, audio: HTMLAudioElement | null) {
    if (!audio) return;
    if (!audio.paused) { audio.pause(); return; }
    setError("");
    player.current?.pause();
    player.current = audio;
    setPreview(id);
    void audio.play().catch(() => {
      if (player.current === audio) setError("Не удалось воспроизвести трек. Попробуйте ещё раз.");
    });
  }

  function choose(track: AudioTrackOption | null) {
    stopPreview();
    setError("");
    setMusicTrack(track);
  }

  return (
    <section className={s.music} aria-busy={busy} data-testid="studio-music">
      <header aria-live="polite">
        <Music2 size={19} aria-hidden />
        <div>
          <strong>{customMusicDataUrl ? "Выбран ваш MP3" : musicTrackUrl ? "Выбрано: " + (musicTrackTitle || "Музыка приглашения") : "Без музыки"}</strong>
          <p>{customMusicDataUrl || musicTrackUrl
            ? "Мелодия начнётся при открытии или касании обложки. Пауза всегда под рукой."
            : "Послушайте и выберите мелодию или загрузите свой MP3."}</p>
        </div>
      </header>

      {loading && <p role="status">Загружаем музыку…</p>}
      {catalogError && <p role="status">{catalogError} Можно загрузить свой MP3.</p>}

      {rankedTracks.length > 0 && (
        <ul className={s.library} aria-label="Музыка из коллекции">
          {rankedTracks.map((track) => {
            const selected = musicTrack === track.id;
            const active = playing === track.id;
            const soundtrack = folkTrackDetails(track.id);
            return (
              <li key={track.id} data-selected={selected}>
                <button className={s.listen} type="button" aria-label={(active ? "Пауза: " : "Послушать: ") + track.title}
                  onClick={(event) => listen(track.id, event.currentTarget.parentElement?.querySelector("audio") ?? null)}>
                  {active ? <Pause size={17} /> : <Play size={17} />}
                </button>
                <div className={s.name}>
                  <strong>{track.title}</strong>
                  <small>{soundtrack?.character ?? arrangements[track.id] ?? track.artist}</small>
                </div>
                <button type="button" className={s.select} aria-pressed={selected} disabled={busy}
                  aria-label={(selected ? "Убрать трек: " : "Выбрать трек: ") + track.title}
                  onClick={() => choose(selected ? null : track)}>
                  {selected && <Check size={16} aria-hidden />}
                  {selected ? "Убрать" : "Выбрать"}
                </button>
                <audio hidden={preview !== track.id} controls preload="none" src={track.fileUrl}
                  aria-label={"Прослушивание: " + track.title}
                  onPlay={() => setPlaying(track.id)}
                  onPause={() => setPlaying(current => current === track.id ? undefined : current)} />
              </li>
            );
          })}
        </ul>
      )}

      {(customMusicDataUrl || missing) && (
        <div className={s.chosen + " custom-music-preview"}>
          <strong>{customMusicName || musicTrackTitle || "Ваш трек"}</strong>
          <button type="button" disabled={busy} aria-label="Убрать музыку из приглашения"
            onClick={() => choose(null)}><Trash2 size={16} /> Убрать</button>
          {(customMusicDataUrl || musicTrackUrl) && <audio controls preload="none"
            src={customMusicDataUrl || musicTrackUrl || undefined} aria-label="Ваша музыка" onPlay={stopPreview} />}
        </div>
      )}

      <div className={s.local}>
        <label className={s.upload + " custom-music-upload"} aria-disabled={busy}>
          <Upload size={19} aria-hidden/>
          <strong>{busy ? "Сохраняем музыку…" : customMusicDataUrl ? "Заменить MP3" : "Загрузить свой MP3"}</strong>
          <small>до {musicLimitMB} МБ</small>
          <input type="file" accept=".mp3,audio/mpeg" disabled={busy} data-testid="music-file"
            onChange={(event) => {
              const file = event.currentTarget.files?.[0];
              event.currentTarget.value = "";
              void upload(file);
            }} />
        </label>
        {error && <p className={s.error} role="alert">{error}</p>}
        <p>Загружайте только музыку, которую вы вправе использовать.</p>
      </div>
    </section>
  );
}
