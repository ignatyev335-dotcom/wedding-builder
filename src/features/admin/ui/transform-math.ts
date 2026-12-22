// The box follows the transformed element, even when it is nested inside a tilted film strip.
export function axes(node: HTMLElement | null, root: HTMLElement) {
  let matrix = new DOMMatrix();
  for (let item = node; item && item !== root; item = item.parentElement) {
    const css = getComputedStyle(item);
    const [x,y=x] = css.scale.split(" ").map(Number);
    const transform = css.transform === "none" ? new DOMMatrix() : new DOMMatrix(css.transform);
    const local = new DOMMatrix().rotate(parseFloat(css.rotate) || 0).scale(x||1,y||1).multiply(transform);
    matrix = local.multiply(matrix);
  }
  return matrix;
}

export type Point = { x:number; y:number };
export function stretch(initial:number, distance:number, length:number, side:number) {
  return initial * (1 + 2*side*distance / Math.max(1,length));
}

export function rotation(angle:number, start:Point, end:Point, snap:boolean) {
  const turn = Math.atan2(start.x*end.y - start.y*end.x, start.x*end.x + start.y*end.y);
  const next = angle + turn * 180/Math.PI;
  return snap ? Math.round(next/15)*15 : next;
}
