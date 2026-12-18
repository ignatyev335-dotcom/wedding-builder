import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { registerHooks } from "node:module";

registerHooks({
  resolve(name, context, next) {
    if (name.startsWith("@/")) {
      return { shortCircuit:true, url:new URL("../src/" + name.slice(2) + ".ts", import.meta.url).href };
    }
    return next(name, context);
  },
});

test("Author editions never inherit the free styling tools", async () => {
  const { designSectionsFor } = await import("../src/features/studio/sections.ts");
  assert.deepEqual(designSectionsFor("free","EDITORIAL",true),["templates","cover","date","decor","music"]);
  for (const code of ["FIREBIRD","WHISPER"]) {
    assert.deepEqual(designSectionsFor("author",code,true),["templates","cover"]);
  }
});

test("both editor routes converge on the authenticated studio", async () => {
  const page = await readFile(new URL("../src/app/builder/[siteId]/page.tsx", import.meta.url), "utf8");
  const legacy = await readFile(new URL("../src/app/constructor/page.tsx", import.meta.url), "utf8");
  assert.match(page, /isSiteOwnerOrAdmin\(user, siteId\)/);
  assert.match(page, /<WeddingStudio/);
  assert.match(legacy, /redirect\(studioDestination\(/);
  const { studioDestination } = await import("../src/features/studio/sections.ts");
  assert.equal(studioDestination(undefined), "/create");
  assert.equal(studioDestination("a", "guests"), "/builder/a?tab=guests");
  assert.equal(studioDestination("a", "crew"), "/builder/a?tab=guests&section=day");
  assert.equal(studioDestination("a", "styles"), "/builder/a?tab=design&section=decor");
  assert.equal(studioDestination("a", "music"), "/builder/a?tab=design&section=music");
  assert.equal(studioDestination("a", "design", "date"), "/builder/a?tab=design&section=date");
  assert.equal(studioDestination("a", ["design"], ["cover"]), "/builder/a?tab=design&section=cover");
  assert.equal(studioDestination("a", "design", "nonsense"), "/builder/a?tab=design");
  assert.equal(studioDestination("a", "media", "gallery"), "/builder/a?tab=media&section=gallery");
  assert.equal(studioDestination("a", "media"), "/builder/a?tab=media");
  assert.equal(studioDestination("a", "guests", "rsvp"), "/builder/a?tab=guests&section=rsvp");
  assert.equal(studioDestination("a", "guests", "list"), "/builder/a?tab=guests&section=list");
  assert.equal(studioDestination("a", "guests", ["add", "rsvp"]), "/builder/a?tab=guests&section=add");
  assert.equal(studioDestination("a", "guests", "day"), "/builder/a?tab=guests&section=day");
  assert.equal(studioDestination("a", "guests", "add&tab=publish"), "/builder/a?tab=guests");
  assert.equal(studioDestination("a", "invalid"), "/builder/a");
  assert.equal(studioDestination("..", "guests"), "/create");
  assert.equal(studioDestination("a/%/", "music"), "/create");
});

test("reordering a visible block skips hidden sections, without dropping them", async () => {
  const { moveBlock } = await import("../src/features/studio/sections.ts");
  const order = ["MAP", "FAQ", "TRANSFER", "TIMELINE", "RSVP"];
  const visible = (id) => !["FAQ", "TRANSFER"].includes(id);
  assert.equal(moveBlock(order, "MAP", 1, visible), "TIMELINE");
  assert.equal(moveBlock(order, "TIMELINE", -1, visible), "MAP");
  assert.equal(moveBlock(order, "MAP", -1, visible), null);
  assert.equal(moveBlock(order, "FAQ", 1, visible), "TRANSFER");
  assert.equal(moveBlock(order, "RSVP", 1, visible), null);
  assert.deepEqual(order, ["MAP", "FAQ", "TRANSFER", "TIMELINE", "RSVP"]);
});

test("changing ceremony time keeps the default schedule consistent, not a bespoke one", async () => {
  const { retimeCeremony } = await import("../src/features/studio/sections.ts");
  const event = { id: "ceremony", time: "16:30", title: "Церемония" };
  const transfer = { id: "arrival", time: "16:30", title: "Трансфер" };
  const schedule = [event, transfer];
  const result = retimeCeremony(schedule, "16:30", "17:45");
  assert.deepEqual(result.map(({time}) => time), ["17:45", "16:30"]);
  assert.equal(result[1], transfer);
  assert.equal(event.time, "16:30");
  assert.equal(retimeCeremony(schedule, "19:00", "17:45"), schedule);
  assert.equal(retimeCeremony(schedule, "16:30", ""), schedule);
});
