package ru.parazovet.app

import java.time.Instant
import java.time.LocalDate
import java.time.ZoneId
import java.time.ZoneOffset
import java.time.format.DateTimeFormatter
import java.util.Locale
import java.util.UUID

private val utc = DateTimeFormatter.ofPattern("uuuuMMdd'T'HHmmss'Z'", Locale.ROOT).withZone(ZoneOffset.UTC)

// Both the external editor and the local iCalendar file refer to the same hour.
internal class CalendarEvent(label: String, date: LocalDate, zone: ZoneId = ZoneId.systemDefault()) {
    val title = label.trim()
    val begin: Instant = date.atTime(10, 0).atZone(zone).toInstant()
    val end: Instant = begin.plusSeconds(3600)

    fun ics(now: Instant = Instant.now(), id: UUID = UUID.randomUUID()): String {
        val text = title.replace("\\", "\\\\").replace(",", "\\,").replace(";", "\\;")
            .replace("\r\n", "\n").replace('\r', '\n').replace("\n", "\\n")
        return listOf(
            "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Para Zovet//Planner//RU", "BEGIN:VEVENT",
            "UID:$id@parazovet.ru", "DTSTAMP:" + utc.format(now), "DTSTART:" + utc.format(begin),
            "DTEND:" + utc.format(end), fold("SUMMARY:$text"), "END:VEVENT", "END:VCALENDAR"
        ).joinToString("\r\n", postfix = "\r\n")
    }
}

// RFC 5545 section 3.1 counts UTF-8 bytes, including the space on a continued line.
private fun fold(line: String): String = buildString {
    var used = 0
    var i = 0
    while (i < line.length) {
        val end = i + Character.charCount(line.codePointAt(i))
        val symbol = line.substring(i, end)
        val size = symbol.encodeToByteArray().size
        if (used + size > 75) {
            append("\r\n ")
            used = 1
        }
        append(symbol)
        used += size
        i = end
    }
}
