import type { RefObject } from "react";

// A new step, the receipt or a retry can replace a much taller form.
export function revealResponse(target: RefObject<HTMLElement | null>, block: ScrollLogicalPosition) {
  const frame = requestAnimationFrame(() => {
    const node = target.current;
    if (!node) return;
    node.focus({ preventScroll: true });
    const bounds = node.getBoundingClientRect();
    if (bounds.top < 56 || bounds.bottom > window.innerHeight - 24) {
      node.scrollIntoView({ block, behavior: "instant" });
    }
  });
  return () => cancelAnimationFrame(frame);
}
