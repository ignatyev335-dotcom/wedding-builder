package ru.parazovet.app

import android.app.Application
import android.webkit.CookieManager
import android.webkit.WebStorage
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.lifecycle.AndroidViewModel
import androidx.lifecycle.viewModelScope
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.Job
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import org.json.JSONObject

class AppModel(app: Application) : AndroidViewModel(app) {
    private val vault = Vault(app)
    private var queued = false
    private var changes: Job? = null
    private var enabled = true
    private var preferredProject = ""
    private var importing = false
    var notice by mutableStateOf<String?>(null)
    var data by mutableStateOf(runCatching { vault.read() }.getOrElse {
        enabled = false
        Snapshot()
    })
        private set
    var account by mutableStateOf<Account?>(null)
        private set
    var guests by mutableStateOf<List<Guest>?>(null)
        private set
    var error by mutableStateOf<String?>(null)
        private set
    var busy by mutableStateOf(false)
        private set
    var conflicts by mutableStateOf(emptyMap<Tool, Merge>())
        private set
    var localDraft by mutableStateOf(false)
        private set
    val current get() = account?.projects?.find { it.id == data.project }
    val signedIn get() = account?.anonymous == false
    val dirty get() = data.plans.values.any { it.dirty }
    val context: Application get() = getApplication()

    private fun save(next: Snapshot): Boolean {
        if (!enabled) return false
        return try {
            vault.write(next)
            data = next
            true
        } catch (_: Exception) {
            notice = "Не удалось записать изменения. Проверьте свободное место."
            false
        }
    }

    fun edit(tool: Tool, patch: Fields): Boolean {
        if (conflicts.containsKey(tool)) {
            notice = "Сначала выберите версию правок."
            return false
        }
        val plan = data.plan(tool).edit(patch)
        if (plan.values.size > 512 || JSONObject(plan.values).toString().encodeToByteArray().size > 31_000) {
            notice = "Слишком много записей. Удалите ненужные строки."
            return false
        }
        if (!save(data.withPlan(tool, plan))) return false
        if (data.owner.isNotEmpty()) {
            changes?.cancel()
            changes = viewModelScope.launch { delay(650); refresh() }
        }
        return true
    }

    fun importLocal() {
        if (!signedIn || busy || !localDraft || conflicts.isNotEmpty()) return
        if (dirty || error != null) {
            notice = "Сначала обновите данные аккаунта."
            return
        }
        val (next, pending) = data.importDraft(vault.read(""))
        if (save(next)) {
            conflicts = pending
            importing = true
            finishMerge()
        }
    }

    private fun finishMerge() {
        if (conflicts.isNotEmpty()) return
        if (importing) {
            vault.remove("")
            importing = false
            localDraft = false
        }
        refresh()
    }

    fun resolve(tool: Tool, usePhone: Boolean) {
        val merge = conflicts[tool] ?: return
        val choice = if (usePhone) merge.plan else merge.preferSite
        if (save(data.withPlan(tool, choice))) {
            conflicts = conflicts - tool
            finishMerge()
        }
    }

    fun select(id: String) {
        val next = account?.projects?.find { it.id == id } ?: return
        if (!busy && save(data.chooseProject(next))) {
            guests = null
            ReplyWorker.stop(context)
            refresh()
        }
    }

    fun setAlerts(value: Boolean) {
        if (value && (guests == null || !signedIn || current == null)) return
        if (!save(data.copy(notifications = value))) return
        if (value) ReplyWorker.start(context, data, guests.orEmpty()) else ReplyWorker.stop(context)
    }

    fun refresh(prefer: String = "") {
        if (prefer.isNotEmpty()) preferredProject = prefer
        if (!enabled) {
            error = "Не удалось прочитать планы с телефона. Перезапустите приложение."
            return
        }
        if (busy) {
            queued = true
            return
        }
        if (!webViewAvailable()) {
            error = if (data.owner.isEmpty()) null else "Для синхронизации включите Android System WebView."
            return
        }
        operation {
            val api = Api()
            val found = withContext(Dispatchers.IO) { api.account() }
            val owner = found?.takeUnless { it.anonymous }?.owner.orEmpty()
            if (data.owner != owner) {
                val restored = vault.read(owner)
                vault.select(owner)
                data = restored
                guests = null
                conflicts = emptyMap()
                importing = false
                ReplyWorker.stop(context)
                if (data.notifications) save(data.copy(notifications = false))
            }
            account = found
            localDraft = signedIn && vault.read("").plans.values.any { it.values.isNotEmpty() }
            val projects = found?.projects.orEmpty()
            val selected = projects.find { it.id == preferredProject } ?: projects.find { it.id == data.project }
                ?: projects.firstOrNull { it.status != "ARCHIVED" } ?: projects.firstOrNull()
            preferredProject = ""
            val id = selected?.id.orEmpty()
            if (data.project != id) {
                guests = null
                ReplyWorker.stop(context)
            }
            val next = data.chooseProject(selected)
            if (next != data && !save(next)) return@operation
            if (signedIn && conflicts.isEmpty()) syncPlans(api, owner)
            if (id.isNotEmpty()) guests = withContext(Dispatchers.IO) { api.guests(id) }
        }
    }

    private suspend fun syncPlans(api: Api, owner: String) {
        val remote = withContext(Dispatchers.IO) { api.readPlans(owner) }
        for (tool in Tool.entries) {
            val merge = data.plan(tool).reconcile(remote.getValue(tool))
            if (merge.conflicts.isNotEmpty()) {
                conflicts = conflicts + (tool to merge)
                continue
            }
            val plan = merge.plan
            if (plan != data.plan(tool) && !save(data.withPlan(tool, plan))) return
            if (!plan.dirty) continue
            try {
                val confirmed = withContext(Dispatchers.IO) { api.put(owner, tool, plan) }
                // The user may have made another edit while PUT was in flight.
                val latest = confirmed.copy(values = data.plan(tool).values)
                if (!save(data.withPlan(tool, latest))) return
            } catch (e: ServerError) {
                if (e.code != 409) throw e
                val newer = withContext(Dispatchers.IO) { api.readPlans(owner) }.getValue(tool)
                val retry = data.plan(tool).reconcile(newer)
                if (retry.conflicts.isNotEmpty()) conflicts = conflicts + (tool to retry)
                else {
                    save(data.withPlan(tool, retry.plan))
                    if (retry.plan.dirty) error = "На сайте есть изменения. Повторите синхронизацию."
                }
            }
        }
    }

    fun addGuest(name: String, partner: String, salutation: String, done: () -> Unit) {
        val id = current?.id ?: return
        if (busy) return
        operation {
            val api = Api()
            val added = withContext(Dispatchers.IO) {
                requireOwner(api, id)
                api.add(id, name, partner, salutation)
            }
            guests = listOf(added) + guests.orEmpty()
            done()
            notice = "Гость добавлен"
        }
    }

    fun share(guest: Guest?, send: (String) -> Unit) {
        val id = current?.id ?: return
        if (busy) return
        operation {
            val api = Api()
            val public = withContext(Dispatchers.IO) {
                requireOwner(api, id)
                api.publicUrl(id)
            }
            when {
                public == null -> notice = "Сначала опубликуйте приглашение в студии."
                guest == null -> send(public)
                guest.token != null -> send(public + "?guest=" + guest.token)
                else -> notice = "У гостя нет персональной ссылки."
            }
        }
    }

    private fun requireOwner(api: Api, id: String) {
        val active = api.account() ?: throw ChangedSession()
        if (active.owner != account?.owner || active.projects.none { it.id == id }) throw ChangedSession()
    }

    fun exportGuests(id: String, uri: android.net.Uri, onResult: (String) -> Unit) {
        viewModelScope.launch {
            val message = try {
                withContext(Dispatchers.IO) {
                    val api = Api()
                    requireOwner(api, id)
                    val csv = api.csv(id)
                    require(uri.scheme == "content")
                    checkNotNull(context.contentResolver.openOutputStream(uri, "wt")).use { it.write(csv) }
                }
                "Список гостей сохранён"
            } catch (e: CancellationException) {
                throw e
            } catch (_: Exception) {
                "Файл не сохранён. Проверьте соединение и доступ к проекту."
            }
            onResult(message)
        }
    }

    fun logout() {
        if (busy || !signedIn || dirty || conflicts.isNotEmpty()) return
        busy = true
        ReplyWorker.stop(context)
        CookieManager.getInstance().removeAllCookies {
            CookieManager.getInstance().flush()
            WebStorage.getInstance().deleteAllData()
            vault.remove(data.owner)
            vault.select("")
            data = vault.read("")
            account = null
            guests = null
            localDraft = false
            error = null
            busy = false
            refresh()
        }
    }

    private fun operation(task: suspend () -> Unit) {
        busy = true
        error = null
        viewModelScope.launch {
            try {
                task()
            } catch (e: CancellationException) {
                throw e
            } catch (e: Exception) {
                if (e is ChangedSession || e is ServerError && e.code in listOf(401, 403)) {
                    account = null
                    guests = null
                    error = "Сеанс изменился. Обновите кабинет."
                } else {
                    error = (e as? ServerError)?.hint ?: "Нет связи с сайтом. Планы доступны на телефоне."
                }
            } finally {
                busy = false
                if (queued) {
                    queued = false
                    refresh()
                }
            }
        }
    }
}
