import test from "node:test";
import assert from "node:assert/strict";
import { registerHooks } from "node:module";

registerHooks({
  resolve(name, context, next) {
    if (name.startsWith("@/"))
      return { shortCircuit:true, url:new URL("../src/"+name.slice(2)+".ts",import.meta.url).href };
    return next(name,context);
  },
});
const { calendarStyleCodes, countdownStyleCodes } = await import("@/entities/wedding/model");
const { parseSiteExtras } = await import("@/features/constructor/lib/site-extras");
const { universalCalendar, universalTimer } = await import("@/features/constructor/lib/design-editions");

const additionalCalendars = ["FOLIO", "GATE", "POSTCARD", "SIGNATURE", "TAPESTRY"];
const newCalendars = ["PORCELAIN", "VELLUM", "GARLAND", ...additionalCalendars];
const newTimers = ["HOURGLASS", "CONSTELLATION", "LACE", "PENDANTS", "LEDGER", "PAVILION", "TOAST", "MONOGRAM"];
const paired = ["LETTER","BOTANICAL","ARCH","RIBBON","VOWS","SEAL","PETALS"];
test("the Photo Studio collections offer six new calendars and six new timers, excluding film and reserved art", async () => {
  const { universalCalendars, universalTimers, calendarLabels, timerLabels } =
    await import("@/features/constructor/lib/chronology-collections");
  for (const [choices, codes, labels, distinct, count] of [
    [universalCalendars,calendarStyleCodes,calendarLabels,["VERANDA","HERBARIUM","DUET","KNOT","CAMEO","PLEDGE"],6],
    [universalTimers,countdownStyleCodes,timerLabels,["SONATA","CLOISTER","DEW","CADENCE","SILHOUETTE","VINTAGE"],6],
  ]) {
    assert.equal(choices.length,count);
    assert.equal(new Set(choices).size,count);
    for (const code of distinct) assert.ok(choices.includes(code),code);
    for (const code of ["AUTO","CARVED","FILM","FLIP","TICKET","DATE"]) assert.ok(!choices.includes(code),code);
    for (const code of choices) assert.ok(codes.includes(code) && labels[code],code);
  }
  assert.equal(universalCalendar("CARVED"),"AUTO");
  assert.equal(universalTimer("CARVED"),"AUTO");
  assert.equal(universalCalendar("FILM"),"FILM","already styled invitations must not change");
  assert.equal(universalTimer("FILM"),"FILM","already styled invitations must not change");
});

test("each new calendar and timer survives saved JSON without becoming Auto",async ()=> {
  const { universalCalendars, universalTimers } = await import("@/features/constructor/lib/chronology-collections");
  for (const calendarStyle of [...universalCalendars,...paired,"ALMANAC","PLATE", ...newCalendars]) {
    for (const timerStyle of [...universalTimers,...paired,"PEARL", ...newTimers]) {
      const loaded = parseSiteExtras(JSON.stringify({calendarStyle,timerStyle}));
      assert.equal(loaded.calendarStyle,calendarStyle);
      assert.equal(loaded.timerStyle,timerStyle);
      assert.equal(universalCalendar(loaded.calendarStyle),calendarStyle);
      assert.equal(universalTimer(loaded.timerStyle),timerStyle);
    }
  }
});
