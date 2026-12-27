import type { Block, Layer } from "@/invitations/kadr/layout";

export const points = {
  nw:"Слева сверху", n:"Сверху", ne:"Справа сверху",
  w:"Слева", c:"По центру", e:"Справа",
  sw:"Слева снизу", s:"Снизу", se:"Справа снизу",
} as const;
export type Point = keyof typeof points;
export const targets = ["background","names","date","strip","label","title","picture","copy","action","caption","symbol",...Array.from({length:24},(_,i)=>`free${i+1}` as const)] as const;
export type Anchor = {target:typeof targets[number]; point:Point};

// Repeated rows (programme, FAQ) have no stable identity in a guest's invitation.
export function canPin(block:Block, count:number, id:Layer):id is Anchor["target"] {
  if (id==="background" || id.startsWith("free")) return true;
  if (block==="HERO") return id==="names" || id==="date" || id==="label" || (id==="strip" && count>0);
  if (id==="title") return true;
  if (id==="symbol") return ["TIMELINE","TRANSFER","WISHLIST"].includes(block);
  if (id==="picture") return ["CALENDAR","COUNTDOWN","GALLERY","MAP","DRESS_CODE","COORDINATOR","FOOTER","POST_WEDDING"].includes(block);
  if (id==="action") return ["MAP","DRESS_CODE","COORDINATOR"].includes(block);
  if (id==="caption") return ["MAP","COORDINATOR","FOOTER","POST_WEDDING"].includes(block);
  return id==="copy" && !["CALENDAR","TIMELINE","FAQ","COORDINATOR","FOOTER"].includes(block);
}

type Origin = Pick<DOMRect,"left"|"top">;
export function pinPosition(point:Point, origin:Origin, box:Origin & Pick<DOMRect,"width"|"height">, scale:number) {
  const x = point.includes("w") ? 0 : point.includes("e") ? 1 : .5;
  const y = point.includes("n") ? 0 : point.includes("s") ? 1 : .5;
  return {x:(box.left-origin.left+box.width*x)/scale, y:(box.top-origin.top+box.height*y)/scale};
}
