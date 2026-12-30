package ru.parazovet.app

import org.junit.Assert.*
import org.junit.Test
import java.time.LocalDate

class PlannerTest {
    @Test fun banquetFeesAndReserveFollowWebsiteAndIgnoreRemovedExpenses() {
        val b = budget(mapOf("0" to "200000", "1" to "25", "2" to "4000", "service" to "10",
            "3" to "20000", "expense:10" to "Кольца", "cost:10" to "20000",
            "cost:11" to "999", "reserve" to "5", "paid" to "50000"))
        assertEquals(100000L, b.banquet)
        assertEquals(10000L, b.service)
        assertEquals(150000L, b.expenses)
        assertEquals(7500L, b.reserve)
        assertEquals(42500L, b.balance)
        assertEquals(100000L, b.due)
        assertEquals(0L, b.over)
    }

    @Test fun averageCostIncludesReserveAndRoundsLikeTheWebsite() {
        assertNull(budget(emptyMap()).perGuest)
        assertNull(budget(mapOf("1" to "0", "3" to "50")).perGuest)
        assertEquals(53L, budget(mapOf("1" to "2", "3" to "100", "reserve" to "5")).perGuest)
        assertEquals(33L, budget(mapOf("1" to "3", "3" to "100", "paid" to "80")).perGuest)
    }

    @Test fun moneyHandlesMaximumAndRoundsHalfUp() {
        assertEquals(1L, budget(mapOf("3" to "5", "reserve" to "10")).reserve)
        assertEquals(3999999960000L, budget(mapOf("1" to "10000", "2" to "99999999",
            "service" to "100", "reserve" to "100")).total)
        assertEquals(99L, budget(mapOf("paid" to "99")).over)
        assertFalse(validAmount("1", "10001"))
        assertFalse(validAmount("service", "101"))
        assertFalse(validAmount("2", "-1"))
        assertTrue(validAmount("3", ""))
    }

    @Test fun checklistUsesServerKeysLeapDayAndExplicitDeadlines() {
        val items = tasks(mapOf("wedding" to "2028-03-01", "done:Выбрать дату" to "yes",
            "item:42" to "Забрать букет", "date:item:42" to "2028-02-25", "item:7" to ""))
        assertEquals(15, items.size)
        assertTrue(items.single { it.id == "Выбрать дату" }.done)
        assertEquals(LocalDate.parse("2028-02-29"), items.single { it.id == "Собрать документы и кольца" }.due)
        assertEquals("2028-02-25", items.single { it.id == "item:42" }.due.toString())
        assertNull(tasks(emptyMap()).first().due)
        assertEquals("11 дней", dayCount(11))
        assertEquals("21 день", dayCount(21))
        assertEquals("102 дня", dayCount(102))
    }

    @Test fun peopleAreCountedBySeatsAndMixedRepliesAreSplit() {
        val rows = listOf(Guest("1", "А", "PENDING", partner = "Б"),
            Guest("2", "В", "ACCEPTED", partner = "Г", choice = "PARTNER"),
            Guest("3", "Д", "ACCEPTED", plusOne = true), Guest("4", "Е", "DECLINED"))
        assertEquals(Seats(accepted = 3, pending = 2, declined = 2), seats(rows))
        assertEquals("Г", rows[1].attending)
    }

    @Test fun oneOfTwoAttendingShowsEachPersonInTheirOwnFilter() {
        val pair = Guest("1", "Алексей", "ACCEPTED", partner = "Юлия", choice = "PARTNER")
        val other = Guest("2", "Аня", "ACCEPTED", partner = "Иван", choice = "PRIMARY")
        val guests = listOf(pair, other, Guest("3", "Анна", "PENDING"), Guest("4", "Алла", "DECLINED"))
        assertEquals(4, guestRows(guests, "", GuestFilter.ALL).size)
        assertEquals(listOf(pair, other), guestRows(guests, "", GuestFilter.YES))
        assertEquals("Алексей", pair.absent)
        assertEquals("Иван", other.absent)
        assertEquals(listOf(pair, other, guests.last()), guestRows(guests, "", GuestFilter.NO))
        assertEquals(listOf(pair), guestRows(guests, "  алекС ", GuestFilter.NO))
        assertTrue(guestRows(guests, "Юлия", GuestFilter.NO).isEmpty())
        assertTrue(guestRows(guests, "Иван", GuestFilter.YES).isEmpty())
        assertEquals(listOf(guests[2]), guestRows(guests, "", GuestFilter.PENDING))
    }

    @Test fun offlineChangesMergeWithUnrelatedEditsButNeverSilentlyOverwrite() {
        val base = mapOf("3" to "100", "4" to "200")
        val edited = Plan(base, revision = 2).edit(mapOf("3" to "125"))
        assertTrue(edited.dirty)
        val remote = Plan(base + ("4" to "225"), revision = 3)
        val merged = edited.reconcile(remote)
        assertTrue(merged.conflicts.isEmpty())
        assertEquals(mapOf("3" to "125", "4" to "225"), merged.plan.values)
        assertEquals(3, merged.plan.revision)
        assertTrue(merged.plan.dirty)
        val conflict = edited.reconcile(Plan(mapOf("3" to "50"), revision = 4))
        assertEquals(setOf("3"), conflict.conflicts)
        assertFalse(edited.reconcile(Plan(edited.values, revision = 4)).plan.dirty)
        assertFalse(edited.edit(mapOf("3" to "100")).dirty)
    }

    @Test fun clearingAndEditingOneCustomItemIsAConflict() {
        val original = mapOf("item:7" to "Торт")
        val deleted = Plan(original, revision = 1).edit(mapOf("item:7" to ""))
        val other = Plan(original + ("done:item:7" to "yes"), revision = 2)
        assertTrue(deleted.reconcile(other).conflicts.isNotEmpty())
    }
}
