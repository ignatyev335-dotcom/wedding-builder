import type { Layout, Tuning } from "@/invitations/kadr/layout";

// The first release is editable in the workshop just like an imported design pack.
function sticker(art:Tuning["art"],anchor:NonNullable<Tuning["anchor"]>,x:number,y:number,size:number,angle=0):Tuning {
  return {art,anchor,x,y,size,angle};
}

export const vinylLayout:Layout = {
  phone1:{
    decal1:sticker("vinyl/charm",{target:"strip",point:"sw"},8,-3,92,-18),
    decal2:sticker("vinyl/glint",{target:"strip",point:"ne"},17,2,86,14),
  },
  desktop1:{
    decal1:sticker("vinyl/charm",{target:"strip",point:"sw"},2,-1,105,-18),
    decal2:sticker("vinyl/glint",{target:"strip",point:"ne"},8,1,124,14),
  },
  phone0:{decal1:sticker("vinyl/phones",{target:"background",point:"se"},-23,-23,174,16)},
  desktop0:{decal1:sticker("vinyl/phones",{target:"background",point:"se"},-13,-13,176,16)},
  "phone-GALLERY":{decal1:sticker("vinyl/tape",{target:"picture",point:"se"},-6,-3,111,14)},
  "desktop-GALLERY":{decal1:sticker("vinyl/tape",{target:"picture",point:"se"},-2.5,-1.5,118,14)},
  "phone-FOOTER":{decal1:sticker("vinyl/glint",{target:"background",point:"ne"},-12,12,74,16)},
  "desktop-FOOTER":{decal1:sticker("vinyl/glint",{target:"background",point:"ne"},-10,8,90,16)},
};
