package ru.parazovet.app

import android.webkit.CookieManager
import org.json.JSONObject
import java.io.ByteArrayOutputStream
import java.io.IOException
import java.net.HttpURLConnection
import java.net.URL

val links = Links(BuildConfig.ORIGIN)

// All calls in one refresh share a fixed session, even if a different account
// signs in during a request. Never follow a redirect with a Cookie header.
class Api(private val session: String = cookies()) {
    companion object {
        fun cookies(): String = CookieManager.getInstance().getCookie(links.origin).orEmpty()
    }

    private fun request(path: String, method: String = "GET", data: JSONObject? = null) =
        JSONObject(fetch(path, method, data, "application/json").decodeToString())

    fun csv(id: String) = fetch("/api/wedding-sites/${checkedId(id)}/guests/export", "GET", null, "text/csv")

    private fun fetch(path: String, method: String, data: JSONObject?, accept: String): ByteArray {
        val url = links.origin + path
        require(links.internal(url) && path.startsWith("/api/"))
        if (session != cookies()) throw ChangedSession()
        val conn = URL(url).openConnection() as HttpURLConnection
        try {
            conn.instanceFollowRedirects = false
            conn.requestMethod = method
            conn.connectTimeout = 12_000
            conn.readTimeout = 20_000
            conn.useCaches = false
            conn.setRequestProperty("Accept", accept)
            conn.setRequestProperty("Cookie", session)
            if (data != null) {
                val bytes = data.toString().encodeToByteArray()
                conn.doOutput = true
                conn.setFixedLengthStreamingMode(bytes.size)
                conn.setRequestProperty("Content-Type", "application/json")
                conn.outputStream.use { it.write(bytes) }
            }
            val code = conn.responseCode
            if (session != cookies()) throw ChangedSession()
            if (code !in 200..299) {
                val hint = when (code) {
                    400 -> "Проверьте заполненные поля."
                    401 -> "Войдите в личный кабинет."
                    403 -> "Нет доступа. Обновите список свадеб."
                    409 -> "Данные на сайте изменились. Обновите их."
                    429 -> "Слишком много запросов. Попробуйте через минуту."
                    else -> "Сайт временно недоступен. Попробуйте позже."
                }
                throw ServerError(code, hint)
            }
            if (conn.contentType?.substringBefore(';')?.trim() != accept) throw IOException()
            val out = ByteArrayOutputStream()
            conn.inputStream.use { input ->
                val buffer = ByteArray(8192)
                while (true) {
                    val count = input.read(buffer)
                    if (count < 0) break
                    if (out.size() + count > 12_000_000) throw IOException()
                    out.write(buffer, 0, count)
                }
            }
            return out.toByteArray()
        } finally {
            conn.disconnect()
        }
    }

    fun account(): Account? {
        if (session.isBlank()) return null
        return try {
            accountFrom(request("/api/mobile/session"))
        } catch (e: ServerError) {
            if (e.code == 401) null else throw e
        }
    }

    fun readPlans(owner: String) = parsePlans(request("/api/planning"), owner)

    fun put(owner: String, tool: Tool, plan: Plan): Plan {
        val data = JSONObject().put("owner", owner).put("tool", tool.key)
            .put("revision", plan.revision).put("values", JSONObject(plan.values))
        val response = request("/api/planning", "PUT", data)
        val revision = response.getInt("revision")
        check(revision == plan.revision + 1)
        return Plan(plan.values, revision)
    }

    fun guests(project: String): List<Guest> {
        val json = request("/api/wedding-sites/${checkedId(project)}/guests")
        if (!json.getBoolean("canManageLetters")) throw ChangedSession()
        return json.items("guests").map(::parseGuest)
    }

    fun add(project: String, name: String, partner: String, salutation: String): Guest {
        val payload = JSONObject().put("name", name).put("isCouple", partner.isNotEmpty())
        if (partner.isNotEmpty()) payload.put("partnerName", partner)
        if (salutation.isNotEmpty()) payload.put("salutation", salutation)
        return parseGuest(request("/api/wedding-sites/${checkedId(project)}/guests", "POST", payload)
            .getJSONObject("guest"))
    }

    fun publicUrl(project: String) = links.publicUrl(
        request("/api/wedding-sites/${checkedId(project)}/publication-state")
    )
}
