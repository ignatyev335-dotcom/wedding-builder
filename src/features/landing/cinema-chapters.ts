export type ChapterClip = Readonly<{ from: number; to: number; start: number; duration: number }>;

export function chapterAt(position: number, anchors: readonly number[]) {
  // Snap points come from the sections themselves, not a division of screen height.
  let current = 0;
  for (let i = 1; i < anchors.length; i++) {
    if (position < (anchors[i - 1] + anchors[i]) / 2) break;
    current = i;
  }
  return current;
}

export function seekChapter(from: number, index: number, count: number, start: number): ChapterClip {
  const to = index / Math.max(1, count - 1);
  const chapters = Math.abs(to - from) * Math.max(1, count - 1);
  const duration = chapters < .001 ? 0 : Math.min(1100, 340 + 420 * chapters);
  return { from, to, start, duration };
}

export function playChapter(clip: ChapterClip, now: number) {
  const t = clip.duration === 0 ? 1 : Math.max(0, Math.min(1, (now - clip.start) / clip.duration));
  const easing = t * t * (3 - 2 * t);
  return { frame: t === 1 ? clip.to : clip.from + (clip.to - clip.from) * easing, playing: t < 1 };
}
