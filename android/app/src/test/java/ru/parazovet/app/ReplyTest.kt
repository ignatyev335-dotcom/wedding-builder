package ru.parazovet.app

import org.junit.Assert.*
import org.junit.Test

class ReplyTest {
    @Test fun noNotificationForPendingOrOldReplies() {
        val existing = Guest("one", "Олег", "DECLINED", replied = "2027-01-01T10:00:00.000Z")
        val pending = Guest("two", "Катя", "PENDING", replied = "2027-01-01T11:00:00.000Z")
        val from = lastReply(listOf(existing))
        assertEquals(from, lastReply(listOf(pending, existing)))
        assertEquals("", lastReply(listOf(pending)))
        assertTrue(lastReply(listOf(existing, pending.copy(status = "ACCEPTED"))) > from)
        assertFalse(lastReply(listOf(existing)).contains("Олег"))
    }
}
