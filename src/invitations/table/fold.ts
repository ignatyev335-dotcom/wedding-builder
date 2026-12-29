const duration = 1120;

function ease(t: number) {
  t = Math.max(0, Math.min(1, t));
  return t * t * (3 - 2 * t);
}

// The hinge settles first. The moving crease then uncovers the last line.
export function foldAt(elapsedMs: number) {
  const t = elapsedMs / duration;
  const turn = ease((t - .08) / .64);
  return {
    opening: ease(t),
    turn,
    bend: turn === 1 ? 0 : Math.sin(turn * Math.PI),
    reveal: ease((t - .2) / .8),
    done: t >= 1,
  };
}

export function playFold(paint: (pose: ReturnType<typeof foldAt>) => void) {
  let start: number | undefined;
  function tick(now: number) {
    start ??= now;
    const pose = foldAt(now - start);
    paint(pose);
    if (!pose.done) frame = requestAnimationFrame(tick);
  }
  let frame = requestAnimationFrame(tick);
  return () => cancelAnimationFrame(frame);
}
