import assert from "node:assert/strict";
import {registerHooks} from "node:module";
import test from "node:test";

registerHooks({resolve(name, context, next) {
  if (name.startsWith("@/")) return {shortCircuit:true,url:new URL("../src/"+name.slice(2)+".ts",import.meta.url).href};
  return next(name,context);
}});
const {parseSiteExtras} = await import("@/features/constructor/lib/site-extras");
const {guestRsvpSettings,rsvpText} = await import("@/entities/wedding/questionnaire");

test("built-in prompts round-trip independently of switches, retaining defaults for blank and invalid input", () => {
  const data = parseSiteExtras(JSON.stringify({rsvpQuestionSettings:{
    plusOne:false, food:false, mealOptions:["Паста","Салат"], labels:{
      food:"  Что подать к ужину? ", transfer:"Автобус от отеля", ownCar:" ", alcohol:9,
      irrelevant:"Never rendered", music:"𝄞".repeat(240),
    },
  }})).rsvpQuestionSettings;
  assert.equal(data.food,false);
  assert.deepEqual(Object.keys(data.labels).sort(),["food","music","transfer"]);
  assert.equal(rsvpText(data,"food","Меню"),"Что подать к ужину?");
  assert.equal(rsvpText(data,"ownCar","На своей машине"),"На своей машине");
  assert.equal(Array.from(data.labels.music).length,160);
  assert.deepEqual(parseSiteExtras(JSON.stringify({rsvpQuestionSettings:data})).rsvpQuestionSettings,data);
});
test("older invitations retain their language defaults without injecting labels", () => {
  const data=parseSiteExtras(JSON.stringify({rsvpQuestionSettings:{food:false}})).rsvpQuestionSettings;
  assert.equal(data.labels,undefined);
  assert.equal(rsvpText(data,"attendance","Will you attend?"),"Will you attend?");
});

test("publishing never exposes custom wording of switched-off questions", () => {
  const settings = parseSiteExtras(JSON.stringify({rsvpQuestionSettings:{
    food:false, mealOptions:["Паста"], labels:{food:"Hidden", attendance:"Public", allergies:"Hidden allergy"},
  }})).rsvpQuestionSettings;
  assert.deepEqual(guestRsvpSettings(settings,true).labels,{attendance:"Public"});
  assert.equal(guestRsvpSettings(settings,true).mealOptions,undefined);
  assert.equal(guestRsvpSettings(settings,false).labels,undefined);
  assert.equal(settings.labels.food,"Hidden");
});

test("the two studio entry points read the same title, including an older heading override", async () => {
  const { attendanceDefaults, attendanceHeading, updateRsvpLabels } = await import("@/invitations/attendance");
  const source = { currentTheme:"EDITORIAL", photoComposer:{edition:"IRIS"},
    blockHeadings:{ RSVP:"Придёте на ужин?", WELCOME:"Родные!" },
    rsvpQuestionSettings:{ food:true, labels:{ attendance:"Сможете приехать?", food:"Что вам приготовить?" } } };
  assert.equal(attendanceHeading(source), "Придёте на ужин?");
  const edit = changes => ({ ...source, ...updateRsvpLabels(source, changes) });
  assert.equal(attendanceHeading(edit({couple:"Ответьте до июня"})), "Придёте на ужин?");
  const result = edit({attendance:"Вечер вместе?"});
  assert.equal(attendanceHeading(result), "Вечер вместе?");
  assert.equal(result.blockHeadings.WELCOME, "Родные!");
  assert.equal(result.rsvpQuestionSettings.labels.food, "Что вам приготовить?");
  const reset = edit({attendance:undefined,couple:undefined});
  assert.equal(attendanceHeading(reset), undefined);
  assert.equal(reset.rsvpQuestionSettings.food, true);
  assert.equal(attendanceHeading(source), "Придёте на ужин?");
  for (const archived of ["TEREM","VILLA","WIND","VINYL","DUET","canvas-0123456789ab",undefined]) {
    assert.equal(attendanceDefaults(archived), undefined);
  }
});
