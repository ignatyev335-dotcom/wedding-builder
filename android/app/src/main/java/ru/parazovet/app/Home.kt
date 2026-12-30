package ru.parazovet.app

import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.outlined.List
import androidx.compose.material.icons.outlined.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontStyle
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import java.time.LocalDate
import java.time.temporal.ChronoUnit

const val LOGIN = "/login?next=/dashboard"

fun AppModel.fields(tool: Tool) = data.plan(tool).values
fun AppModel.wedding() = fields(Tool.TASKS)["wedding"].date() ?: data.projectDate
fun AppModel.statusText() = when {
    conflicts.isNotEmpty() -> "Выберите версию правок"
    data.owner.isEmpty() -> "Сохранено на телефоне"
    dirty -> "На телефоне · ждём синхронизации"
    error != null -> "Копия на телефоне"
    busy -> "Обновляем планы…"
    else -> "Синхронизировано с сайтом"
}

@Composable
fun Home(model: AppModel, go: (Page) -> Unit, open: (String) -> Unit, account: () -> Unit) {
    var chooseDate by rememberSaveable { mutableStateOf(false) }
    var editing by rememberSaveable { mutableStateOf("") }
    val wedding = model.wedding()
    val days = wedding?.let { ChronoUnit.DAYS.between(LocalDate.now(), it) }
    val schedule = model.data.schedule()
    val entries = tasks(schedule)
    entries.find { it.id == editing }?.let { task ->
        TaskDialog(model, task, schedule) { editing = "" }
    }
    val waiting = entries.filterNot { it.done }.sortedBy { it.due ?: LocalDate.MAX }
    val money = budget(model.fields(Tool.MONEY))
    val project = model.current
    if (chooseDate) PickDate(wedding, { chooseDate = false }) {
        model.edit(Tool.TASKS, mapOf("wedding" to it.toString()))
        if (project?.date != null && it != project.date) model.notice = "Изменена дата плана. Дату приглашения можно изменить в студии."
    }
    Column(Modifier.fillMaxSize().verticalScroll(rememberScrollState())) {
        BoxWithConstraints(Modifier.fillMaxWidth()) {
            Artwork("collection-mobile.webp", Modifier.matchParentSize(), Alignment.TopCenter)
            val titleWidth = maxWidth * .57f
            Column(Modifier.fillMaxWidth().padding(start = 24.dp, end = 44.dp, top = 36.dp, bottom = 34.dp)) {
                Eyebrow(when {
                    days == null -> "С чего начать"
                    days < 0 -> "День свадьбы"
                    days == 0L -> "Сегодня"
                    else -> "До свадьбы"
                })
                Spacer(Modifier.height(9.dp))
                Text(when {
                    days == null -> "Наша свадьба"
                    days < 0 -> "Вы вместе"
                    days == 0L -> "День свадьбы!"
                    else -> dayCount(days)
                }, Modifier.widthIn(max = titleWidth), fontFamily = Serif, color = Wine, fontSize = 38.sp, lineHeight = 43.sp)
                Spacer(Modifier.height(10.dp))
                if (project != null) Text(project.names, Modifier.widthIn(max = titleWidth), fontFamily = Serif, fontStyle = FontStyle.Italic,
                    fontSize = 21.sp, lineHeight = 26.sp)
                if (days == null) Caption("Выберите дату, чтобы рассчитать сроки подготовки.")
                Spacer(Modifier.height(16.dp))
                Button(onClick = { chooseDate = true }, shape = Round, modifier = Modifier.heightIn(min = 48.dp)) {
                    Icon(Icons.Outlined.DateRange, null, Modifier.size(19.dp))
                    Spacer(Modifier.width(10.dp))
                    Text(wedding?.pretty() ?: "Выбрать дату", fontSize = 15.sp)
                }
            }
        }
        Column(Modifier.padding(horizontal = 20.dp)) {
            if (model.localDraft) Option("Перенести планы с телефона", "Выберите, что сохранить в аккаунте", Icons.Outlined.Info,
                onClick = account)
            if (project?.date != null && wedding != project.date)
                Option("В приглашении другая дата", project.date.pretty() + " · открыть детали", Icons.Outlined.DateRange) {
                    open("/builder/${project.id}?tab=content")
                }
            Row(Modifier.fillMaxWidth().padding(top = 18.dp), verticalAlignment = Alignment.CenterVertically) {
                Text("Ближайшие дела", Modifier.weight(1f), fontFamily = Serif, fontSize = 23.sp, lineHeight = 28.sp)
                TextButton({ go(Page.TASKS) }) { Text("Все дела") }
            }
            LinearProgressIndicator(progress = { (entries.size - waiting.size).toFloat() / entries.size },
                modifier = Modifier.fillMaxWidth().padding(vertical = 8.dp), color = Sage, trackColor = Line)
            Caption("Готово ${entries.size - waiting.size} из ${entries.size}")
            if (waiting.isEmpty()) Option("Все дела выполнены", "Добавить ещё одно", Icons.Outlined.Done) { go(Page.TASKS) }
            waiting.take(3).forEach { task ->
                key(task.id) { TaskLine(task, { model.edit(Tool.TASKS, mapOf("done:" + task.id to "yes")) }) { editing = task.id } }
            }
            Spacer(Modifier.height(16.dp))
            Section("Свадебный бюджет")
            if (money.limit == 0L && money.total == 0L) {
                Option("Составить смету", "Банкет, услуги и запас на расходы", Icons.Outlined.Edit) { go(Page.BUDGET) }
            } else {
                Option(money.total.rub(), if (money.limit <= 0) "Сумма с резервом" else
                    if (money.balance < 0) "Сверх бюджета " + (-money.balance).rub() else "Осталось " + money.balance.rub()) {
                    go(Page.BUDGET)
                }
            }
            Section("Приглашения")
            Row(Modifier.fillMaxWidth().clip(Round).background(Color(0xFFF2EBDF))
                .clickable { go(Page.STUDIO) }, verticalAlignment = Alignment.CenterVertically) {
                Artwork("pier.webp", Modifier.size(104.dp))
                Column(Modifier.weight(1f).padding(14.dp)) {
                    Eyebrow(if (project == null) "Выбрать дизайн" else "В студию")
                    Text(project?.names ?: "Коллекция", fontSize = 22.sp, fontFamily = Serif, lineHeight = 28.sp)
                }
            }
            model.guests?.let {
                val count = seats(it)
                Option("Гости и ответы", "Придут ${count.accepted} · Ждём ответ ${count.pending}", Icons.Outlined.Person) {
                    go(Page.GUESTS)
                }
            }
            Section("К подготовке")
            Option("Инструменты", "Рассадка, меню, платежи и программа дня", Icons.AutoMirrored.Outlined.List) { open("/tools") }
            Option("Свадебный журнал", "Идеи и советы для пары", Icons.Outlined.FavoriteBorder) { open("/articles") }
            if (!model.signedIn) Option("Войти в кабинет", "Чтобы продолжить на компьютере", Icons.Outlined.AccountCircle) {
                open(LOGIN)
            }
            Spacer(Modifier.height(24.dp))
            Caption(model.statusText())
            Spacer(Modifier.height(40.dp))
        }
    }
}
