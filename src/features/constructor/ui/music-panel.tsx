"use client";

import { Check, Music2, Pause, Play, Trash2, Upload } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import type { AudioTrackOption } from "@/entities/wedding/model";
import { effectiveDesign, isUniversalDesign } from "@/features/constructor/lib/design-editions";
import { musicLimitMB, prepareMusicUpload, readMusicUpload } from "@/features/constructor/lib/music-upload";
import { registerEditorMedia } from "@/features/constructor/lib/persist-site-extras";
import { recordingUrl, weddingTracks } from "@/features/constructor/lib/wedding-tracks";
import { useWeddingStore } from "@/features/constructor/model/wedding-store";
import { isFolkCollectionTheme } from "@/features/onboarding/lib/editorial-themes";
import { folkTrackDetails } from "@/features/onboarding/lib/folk-soundtracks";
import s from "./music-panel.module.css";

const originals = new Map(weddingTracks.map(track => [track.id, track]));
const moods = [...new Set(weddingTracks.map(track => track.mood))];

function describe(track: AudioTrackOption) {
  const original = originals.get(track.id);
  if (!original) return { ...track, mood: "", artist: folkTrackDetails(track.id)?.character ?? track.artist };
  return {
    ...track,
    mood: original.mood,
    artist: track.artist && track.artist !== "Vowly Studio" ? track.artist : original.artist,
  };
}

function ListenButton({ active, title, onClick }: { active: boolean; title: string; onClick: () => void }) {
  return (
    <button className={s.listen} type="button" data-playing={active}
      aria-label={(active ? "Пауза: " : "Послушать: ") + title} onClick={onClick}>
      {active ? <Pause size={16} aria-hidden /> : <Play size={16} aria-hidden />}
    </button>
  );
}

export function MusicPanel() {
  const store = useWeddingStore();
  const { siteId, currentTheme, setMusicTrack, setCustomMusic } = store;
  const { musicTrack, musicTrackTitle, musicTrackUrl, customMusicName, customMusicDataUrl } = effectiveDesign(store);
  const legacy = !isUniversalDesign(currentTheme, store.designPolicy);
  const [catalog, setCatalog] = useState<AudioTrackOption[]>();
  const [catalogError, setCatalogError] = useState(false);
  const [mood, setMood] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [playing, setPlaying] = useState<string>();
  const player = useRef<HTMLAudioElement>(null);

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    void fetch("/api/catalog?scope=music" + (legacy ? "&legacy=1" : ""), { signal, cache: "no-store" })
      .then(async response => {
        if (!response.ok) throw new Error();
        const { tracks } = await response.json();
        if (!Array.isArray(tracks)) throw new Error();
        if (!signal.aborted) {
          const collection = tracks.map((track: AudioTrackOption) => ({
            ...track, fileUrl: recordingUrl(track, "sunrise") ?? track.fileUrl,
          }));
          const audio = player.current;
          const url = audio?.getAttribute("src");
          if (url && !url.startsWith("data:") && !url.startsWith("/api/invitation-media/") &&
              !collection.some(track => track.fileUrl === url)) audio?.pause();
          setCatalog(collection);
          setCatalogError(false);
        }
      })
      .catch(() => { if (!signal.aborted) setCatalogError(true); });
    return () => controller.abort();
  }, [legacy]);

  useEffect(() => {
    const audio = player.current;
    return () => {
      audio?.pause();
    };
  }, []);

  const tracks = (catalog ?? weddingTracks).map(describe);
  if (isFolkCollectionTheme(currentTheme)) {
    tracks.sort((a, b) => Number(Boolean(folkTrackDetails(b.id))) - Number(Boolean(folkTrackDetails(a.id))));
  }
  const visible = mood ? tracks.filter(track => track.mood === mood) : tracks;
  const selected = tracks.find(track => track.id === musicTrack && track.fileUrl === musicTrackUrl);
  const selectedUrl = customMusicDataUrl || selected?.fileUrl || musicTrackUrl;
  const selectedTitle = customMusicDataUrl ? customMusicName || "Ваш MP3" : selected?.title || musicTrackTitle || "Ваш трек";

  function stopPreview() {
    player.current?.pause();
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

  function listen(url: string) {
    const audio = player.current;
    if (!audio) return;
    const sameTrack = audio.getAttribute("src") === url;
    if (sameTrack && !audio.paused) { stopPreview(); return; }
    setError("");
    if (!sameTrack) audio.src = url;
    setPlaying(url);
    void audio.play().catch(reason => {
      if (reason.name === "AbortError" || audio.getAttribute("src") !== url) return;
      setPlaying(undefined);
      setError("Не удалось воспроизвести трек. Попробуйте ещё раз.");
    });
  }

  function choose(track: AudioTrackOption | null) {
    stopPreview();
    setError("");
    setMusicTrack(track);
  }

  return (
    <section className={s.music} aria-busy={busy} data-testid="studio-music"
      data-catalog={catalogError ? "error" : catalog ? "ready" : "pending"}>
      <div className={s.chosen + " custom-music-preview"}>
        {selectedUrl ? <ListenButton active={playing === selectedUrl} title="выбранная музыка"
          onClick={() => listen(selectedUrl)} /> : <Music2 size={20} aria-hidden />}
        <div className={s.name} aria-live="polite">
          {selectedUrl || musicTrack ? (
            <><small>В приглашении</small><strong>{selectedTitle}</strong></>
          ) : (
            <><strong>Без музыки</strong><small>Можно послушать до выбора</small></>
          )}
        </div>
        {(selectedUrl || musicTrack) && (
          <button type="button" disabled={busy} aria-label="Убрать музыку из приглашения"
            onClick={() => choose(null)}><Trash2 size={16} aria-hidden /><span>Убрать</span></button>
        )}
        <audio ref={player} hidden preload="none" src={customMusicDataUrl ?? undefined}
          onPause={event => { if (event.currentTarget.paused) setPlaying(undefined); }}
          onEnded={() => setPlaying(undefined)} />
      </div>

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
        <p>Используйте музыку, на которую у вас есть права.</p>
      </div>

      {catalogError && <p role="status">Не удалось обновить список. Показана встроенная подборка.</p>}
      <div className={s.filters} role="group" aria-label="Характер музыки">
        {["", ...moods].map(value => (
          <button type="button" key={value} aria-pressed={mood === value}
            onClick={() => { stopPreview(); setMood(value); }}>
            {value || "Все"}{!value && <span> {tracks.length}</span>}
          </button>
        ))}
      </div>

      {visible.length === 0 && <p role="status">В этой подборке пока нет треков.</p>}
      <ul className={s.library} aria-label="Музыка из коллекции">
        {visible.map(track => {
          const chosen = selected === track;
          return (
            <li key={track.id} data-track-id={track.id} data-selected={chosen}>
              <ListenButton active={playing === track.fileUrl} title={track.title} onClick={() => listen(track.fileUrl)} />
              <div className={s.name}>
                <strong>{track.title}</strong>
                <small>{track.artist?.replace(/ · (?=\d+:\d{2}$)/, "\u00a0·\u00a0")}</small>
              </div>
              <button type="button" className={s.select} aria-pressed={chosen} disabled={busy}
                aria-label={(chosen ? "Убрать трек: " : "Выбрать трек: ") + track.title}
                onClick={() => choose(chosen ? null : track)}>
                {chosen && <Check size={15} aria-hidden />}
                {chosen ? "Убрать" : "Выбрать"}
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
