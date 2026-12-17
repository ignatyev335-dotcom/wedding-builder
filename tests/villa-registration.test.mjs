import test from "node:test";
import assert from "node:assert/strict";
import {registerHooks} from "node:module";
import {existsSync, readFileSync, readdirSync} from "node:fs";
const src = new URL("../src/", import.meta.url);
registerHooks({resolve(specifier, context, next) {
  return specifier.startsWith("@/")
    ? {url:new URL(specifier.slice(2)+".ts",src).href,shortCircuit:true}
    : next(specifier, context);
}});
const {themeCodes,tieredDesignPolicy}=await import("@/entities/wedding/model");
const {blankDraft,projectPayload}=await import("@/app/create/draft");
const {getEditorialTheme,selectableEditorialThemes,isPhotoTheme,requiresCoverPhoto}=await import("@/features/onboarding/lib/editorial-themes");
const {makeEditorialDemo}=await import("@/features/onboarding/lib/editorial-demo");
const {effectiveDesign}=await import("@/features/constructor/lib/design-editions");

test("Villa Toscana keeps its code and optional portraits outside the new project picker",()=>{
  const villa=getEditorialTheme("villa-toscana");
  assert.equal(villa?.code,"VILLA_TOSCANA");
  assert.equal(selectableEditorialThemes.includes(villa),false);
  assert.ok(themeCodes.includes(villa.code));
  assert.equal(isPhotoTheme(villa.code),true);
  assert.equal(requiresCoverPhoto(villa.code),false);
  const payload=projectPayload({...blankDraft(villa.slug),partnerOneName:"Александра",partnerTwoName:"Константин",acceptedTerms:true,weddingDate:"2027-08-15"});
  assert.ok(payload.success);
  assert.equal(payload.data.theme,"EDITORIAL");
  assert.equal(makeEditorialDemo(villa).currentTheme,"VILLA_TOSCANA");
});
test("Villa Toscana never uses the supplied demonstration photos as part of the production design",()=>{
  const villa=getEditorialTheme("villa-toscana");
  assert.ok(villa);
  const demo=makeEditorialDemo(villa);
  const actualDraft={...demo,siteId:"fictional-project",coverPhoto:null,heroImageDesktop:null,heroImageMobile:null};
  const fixed=effectiveDesign({...actualDraft,designPolicy:tieredDesignPolicy,calendarStyle:"CARVED",timerStyle:"FLIP",coverFont:"CAVEAT"},"VILLA_TOSCANA");
  for (const key of ["coverPhoto","heroImageDesktop","heroImageMobile","coverFont"]) assert.equal(fixed[key],null,key);
  assert.equal(fixed.calendarStyle,"AUTO");
  assert.equal(fixed.timerStyle,"AUTO");
  assert.equal(demo.coverPhoto,null);
  assert.ok(existsSync(new URL("../public/vowly/villa/villa-landscape.svg",import.meta.url)));
  assert.ok(readdirSync(new URL("../public/vowly/villa/",import.meta.url)).every(n=>!/^demo-.*\.(jpe?g|webp|png)$/i.test(n)));
  const schema=readFileSync(new URL("../prisma/schema.prisma",import.meta.url),"utf8");
  assert.match(schema,/^  VILLA_TOSCANA$/m);
});
