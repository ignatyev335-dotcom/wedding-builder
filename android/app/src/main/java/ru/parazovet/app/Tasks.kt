package ru.parazovet.app

import android.content.Intent
import android.provider.CalendarContract
import android.widget.Toast
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.clickable
import androidx.compose.foundation.border
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.foundation.layout.*
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.style.TextDecoration
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import java.time.LocalDate
import androidx.lifecycle.viewModelScope
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext

@Composable
fun TaskLine(task: Task, toggle: () -> Unit, details: () -> Unit) {
    Row(Modifier.fillMaxWidth().heightIn(min = 60.dp), verticalAlignment = Alignment.CenterVertically) {
        IconToggleButton(checked = task.done, onCheckedChange = { toggle() }) {
            if (task.done) Icon(Icons.Outlined.CheckCircle, "Вернуть в работу · " + task.label, tint = Sage)
            else Box(Modifier.size(21.dp).border(1.5.dp, Muted, CircleShape)
                .semantics { contentDescription = "Выполнить · " + task.label })
        }
        Column(Modifier.weight(1f).clickable(onClick = details).heightIn(min = 52.dp)
            .padding(vertical = 9.dp), verticalArrangement = Arrangement.Center) {
            Text(task.label, fontSize = 16.sp, lineHeight = 22.sp, color = if (task.done) Muted else Ink,
                textDecoration = if (task.done) TextDecoration.LineThrough else null)
            if (!task.done) task.due?.let {
                val overdue = it < LocalDate.now()
                Caption((if (overdue) "Срок прошёл · " else "До ") + it.pretty("d MMMM"), if (overdue) Wine else Muted)
            }
        }
        IconButton(onClick = details) { Icon(Icons.Outlined.Edit, "Изменить · " + task.label, Modifier.size(18.dp), tint = Muted) }
    }
    HorizontalDivider(color = Line)
}

@Composable
fun TasksPane(model: AppModel) {
    val fields = model.data.schedule()
    val wedding = model.wedding()
    val tasks = tasks(fields)
    var edit by rememberSaveable { mutableStateOf("") }
    var chooseDate by rememberSaveable { mutableStateOf(false) }
    var pending by rememberSaveable { mutableStateOf(false) }
    if (chooseDate) PickDate(wedding, { chooseDate = false }) { model.edit(Tool.TASKS, mapOf("wedding" to it.toString())) }
    if (edit.isNotEmpty()) {
        val task = tasks.find { it.id == edit }
        TaskDialog(model, task, fields) { edit = "" }
    }
    Pane {
        Heading("Дела")
        Caption("${tasks.count { it.done }} из ${tasks.size} выполнено · ${model.statusText()}")
        Option(wedding?.pretty() ?: "Укажите дату свадьбы",
            if (model.fields(Tool.TASKS)["wedding"].isNullOrEmpty() && wedding != null) "Сроки рассчитаны по дате приглашения"
            else "Дата для расчёта сроков", Icons.Outlined.DateRange) { chooseDate = true }
        Action("Добавить дело") { edit = "new" }
        Row(Modifier.fillMaxWidth().clickable { pending = !pending }.heightIn(min = 52.dp),
            verticalAlignment = Alignment.CenterVertically) {
            Text("Только оставшиеся", Modifier.weight(1f))
            Switch(pending, onCheckedChange = { pending = it })
        }
        val visible = tasks.filter { !pending || !it.done }
        if (visible.isEmpty()) Section("Всё готово!")
        visible.groupBy { it.group }.forEach { (group, rows) ->
            Section(group)
            rows.forEach { task ->
                key(task.id) {
                    TaskLine(task, { model.edit(Tool.TASKS, mapOf("done:" + task.id to if (task.done) "" else "yes")) }) {
                        edit = task.id
                    }
                }
            }
        }
    }
}

@Composable
internal fun TaskDialog(model: AppModel, task: Task?, fields: Fields, dismiss: () -> Unit) {
    var name by rememberSaveable { mutableStateOf(task?.label.orEmpty()) }
    var date by rememberSaveable { mutableStateOf(fields["date:" + task?.id].orEmpty()) }
    var picker by rememberSaveable { mutableStateOf(false) }
    var deleting by rememberSaveable { mutableStateOf(false) }
    val custom = task?.custom != false
    val due = date.date() ?: if (!custom) tasks(fields - ("date:" + task?.id)).find { it.id == task?.id }?.due else null
    if (picker) PickDate(due, { picker = false }) { date = it.toString() }
    if (deleting && task != null) {
        DialogForm("Удалить дело?", "Удалить", { deleting = false }, {
            if (model.edit(Tool.TASKS, mapOf(task.id to "", "done:" + task.id to "", "date:" + task.id to ""))) dismiss()
        }) { Caption(task.label) }
        return
    }
    DialogForm(if (task == null) "Новое дело" else "Детали дела", "Сохранить", dismiss, {
        val id = task?.id ?: "item:" + System.currentTimeMillis()
        val patch = mutableMapOf("date:$id" to date)
        if (custom) patch[id] = name.trim()
        if (model.edit(Tool.TASKS, patch)) dismiss()
    }, enabled = name.isNotBlank()) {
        if (custom) OutlinedTextField(name, { if (it.length <= 140 && !it.any(Char::isISOControl)) name = it },
            label = { Text("Что сделать") }, singleLine = true)
        else Text(name, color = Ink)
        Option(due?.pretty() ?: "Выбрать срок", icon = Icons.Outlined.DateRange) { picker = true }
        if (date.isNotEmpty()) TextButton({ date = "" }) { Text(if (custom) "Убрать срок" else "Вернуть срок этапа") }
        if (due != null && name.isNotBlank()) CalendarActions(model, name, due)
        if (task?.custom == true) TextButton({ deleting = true }) { Text("Удалить дело") }
    }
}

internal fun CalendarEvent.insertIntent(): Intent =
    Intent(Intent.ACTION_INSERT, CalendarContract.Events.CONTENT_URI)
        // Keep the planner in its own task if the external calendar cannot start.
        .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        .putExtra(CalendarContract.Events.TITLE, title)
        .putExtra(CalendarContract.EXTRA_EVENT_BEGIN_TIME, begin.toEpochMilli())
        .putExtra(CalendarContract.EXTRA_EVENT_END_TIME, end.toEpochMilli())

@Composable
private fun CalendarActions(model: AppModel, label: String, date: LocalDate) {
    val context = LocalContext.current
    val event = CalendarEvent(label, date)
    var pending by rememberSaveable { mutableStateOf("") }
    var problem by rememberSaveable { mutableStateOf("") }
    val picker = rememberLauncherForActivityResult(ActivityResultContracts.CreateDocument("text/calendar")) { uri ->
        val content = pending
        pending = ""
        if (uri != null && content.isNotEmpty()) model.viewModelScope.launch {
            val result = try {
                withContext(Dispatchers.IO) {
                    checkNotNull(model.context.contentResolver.openOutputStream(uri, "wt")).use {
                        it.write(content.encodeToByteArray())
                    }
                }
                "Файл календаря сохранён"
            } catch (e: CancellationException) {
                throw e
            } catch (_: Exception) {
                "Не удалось записать файл. Проверьте доступ к папке."
            }
            Toast.makeText(model.context, result, Toast.LENGTH_LONG).show()
        }
    }
    TextButton(onClick = {
        problem = ""
        runCatching { context.startActivity(event.insertIntent()) }.onFailure {
            problem = "Не удалось открыть календарь. Сохраните событие в файл."
        }
    }) { Text("Открыть в календаре") }
    if (problem.isNotEmpty()) Caption(problem)
    TextButton(onClick = {
        problem = ""
        pending = event.ics()
        runCatching { picker.launch("para-zovet-$date.ics") }.onFailure {
            pending = ""
            problem = "На устройстве недоступен выбор папки."
        }
    }) { Text("Сохранить событие в .ics") }
}
