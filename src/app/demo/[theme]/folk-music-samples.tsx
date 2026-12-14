"use client";

import { useEffect, useRef } from "react";
import { folkMusicSelection } from "@/features/onboarding/lib/folk-soundtracks";
import s from "./page.module.css";

export function FolkMusicSamples() {
  const section = useRef<HTMLElement>(null);

  useEffect(() => {
    const demo = section.current?.closest("[data-folk-demo]");
    if (!demo) return;
    const playOne = (event: Event) => {
      if (!(event.target instanceof HTMLAudioElement)) return;
      for (const track of demo.querySelectorAll("audio")) {
        if (track !== event.target && !track.paused) track.pause();
      }
    };
    demo.addEventListener("play", playOne, true);
    return () => demo.removeEventListener("play", playOne, true);
  }, []);

  return <section ref={section} id="folk-music" className={s.folkMusic} aria-labelledby="folk-music-title">
    <h2 id="folk-music-title">Музыка русской коллекции</h2>
    <p>Три мелодии, написанные для Vowly. В редакторе можно выбрать любую или оставить приглашение без звука.</p>
    <ul className={s.trackList}>
      {folkMusicSelection.map(track => (
        <li key={track.id} data-sample-track={track.id}>
          <h3>{track.title}</h3>
          <p>{track.character}</p>
          <audio controls preload="none" src={track.fileUrl} aria-label={track.title} />
        </li>
      ))}
    </ul>
  </section>;
}
