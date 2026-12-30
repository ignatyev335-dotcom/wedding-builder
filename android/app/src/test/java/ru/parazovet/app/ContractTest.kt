package ru.parazovet.app

import org.json.JSONObject
import org.junit.Assert.*
import org.junit.Test

class ContractTest {
    @Test fun invitationDateWorksOfflineWithoutOverwritingSharedPlans() {
        val wedding = "2027-01-14".date()!!
        val project = Project("site", "Имена пары", "DRAFT", wedding)
        val draft = Snapshot().chooseProject(project)
        val json = draft.json()
        assertFalse(json.toString().contains(project.names))
        val offline = snapshotFrom(json)
        assertEquals(wedding, offline.projectDate)
        assertEquals("2027-01-13", tasks(offline.schedule()).last().due.toString())
        assertFalse(offline.plan(Tool.TASKS).dirty)
        assertNull(offline.plan(Tool.TASKS).values["wedding"])
        val own = offline.withPlan(Tool.TASKS, Plan().edit(mapOf("wedding" to "2027-08-03")))
        assertEquals("2027-08-03", own.schedule()["wedding"])
        assertNull(offline.chooseProject(null).schedule()["wedding"])
        assertFalse(offline.copy(notifications = true).chooseProject(project.copy(id = "new")).notifications)
        assertTrue(offline.copy(notifications = true).chooseProject(project.copy(date = null)).notifications)
        json.remove("projectDate")
        assertNull(snapshotFrom(json).projectDate)
    }

    @Test fun importingOfflinePlansKeepsAccountEditsAndRemovesOnlyTransferredTools() {
        val saved = Snapshot("owner", "site", mapOf(Tool.MONEY to Plan(mapOf("3" to "70"), 2),
            Tool.TASKS to Plan(mapOf("item:12" to "Такси"), 4)))
        val draft = Snapshot(plans = mapOf(Tool.MONEY to Plan().edit(mapOf("3" to "50")),
            Tool.TASKS to Plan().edit(mapOf("done:Выбрать дату" to "yes"))))
        val result = saved.importDraft(draft)
        assertEquals(setOf(Tool.MONEY), result.pending.keys)
        assertEquals("70", result.snapshot.plan(Tool.MONEY).values["3"])
        assertEquals("50", result.pending[Tool.MONEY]?.plan?.values?.get("3"))
        assertEquals("Такси", result.snapshot.plan(Tool.TASKS).values["item:12"])
        assertEquals("yes", result.snapshot.plan(Tool.TASKS).values["done:Выбрать дату"])
        assertTrue(result.snapshot.plan(Tool.TASKS).dirty)
        assertThrows(IllegalArgumentException::class.java) { saved.importDraft(draft.copy(owner = "other")) }
        assertThrows(IllegalArgumentException::class.java) { result.snapshot.importDraft(draft) }
    }

    @Test fun browserFallbackNeverSendsProjectIdsOrPrivateQueryStrings() {
        val links = Links("https://parazovet.ru")
        for (page in listOf("/create?theme=in-frame", "/demo/sladko", "/privacy#android", "/#templates", "/tools/payments")) {
            assertEquals(links.origin + page, links.forBrowser(page))
        }
        for (path in listOf("/builder/private-id", "//other.invalid", "/demo/a?guest=token", "/dashboard/plan?project=id")) {
            assertEquals(links.origin + "/login?next=/dashboard", links.forBrowser(path))
        }
    }

    @Test fun guestExportIsRestrictedToOneVerifiedProjectAndTheWebsite() {
        val links = Links("https://parazovet.ru")
        val path = "/api/wedding-sites/id-1/guests/export"
        assertEquals("id-1", links.exportId(links.origin + path))
        assertNull(links.exportId("https://other.example" + path))
        assertNull(links.exportId(links.origin + path + "?id=other"))
        assertNull(links.exportId(links.origin + path.replace("id-1", "../something")))
    }

    @Test fun onlyExactOriginAndValidPublicationPathsCanReceiveSessionOrBeShared() {
        val links = Links("https://parazovet.ru")
        assertTrue(links.internal("https://parazovet.ru/builder/ABC?tab=guests"))
        for (bad in listOf("https://parazovet.ru.evil.test/", "http://parazovet.ru/",
            "https://parazovet.ru:8443/", "https://parazovet.ru@evil.test/", "file:///data/app",
            "javascript:alert(1)", "https://evil.test@parazovet.ru/")) assertFalse(links.internal(bad))
        val live = JSONObject().put("status", "PUBLISHED").put("publicPath", "/wedding/a-b")
        assertEquals("https://parazovet.ru/wedding/a-b", links.publicUrl(live))
        assertNull(links.publicUrl(live.put("status", "ARCHIVED")))
        live.put("status", "PUBLISHED")
        for (path in listOf("//evil.test", "/wedding/../../admin", "/wedding/person?guest=token",
            "/wedding/x#admin", "/wedding/%2F", "/builder/private")) assertNull(links.publicUrl(live.put("publicPath", path)))
        assertNull(links.publicUrl(live.put("publicPath", JSONObject.NULL)))
    }

    @Test fun localSnapshotContainsNeitherGuestLinksNorLoginCookiesAndRestoresBase() {
        val plan = Plan(mapOf("3" to "200"), 5).edit(mapOf("3" to "300"))
        val snapshot = Snapshot("owner", "project", mapOf(Tool.MONEY to plan), notifications = true)
        val serialized = snapshot.json().toString()
        assertEquals(snapshot, snapshotFrom(JSONObject(serialized)))
        assertFalse(serialized.contains("guest="))
        assertFalse(serialized.contains("cookie"))
        assertTrue(snapshotFrom(JSONObject(serialized)).plan(Tool.MONEY).dirty)
    }

    @Test fun sitePlanIgnoresEmptyFieldsAndPreservesCustomKeys() {
        val response = JSONObject("""{"owner":"user","plans":{"budget":{"revision":3,"values":{"3":"","expense:42":"Шары","cost:42":"120"}}}}""")
        val plan = parsePlans(response, "user").getValue(Tool.MONEY)
        assertEquals(3, plan.revision)
        assertEquals(120, budget(plan.values).expenses)
        assertFalse(plan.dirty)
        assertEquals(null, plan.values["3"])
        assertThrows(ChangedSession::class.java) { parsePlans(response, "other") }
    }

    @Test fun responsesContainTheRightNamesAndNoPrivatePhoneOrLetter() {
        val guest = parseGuest(JSONObject("""{"id":"id","name":"Аня","isCouple":true,"partnerName":"Юра",
            "status":"ACCEPTED","attendanceChoice":"PARTNER","phone":"secret","personalLetter":"private",
            "partnerFoodPreference":"Рыба","foodPreference":"Мясо","transportPreference":"TRANSFER",
            "magicToken":null,"respondedAt":"2028-04-04"}"""))
        assertEquals("Юра", guest.attending)
        assertTrue(guest.details.any { it.contains("Рыба") })
        assertFalse(guest.toString().contains("Мясо"))
        assertFalse(guest.toString().contains("private"))
        assertFalse(guest.toString().contains("secret"))
        assertNull(guest.token)
    }
}
