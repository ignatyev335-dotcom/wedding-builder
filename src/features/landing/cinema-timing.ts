const clamp = (n: number) => Number.isFinite(n) ? Math.min(1, Math.max(0, n)) : 0;
const interval = (from: number, to: number, n: number) => clamp((n - from) / (to - from));
const smooth = (x: number) => x * x * (3 - 2 * x);

export function easeBetween(from: number, to: number, n: number) {
  return smooth(interval(from, to, n));
}

/** The chapter controller has already eased progress. A small linear part
 * avoids a second ease-in hiding the incoming paper while the scroll has
 * already settled. The symmetric curve also starts promptly in reverse. */
function cut(from: number, to: number, p: number) {
  const x = interval(from, to, p);
  return x * .58 + smooth(x) * .42;
}

export function cinemaFrame(progress: number, morph: number) {
  const p = clamp(progress);
  const stack = cut(.25, .50, p);
  const reply = cut(.50, .75, p);
  const album = cut(.75, 1, p);
  const open = Math.max(clamp(morph), easeBetween(.004, .196, p));
  const reveal = easeBetween(.38, 1, open);
  const envelope = 1 - stack;
  const collection = stack * (1 - reply);

  return {
    p, open, reveal,
    portraitClose: easeBetween(.078, .248, p),
    firstCut: easeBetween(.25, .50, p),
    secondCut: easeBetween(.50, .75, p),
    lastCut: easeBetween(.75, 1, p),
    envelope,
    collection,
    // It is one print across the first two chapters, not two ghosts.
    portraitOpacity: envelope * Math.min(1, reveal * 3.1) + collection,
    messages: reply * (1 - album),
    memory: album,
  };
}
