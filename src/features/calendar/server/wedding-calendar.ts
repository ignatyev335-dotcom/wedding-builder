import { createHash } from "node:crypto";

import { ceremonyStart } from "@/features/constructor/ui/theme/invitation-time";

type WeddingCalendarEvent = {
  siteId: string;
  title: string;
  date: Date;
  time: string;
  address: string;
  url: string;
};

function utcStamp(instant: Date) {
  return instant.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}Z$/, "Z");
}

// Share the countdown's Moscow clock, even when the calendar is opened abroad.
// The event ends at midnight after the wedding, not midnight in the guest's zone.
function eventTimes(event: WeddingCalendarEvent) {
  const day = event.date.toISOString().slice(0, 10);
  const start = ceremonyStart(day, event.time || "17:00");
  const end = ceremonyStart(day, "00:00") + 86_400_000;
  return { start: utcStamp(new Date(start)), end: utcStamp(new Date(end)) };
}

function escapeIcs(value: string) {
  return value
    .replaceAll("\\", "\\\\")
    .replace(/\r\n?|\n/g, "\\n")
    .replaceAll(",", "\\,")
    .replaceAll(";", "\\;");
}

// ICS limits physical lines to 75 UTF-8 bytes, including continuation spaces.
function foldLine(line: string) {
  let result = "";
  let size = 0;
  for (const char of line) {
    const bytes = Buffer.byteLength(char);
    if (size + bytes > 75) {
      result += "\r\n ";
      size = 1;
    }
    result += char;
    size += bytes;
  }
  return result;
}

export function buildWeddingIcs(event: WeddingCalendarEvent) {
  const { start, end } = eventTimes(event);
  // One event per site, even after rescheduling. Never put a raw ID or a guest token in the file.
  const uid = createHash("sha256").update("vowly:wedding:" + event.siteId).digest("base64url");
  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Vowly//Wedding Invitation//RU",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    "UID:" + uid + "@vowly.ru",
    "DTSTAMP:" + utcStamp(new Date()),
    "DTSTART:" + start,
    "DTEND:" + end,
    "SUMMARY:" + escapeIcs(event.title),
    "DESCRIPTION:" + escapeIcs("Свадебное приглашение: " + event.url),
    "LOCATION:" + escapeIcs(event.address),
    "URL:" + event.url,
    "END:VEVENT",
    "END:VCALENDAR",
    "",
  ].map(foldLine).join("\r\n");
}

export function buildGoogleCalendarUrl(event: WeddingCalendarEvent) {
  const { start, end } = eventTimes(event);
  const params = new URLSearchParams({
    action: "TEMPLATE",
    text: event.title,
    dates: start + "/" + end,
    details: "Свадебное приглашение: " + event.url,
    location: event.address,
  });

  return "https://calendar.google.com/calendar/render?" + params.toString();
}
