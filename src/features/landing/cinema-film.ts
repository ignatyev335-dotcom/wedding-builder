const film = "/vowly/landing/film/engravure";
export const filmUrls = {
  closed: film + "-closed.webp",
  ajar: film + "-ajar.webp",
  open: film + "-open.webp",
  forward: film + "-forward.mp4",
  reverse: film + "-reverse.mp4",
} as const;

export type FilmShot = "closed" | "ajar" | "open";
type FilmDirection = "forward" | "reverse";
// The wide reveal is frame 19 in a 44-frame, 24fps take.
export const filmAjar = 18 / 44;
const positions = { closed: 0, ajar: filmAjar, open: 1 } as const;

export function filmSegment(position: number, shot: FilmShot) {
  const target = positions[shot];
  if (Math.abs(position - target) < .02) return null;
  const direction = position < target ? "forward" : "reverse";
  return direction === "forward"
    ? { direction, start: position, end: target, target } as const
    : { direction, start: 1 - position, end: 1 - target, target } as const;
}

export function stageFilmOpacity(progress: number) {
  const t = Math.max(0, Math.min(1, (progress - .29) / .16));
  return 1 - t * t * (3 - 2 * t);
}

function whenVideo(video: HTMLVideoElement, ready: () => boolean, events: string[], ms: number) {
  if (ready()) return Promise.resolve(true);
  if (video.error) return Promise.resolve(false);
  return new Promise<boolean>(resolve => {
    const timer = window.setTimeout(() => finish(false), ms);
    function finish(ok: boolean) {
      window.clearTimeout(timer);
      for (const event of events) video.removeEventListener(event, check);
      video.removeEventListener("error", fail);
      resolve(ok);
    }
    function check() { if (ready()) finish(true); }
    function fail() { finish(false); }
    for (const event of events) video.addEventListener(event, check);
    video.addEventListener("error", fail);
  });
}

/** Media plays forward on either encoding; no frame-by-frame seeks or GPU readback. */
export function mountChapterFilm(host: HTMLElement) {
  const layer = host.querySelector<HTMLElement>("[data-cinema-film]");
  if (!layer) return;
  const tracks = {
    forward: layer.querySelector<HTMLVideoElement>('[data-film-track="forward"]'),
    reverse: layer.querySelector<HTMLVideoElement>('[data-film-track="reverse"]'),
  };
  if (!tracks.forward || !tracks.reverse) return;

  let position = 0;
  let generation = 0;
  let frame = 0;
  let active: FilmDirection | undefined;
  let currentShot: FilmShot = "closed";
  let disposed = false;

  function source(direction: FilmDirection) {
    const video = tracks[direction]!;
    if (!video.hasAttribute("src")) {
      video.preload = "auto";
      video.muted = true;
      video.src = filmUrls[direction];
    }
    return video;
  }

  function still(shot: FilmShot) {
    layer!.dataset.filmShot = shot;
    layer!.dataset.filmMotion = "still";
    delete layer!.dataset.filmDirection;
  }

  function locate() {
    if (!active) return position;
    const v = tracks[active]!;
    if (!(v.duration > 0) || v.seeking) return position;
    const part = Math.max(0, Math.min(1, v.currentTime / v.duration));
    return active === "forward" ? part : 1 - part;
  }

  function pause() {
    position = locate();
    cancelAnimationFrame(frame);
    tracks.forward!.pause();
    tracks.reverse!.pause();
    active = undefined;
    delete layer!.dataset.filmDirection;
  }

  function go(shot: FilmShot, animate: boolean) {
    if (disposed || shot === currentShot) return;
    currentShot = shot;
    const poster = new Image();
    poster.src = filmUrls[shot];
    const run = ++generation;
    pause();
    const segment = animate ? filmSegment(position, shot) : null;
    if (!segment) {
      position = positions[shot];
      still(shot);
      return;
    }
    const video = source(segment.direction);
    layer!.dataset.filmMotion = "loading";
    function finish() {
      if (disposed || run !== generation) return;
      pause();
      position = segment!.target;
      still(shot);
    }
    void (async () => {
      if (!await whenVideo(video, () => Number.isFinite(video.duration) && video.duration > 0, ["loadedmetadata"], 1400)) {
        finish();
        return;
      }
      if (disposed || generation !== run) return;
      const duration = video.duration;
      const first = Math.min(duration - .04, duration * segment.start);
      if (Math.abs(video.currentTime - first) > .022) video.currentTime = first;
      if (!await whenVideo(video, () => !video.seeking && video.readyState >= 2, ["loadeddata","canplay","seeked"], 950)) {
        finish();
        return;
      }
      if (disposed || generation !== run) return;
      // Safari's power-saving or background policy can deny even muted play.
      // The exact destination still is never conditional on autoplay.
      active = segment.direction;
      layer!.dataset.filmDirection = segment.direction;
      let timer = 0;
      try {
        await Promise.race([
          video.play(),
          new Promise<never>((_, reject) => { timer = window.setTimeout(() => reject(new Error("film timeout")), 800); }),
        ]);
      } catch {
        finish();
        return;
      } finally { window.clearTimeout(timer); }
      if (disposed || generation !== run) return;
      layer!.dataset.filmMotion = "playing";
      const deadline = performance.now() + (segment.end - segment.start) * duration * 1000 + 1300;
      function watch(now: number) {
        if (disposed || generation !== run) return;
        if (video.ended || video.error || video.currentTime >= segment!.end * duration - .018 || now >= deadline) {
          finish();
          return;
        }
        frame = requestAnimationFrame(watch);
      }
      frame = requestAnimationFrame(watch);
    })();
  }

  function show(progress: number) {
    const opacity = stageFilmOpacity(progress);
    layer!.style.setProperty("--film-alpha", opacity.toFixed(3));
    layer!.dataset.filmVisible = String(opacity > .005);
  }

  function dispose() {
    disposed = true;
    generation++;
    pause();
    for (const video of [tracks.forward!, tracks.reverse!]) {
      video.removeAttribute("src");
      video.load();
    }
    still("closed");
    layer!.dataset.filmVisible = "true";
    layer!.style.removeProperty("--film-alpha");
  }

  return { go, show, warm: () => source("forward"), dispose };
}
