"use client";

import { Music2, Pause, Play, RotateCw } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import s from "./invitation-music.module.css";

type Props = { source: string; title: string; autoStart: boolean; slug?: string | null };

export function InvitationMusic({ source, title, autoStart, slug }: Props) {
  const player = useRef<HTMLAudioElement>(null);
  const automatic = useRef(false);
  const [playing, setPlaying] = useState(false);
  const [failed, setFailed] = useState(false);
  const preference = autoStart && slug ? "vowly:quiet:" + slug : null;

  async function play(audio: HTMLAudioElement, initial = false) {
    try {
      await audio.play();
    } catch (error) {
      // A blocked autoplay is not a broken file. The cover can still start it.
      if (error instanceof DOMException && (error.name === "AbortError" ||
        (initial && error.name === "NotAllowedError"))) return;
      setFailed(true);
    }
  }

  useEffect(() => {
    const audio = player.current;
    if (!audio) return;
    const root = audio.closest(".public-invitation");
    automatic.current = !!root && autoStart && window.top === window;
    try {
      if (preference && localStorage.getItem(preference) === "1") automatic.current = false;
    } catch { /* Storage is optional in private browsing. */ }

    function start() {
      if (!audio || !automatic.current || document.hidden || !audio.paused) return;
      if (!root?.querySelector("dialog[data-villa-intro][open]")) void play(audio, true);
    }
    function onCover(event: Event) {
      if (!automatic.current || !audio?.paused || !event.isTrusted || !(event.target instanceof Element)) return;
      if (!event.target.closest('[data-vowly-block="HERO"], [data-invitation-cover], [data-villa-open]')) return;
      if (event.target.closest("a, [data-villa-skip]")) return;
      automatic.current = false;
      void play(audio);
    }
    function pause() { audio?.pause(); }
    function visibility() {
      if (document.hidden) pause();
      else start();
    }

    // Capture the gesture before a shutter or envelope consumes the click.
    root?.addEventListener("click", onCover, true);
    window.addEventListener("pagehide", pause);
    document.addEventListener("visibilitychange", visibility);
    // Let a modal envelope mount before deciding whether sound can start.
    const frame = requestAnimationFrame(start);
    return () => {
      cancelAnimationFrame(frame);
      root?.removeEventListener("click", onCover, true);
      window.removeEventListener("pagehide", pause);
      document.removeEventListener("visibilitychange", visibility);
      audio.pause();
    };
  }, [autoStart, preference]);

  function toggle() {
    const audio = player.current;
    if (!audio) return;
    automatic.current = false;
    const resume = audio.paused || failed;
    try {
      if (preference && resume) localStorage.removeItem(preference);
      else if (preference) localStorage.setItem(preference, "1");
    } catch { /* Keep the choice in memory for this visit. */ }
    if (!resume) return audio.pause();
    if (failed) audio.load();
    setFailed(false);
    void play(audio);
  }

  return (
    <div className={s.bar} data-cover-audio="">
      <audio ref={player} src={source} loop preload="none"
        onPlaying={() => { automatic.current = false; setPlaying(true); setFailed(false); }}
        onPause={() => setPlaying(false)}
        onError={() => { automatic.current = false; setPlaying(false); setFailed(true); }}
      />
      <div className={s.track}>
        <Music2 size={16} aria-hidden />
        <span role="status">{failed ? "Музыка недоступна" : title}</span>
      </div>
      <button type="button" aria-label={failed ? "Повторить воспроизведение" : playing ? "Поставить музыку на паузу" : "Включить музыку"}
        aria-pressed={playing} title={title} onClick={toggle}>
        {failed ? <RotateCw size={15}/> : playing ? <Pause size={15}/> : <Play size={15}/>}
        {failed ? "Повторить" : playing ? "Пауза" : "Включить музыку"}
      </button>
    </div>
  );
}
