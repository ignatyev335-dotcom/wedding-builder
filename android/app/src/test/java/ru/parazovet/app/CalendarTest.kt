package ru.parazovet.app

import org.junit.Assert.*
import org.junit.Test
import java.time.Instant
import java.time.LocalDate
import java.time.ZoneId
import java.util.UUID

class CalendarTest {
    private val date = LocalDate.of(2027, 1, 13)
    private val zone = ZoneId.of("Europe/Moscow")

    @Test fun calendarUsesTheSameLocalHourInTheFileAndInTheAndroidEditor() {
        val event = CalendarEvent(" Примерить платье ", date, zone)
        val stamp = Instant.parse("2026-12-30T12:05:55Z")
        val id = UUID.fromString("12345678-4321-4123-a123-123456789abc")
        val calendar = event.ics(stamp, id)
        assertEquals(Instant.parse("2027-01-13T07:00:00Z"), event.begin)
        assertEquals(event.begin.plusSeconds(3600), event.end)
        assertTrue(calendar.startsWith("BEGIN:VCALENDAR\r\nVERSION:2.0\r\n"))
        assertTrue(calendar.contains("UID:$id@parazovet.ru\r\nDTSTAMP:20261230T120555Z\r\n"))
        assertTrue(calendar.contains("DTSTART:20270113T070000Z\r\nDTEND:20270113T080000Z\r\n"))
        assertTrue(calendar.endsWith("SUMMARY:Примерить платье\r\nEND:VEVENT\r\nEND:VCALENDAR\r\n"))
    }

    @Test fun longTitlesAreFoldedWithoutBreakingUtf8OrAddingProperties() {
        val title = "Выбрать цветы, розы; \\ \r\nATTENDEE:abc " + "🌷 и пионы ".repeat(9)
        val text = CalendarEvent(title, date, zone).ics()
        assertTrue(text.split("\r\n").all { it.encodeToByteArray().size <= 75 })
        assertFalse(text.contains("\r\nATTENDEE:"))
        assertFalse(text.contains('\uFFFD'))
        val summary = text.replace("\r\n ", "").substringAfter("SUMMARY:").substringBefore("\r\n")
        assertEquals("Выбрать цветы\\, розы\\; \\\\ \\nATTENDEE:abc " + "🌷 и пионы ".repeat(9).trimEnd(), summary)
    }
}
