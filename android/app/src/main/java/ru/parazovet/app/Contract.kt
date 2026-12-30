package ru.parazovet.app

import org.json.JSONObject
import java.io.IOException
import java.net.URI
import java.time.LocalDate

class ChangedSession : IOException()
class ServerError(val code: Int, val hint: String) : IOException()

private val identifier = Regex("[A-Za-z0-9_-]{1,128}")
fun checkedId(input: String) = input.also { require(identifier.matches(it)) }
fun JSONObject.string(key: String) = opt(key) as? String ?: ""
fun JSONObject.items(key: String) = getJSONArray(key).let { array -> List(array.length()) { array.getJSONObject(it) } }

class Links(val origin: String) {
    fun forBrowser(path: String): String {
        val public = path in setOf("/", "/#templates", "/articles", "/support", "/tools", "/tools/payments",
            "/privacy", "/privacy#android", "/terms", "/create") ||
            path.matches(Regex("/(demo/|create[?]theme=)[a-z0-9-]{1,96}"))
        return origin + if (public) path else "/login?next=/dashboard"
    }

    fun exportId(url: String): String? = if (!url.startsWith(origin)) null else
        Regex("/api/wedding-sites/([A-Za-z0-9_-]{1,128})/guests/export")
            .matchEntire(url.removePrefix(origin))?.groupValues?.get(1)

    private val base = URI(origin)
    fun internal(url: String): Boolean = runCatching {
        val uri = URI(url)
        uri.scheme == base.scheme && uri.rawAuthority == base.rawAuthority && uri.host == base.host
    }.getOrDefault(false)

    fun publicUrl(state: JSONObject): String? {
        val path = state.string("publicPath")
        if (state.string("status") != "PUBLISHED" || !path.matches(Regex("/wedding/[A-Za-z0-9_-]+"))) return null
        return origin + path
    }
}

fun accountFrom(json: JSONObject) = Account(
    checkedId(json.getString("owner")), json.getBoolean("anonymous"),
    json.items("projects").map {
        Project(checkedId(it.getString("id")), it.getString("names"), it.getString("status"), it.string("date").date())
    }
)

private fun JSONObject.fields(): Fields = keys().asSequence().associateWith { getString(it) }.filterValues { it.isNotEmpty() }

fun parsePlans(json: JSONObject, owner: String): Map<Tool, Plan> {
    if (json.getString("owner") != owner) throw ChangedSession()
    val plans = json.getJSONObject("plans")
    return Tool.entries.associateWith { tool ->
        val item = plans.optJSONObject(tool.key)
        if (item == null) Plan() else Plan(item.getJSONObject("values").fields(), item.getInt("revision"))
    }
}

fun parseGuest(json: JSONObject): Guest {
    val name = json.getString("name")
    val partner = if (json.optBoolean("isCouple")) json.string("partnerName").ifBlank { "Второй гость" } else null
    val choice = json.string("attendanceChoice")
    val plusOne = json.optBoolean("hasPlusOne")
    val companion = json.string("plusOneName")
    val status = json.getString("status")
    val details = buildList {
        if (status == "ACCEPTED") {
            fun meal(key: String, person: String) {
                val dish = json.string(key)
                if (dish.isNotBlank()) add("$person · $dish")
            }
            if (partner == null || choice != "PARTNER") meal("foodPreference", name)
            if ((partner != null && choice != "PRIMARY") || plusOne)
                meal("partnerFoodPreference", partner ?: companion.ifBlank { "Спутник" })
            when (json.string("transportPreference")) {
                "TRANSFER" -> add("Нужен трансфер")
                "OWN_CAR" -> add("На своей машине")
                "SELF" -> add("Доберутся самостоятельно")
            }
            val drinks = mapOf("CHAMPAGNE" to "Игристое", "WINE" to "Вино", "STRONG" to "Крепкое", "NONE" to "Без алкоголя")
            json.string("drinks").split(", ").mapNotNull { drinks[it] }.joinToString(", ").takeIf { it.isNotBlank() }?.let(::add)
            json.string("musicRequest").takeIf { it.isNotBlank() }?.let { add("Музыка · $it") }
        }
    }
    return Guest(checkedId(json.getString("id")), name, status, partner, choice, plusOne, companion,
        json.string("magicToken").takeIf { identifier.matches(it) }, json.string("respondedAt"), details)
}

data class Snapshot(
    val owner: String = "",
    val project: String = "",
    val plans: Map<Tool, Plan> = emptyMap(),
    val notifications: Boolean = false,
    val projectDate: LocalDate? = null
) {
    fun chooseProject(next: Project?) = copy(project = next?.id.orEmpty(), projectDate = next?.date,
        notifications = notifications && next?.id == project)

    // The invitation suggests deadlines. Only an explicit edit changes the account's plan.
    fun schedule(): Fields {
        val saved = plan(Tool.TASKS).values
        return if (projectDate != null && saved["wedding"].isNullOrEmpty())
            saved + ("wedding" to projectDate.toString()) else saved
    }

    fun plan(tool: Tool) = plans[tool] ?: Plan()
    fun withPlan(tool: Tool, plan: Plan) = copy(plans = plans + (tool to plan))
    fun json(): JSONObject {
        val entries = JSONObject()
        plans.forEach { (tool, plan) ->
            entries.put(tool.key, JSONObject().put("revision", plan.revision)
                .put("base", JSONObject(plan.base)).put("values", JSONObject(plan.values)))
        }
        return JSONObject().put("owner", owner).put("project", project)
            .put("projectDate", projectDate?.toString())
            .put("notifications", notifications).put("plans", entries)
    }
}

data class ImportResult(val snapshot: Snapshot, val pending: Map<Tool, Merge>)

fun Snapshot.importDraft(draft: Snapshot): ImportResult {
    require(owner.isNotEmpty() && draft.owner.isEmpty() && plans.values.none { it.dirty })
    val pending = mutableMapOf<Tool, Merge>()
    var result = this
    for (tool in Tool.entries) {
        val local = draft.plan(tool)
        if (local.values.isEmpty()) continue
        val merge = local.reconcile(plan(tool))
        if (merge.conflicts.isNotEmpty()) pending[tool] = merge
        else result = result.withPlan(tool, merge.plan)
    }
    return ImportResult(result, pending)
}

fun snapshotFrom(json: JSONObject): Snapshot {
    val entries = json.getJSONObject("plans")
    return Snapshot(json.getString("owner"), json.getString("project"), buildMap {
        for (tool in Tool.entries) {
            val item = entries.optJSONObject(tool.key) ?: continue
            put(tool, Plan(item.getJSONObject("base").fields(), item.getInt("revision"),
                item.getJSONObject("values").fields()))
        }
    }, json.optBoolean("notifications"), json.string("projectDate").date())
}
