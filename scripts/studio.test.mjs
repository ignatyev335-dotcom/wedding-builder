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

test("every section has one visibility source, including old invitations", async () => {
  const { studioBlockOrder:contentBlockCodes, extraBlockCodes, optionalModules } = await import("@/entities/wedding/model");
  const { blockEnabled, blockTitles, isModule } = await import("../src/features/studio/sections.ts");
  const switchable = [...contentBlockCodes, "FOOTER"];
  assert.ok(!contentBlockCodes.includes("FOOTER"), "the closing line stays pinned");
  assert.deepEqual([...extraBlockCodes, ...optionalModules].sort(), switchable.slice().sort());
  assert.deepEqual(Object.keys(blockTitles).sort(), [...contentBlockCodes].sort());
  for (const code of switchable) {
    const optional = optionalModules.includes(code);
    assert.equal(isModule(code), optional);
    assert.equal(blockEnabled({moduleVisibility:{[code]:false}}, code), !optional);
    assert.equal(blockEnabled({moduleVisibility:{[code]:true}, hiddenBlocks:[code]}, code), optional);
  }
});

test("fixed artwork keeps only cover and music, including saved aliases", async () => {
  const { availableDesignTools } = await import("@/features/studio/sections");
  const { fixedEditions } = await import("@/invitations/registry");
  for (const edition of [...Object.keys(fixedEditions), "AMALFI", "FIELDS", "UZOR", "canvas-123456abcdef"]) {
    assert.deepEqual(availableDesignTools("free", "EDITORIAL", edition), ["templates","cover","music"]);
  }
  assert.deepEqual(availableDesignTools("legacy", "EDITORIAL"), ["templates","cover","date","decor","music"]);
  assert.deepEqual(availableDesignTools("author", "FIREBIRD", "MINIMAL"), ["templates","cover"]);
});

test("only required covers without a real photograph trigger the photo prompt", async () => {
  const { needsCoverPhoto } = await import("@/features/constructor/lib/cover-photo");
  const invitation = {currentTheme:"EDITORIAL", photoComposer:{edition:"MINIMAL"}};
  assert.equal(needsCoverPhoto(invitation), true);
  assert.equal(needsCoverPhoto({...invitation,coverPhoto:"/vowly/landing/cover-2027.webp"}), true);
  assert.equal(needsCoverPhoto({...invitation,heroImageMobile:"/uploads/real.jpg"}), false);
  assert.equal(needsCoverPhoto({...invitation,photoComposer:{edition:"KADR"}}), false);
});

test("Author editions never inherit the free styling tools", async () => {
  const { availableDesignTools } = await import("../src/features/studio/sections.ts");
  assert.deepEqual(availableDesignTools("free","EDITORIAL"),["templates","cover","date","decor","music"]);
  for (const code of ["FIREBIRD","WHISPER"]) {
    assert.deepEqual(availableDesignTools("author",code),["templates","cover"]);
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
  const { retimeCeremony } = await import("../src/features/constructor/lib/ceremony-time.ts");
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
