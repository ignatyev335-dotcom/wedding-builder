import test from "node:test";
import assert from "node:assert/strict";
import { chapterOrder, monthGrid, directions, giftDestination, resolveCalendarStyle, resolveCountdownStyle, weekStrip } from "./guest-flow.ts";

test("experience and item gifts open their own links, reserving old payment links for unlinked experiences", () => {
  const fallback = "https://example.test/legacy";
  for (const type of ["ITEM", "EXPERIENCE"]) {
    assert.equal(giftDestination({ type, url: " https://example.test/gift " }, fallback), "https://example.test/gift");
    assert.equal(giftDestination({ type, url: "" }, ""), undefined);
    assert.equal(giftDestination({ type, url: "not a link" }, fallback), undefined);
  }
  assert.equal(giftDestination({ type: "EXPERIENCE", url: "" }, fallback), fallback);
  assert.equal(giftDestination({ type: "ITEM", url: "" }, fallback), undefined);
});

test("configured chapters lead, hidden chapters disappear, visible extras remain in source order", () => {
  assert.deepEqual(chapterOrder(
    ["RSVP", "MAP", "TRANSFER", "MAP"],
    ["TIMELINE", "MAP", "FAQ", "RSVP"],
  ), ["RSVP", "MAP", "TIMELINE", "FAQ"]);
});

test("Monday-first invitation calendar in leap years and across year boundary", () => {
  const leap = monthGrid(new Date("2028-02-29T12:00:00Z"));
  assert.equal(leap.length, 35);
  assert.equal(leap[0], null);
  assert.equal(leap[29], 29);
  assert.equal(monthGrid(new Date("2027-08-14T12:00:00Z"))[6], 1);
  assert.equal(monthGrid(new Date("2028-01-01T12:00:00Z"))[5], 1);
});

test("the widget has one plain pin, while directions use reversed coordinates and no search popup", () => {
  const exact = directions("Усадьба", 55.704, 37.44);
  const widget = new URL(exact.embed);
  assert.equal(widget.origin, "https://yandex.ru");
  assert.equal(widget.pathname, "/map-widget/v1/");
  assert.deepEqual(widget.searchParams.getAll("pt"), ["37.44,55.704"]);
  assert.equal(widget.searchParams.get("ll"), "37.44,55.704");
  assert.deepEqual([...widget.searchParams.keys()].sort(), ["l", "ll", "pt", "z"]);
  assert.equal(new URL(exact.route).searchParams.get("rtext"), "~55.704,37.44");
  assert.equal(new URL(directions("", 0, 0).embed).searchParams.get("pt"), "0,0");
});

test("partial or invalid coordinates leave an encoded external address, never an embedded search card", () => {
  const address = "Сад & Парк № 2 + зал #3";
  for (const [lat, lon] of [[null, 37], [55, null], [NaN, 0], [91, 23], [-15, -181], ["55", 37]]) {
    const fallback = directions(address, lat, lon);
    assert.equal(new URL(fallback.route).searchParams.get("text"), address);
    assert.equal(fallback.embed, null);
  }
});

test("the strip shows one Monday–Sunday week, including adjacent months and leap day in UTC", () => {
  const dates = (stamp) => weekStrip(new Date(stamp)).map((date) => date.toISOString().slice(0, 10));
  assert.deepEqual(dates("2028-01-01T23:59:59Z"), [
    "2027-12-27", "2027-12-28", "2027-12-29", "2027-12-30", "2027-12-31", "2028-01-01", "2028-01-02",
  ]);
  assert.deepEqual(dates("2028-03-05T00:00:00Z"), [
    "2028-02-28", "2028-02-29", "2028-03-01", "2028-03-02", "2028-03-03", "2028-03-04", "2028-03-05",
  ]);
  assert.equal(dates("2028-02-28T12:00Z")[0], "2028-02-28");
});

test("calendar defaults keep the original theme; any explicit layout survives a theme change", () => {
  assert.equal(resolveCalendarStyle("EDITORIAL"), "DATE");
  assert.equal(resolveCalendarStyle("EDITORIAL", "AUTO"), "DATE");
  assert.equal(resolveCalendarStyle("CLASSIC"), "MONTH");
  assert.equal(resolveCalendarStyle("BOTANICAL", "AUTO"), "MONTH");
  for (const style of ["MONTH", "DATE", "STRIP"]) {
    for (const theme of ["EDITORIAL", "BOTANICAL", "MINIMAL"]) {
      assert.equal(resolveCalendarStyle(theme, style), style);
    }
  }
});

test("only explicit AUTO restyles the timer when themes change; old snapshots keep MINIMAL", () => {
  for (const [theme, expected] of [["EDITORIAL", "FLIP"], ["BOTANICAL", "TILES"], ["CLASSIC", "MINIMAL"]]) {
    assert.equal(resolveCountdownStyle(theme, "AUTO"), expected);
    assert.equal(resolveCountdownStyle(theme), "MINIMAL");
    for (const style of ["MINIMAL", "TILES", "FLIP"]) {
      assert.equal(resolveCountdownStyle(theme, undefined, style), style);
      assert.equal(resolveCountdownStyle(theme, style, "TILES"), style);
      assert.equal(resolveCountdownStyle(theme, "AUTO", style), expected);
    }
  }
});

test("seven distinct options per clock survive a theme change; AUTO can match a genre", () => {
  const timers = ["MINIMAL","TILES","FLIP","CRYSTAL","FILM","CARVED","DIAL"];
  const calendars = ["MONTH","DATE","STRIP","FILM","CARVED","TICKET","ORBIT"];
  for (const theme of ["CLASSIC","FOLK","CINEMA","PEARL"]) {
    for (const style of timers) assert.equal(resolveCountdownStyle(theme, style),style);
    for (const style of calendars) assert.equal(resolveCalendarStyle(theme, style),style);
  }
  assert.equal(resolveCalendarStyle("FOLK","AUTO"),"CARVED");
  assert.equal(resolveCountdownStyle("FOLK","AUTO"),"CARVED");
  assert.equal(resolveCalendarStyle("CINEMA","AUTO"),"FILM");
  assert.equal(resolveCountdownStyle("CINEMA","AUTO"),"FILM");
  assert.equal(resolveCountdownStyle("PEARL","AUTO"),"CRYSTAL");
  assert.equal(resolveCountdownStyle("FOLK"),"MINIMAL");
});
