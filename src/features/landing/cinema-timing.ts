const clamp = (n: number) => Number.isFinite(n) ? Math.min(1, Math.max(0, n)) : 0;
export function easeBetween(from: number, to: number, n: number) {
  const x = clamp((n - from) / (to - from));
  return x * x * (3 - 2 * x);
}

export function cinemaFrame(progress: number, morph: number) {
  const p = clamp(progress);
  const firstCut = easeBetween(.335, .455, p);
  const secondCut = easeBetween(.635, .725, p);
  const lastCut = easeBetween(.825, .935, p);
  const open = Math.max(clamp(morph), easeBetween(.035, .235, p));

  return {
    p, open,
    reveal: easeBetween(.38, 1, open),
    portraitClose: easeBetween(.11, .248, p),
    firstCut, secondCut, lastCut,
    envelope: 1 - firstCut,
    collection: firstCut * (1 - secondCut),
    messages: secondCut * (1 - lastCut),
    memory: lastCut,
  };
}
