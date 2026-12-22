import { photoCounts, stickerSlots, variant, variantPairs, type Art, type Layer, type Layout, type Tuning, type Variant } from "@/invitations/kadr/layout";

export function otherDevice(key:Variant) {
  return key.startsWith("phone") ? key.replace("phone","desktop") as Variant : key.replace("desktop","phone") as Variant;
}

// A person could previously add the same picture to two different slots by hand.
// Keep the original anchor of each layer and never guess between several copies.
export function partnerSlot(layout:Layout,key:Variant,id:Layer):Layer {
  const local = layout[key], peer = layout[otherDevice(key)];
  const art = local?.[id]?.art;
  if (!art || peer?.[id]?.art) return id;
  const matches = stickerSlots.filter(slot=>peer?.[slot]?.art===art && !local?.[slot]?.art);
  return matches.length===1 && stickerSlots.filter(slot=>local?.[slot]?.art===art).length===1 ? matches[0] : id;
}

export function vacantSlot(layout:Layout,key:Variant) {
  const peer = layout[otherDevice(key)];
  return stickerSlots.find(id=>!layout[key]?.[id]?.art && !peer?.[id]?.art);
}

function set(layout:Layout,key:Variant,id:Layer,value?:Tuning):Layout {
  const group = {...layout[key]};
  if (value) group[id]=value;
  else delete group[id];
  const next:Layout = {...layout,[key]:group};
  if (!Object.keys(group).length) delete next[key];
  return next;
}

// Change both identities in one undo step. Geometry and colour belong to their own canvas.
export function editDecoration(layout:Layout,key:Variant,id:Layer,value?:Tuning,placement?:Tuning) {
  const peer = otherDevice(key);
  const previous = layout[key]?.[id];
  const paired = partnerSlot(layout,key,id);
  const opposite = layout[peer]?.[paired];
  const next = set(layout,key,id,value);
  if (opposite?.art && opposite.art!==previous?.art) return next;
  if (!value?.art) return set(next,peer,paired);
  if (opposite?.art===value.art) return next;
  return set(next,peer,paired,{...placement,...opposite,art:value.art});
}

// Fill missing sides only in the working copy. Published layouts and existing projects stay intact.
export function prepareDecorations(layout:Layout) {
  let next = layout;
  for (const [phone,desktop] of variantPairs) {
    for (const id of stickerSlots) {
      const a = layout[phone]?.[id], b = layout[desktop]?.[id];
      const source = a?.art ? a : b;
      if (!source?.art || a?.art && b?.art) continue;
      if (partnerSlot(layout,a?.art ? phone : desktop,id)!==id) continue;
      const to = a?.art ? desktop : phone;
      next = set(next,to,id,{...layout[to]?.[id],art:source.art});
    }
  }
  return next;
}

// The same photo count remains a pair. Other counts are independent compositions.
type Placement = (count:number,desktop:boolean,slot:Layer)=>Tuning;
export function extendCoverArt(layout:Layout,art:Art,place?:Placement,counts:readonly number[]=photoCounts) {
  let next = layout;
  for (const n of counts) {
    const key = variant(false,n);
    const peer = variant(true,n);
    if (stickerSlots.some(id=>layout[key]?.[id]?.art===art || layout[peer]?.[id]?.art===art)) continue;
    const slot = vacantSlot(layout,key);
    if (slot) next = editDecoration(next,key,slot,{...place?.(n,false,slot),art},place?.(n,true,slot));
  }
  return next;
}
