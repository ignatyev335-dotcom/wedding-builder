package ru.parazovet.app

import android.Manifest
import android.content.Context
import android.content.Intent
import android.os.Build
import android.provider.Settings
import android.widget.Toast
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.background
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp

fun Context.sendInvitation(link: String) {
    val share = Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_TEXT, link)
    startActivity(Intent.createChooser(share, "Отправить приглашение"))
}

private fun Guest.answer() = when (status) {
    "ACCEPTED" -> when {
        partner != null && choice in setOf("PRIMARY", "PARTNER") -> "Придёт только $attending"
        partner != null -> "Придут оба"
        plusOne -> "Придёт со спутником" + companion.takeIf { it.isNotBlank() }?.let { " · $it" }.orEmpty()
        else -> "Придёт"
    }
    "DECLINED" -> if (partner != null) "Не придут" else "Не придёт"
    else -> "Ждём ответ"
}

@Composable
fun rememberGuestExport(model: AppModel): (String) -> Unit {
    val context = LocalContext.current
    var pending by rememberSaveable { mutableStateOf("") }
    val picker = rememberLauncherForActivityResult(ActivityResultContracts.CreateDocument("text/csv")) { uri ->
        if (uri != null && pending.isNotEmpty()) model.exportGuests(pending, uri) {
            Toast.makeText(context, it, Toast.LENGTH_LONG).show()
        }
        pending = ""
    }
    return { id ->
        pending = id
        runCatching { picker.launch("parazovet-guests.csv") }.onFailure {
            pending = ""
            Toast.makeText(context, "Выбор папки недоступен", Toast.LENGTH_LONG).show()
        }
    }
}

@Composable
fun GuestsPane(model: AppModel, open: (String) -> Unit, account: () -> Unit) {
    val exportGuests = rememberGuestExport(model)
    val project = model.current
    val guests = model.guests
    val context = LocalContext.current
    var adding by rememberSaveable { mutableStateOf(false) }
    var selected by remember { mutableStateOf("") }
    var query by remember { mutableStateOf("") }
    var filter by rememberSaveable { mutableStateOf(GuestFilter.ALL) }
    val permission = rememberLauncherForActivityResult(ActivityResultContracts.RequestPermission()) { allowed ->
        if (allowed && canNotify(context)) model.setAlerts(true)
        else model.notice = "Уведомления выключены. Ответы по-прежнему видны в списке."
    }
    if (adding && project != null) NewGuest(model) { adding = false }
    val guest = guests?.find { it.id == selected }
    if (guest != null && project != null) DialogForm(guest.title, "Отправить", { selected = "" }, {
        model.share(guest) { link -> selected = ""; context.sendInvitation(link) }
    }, enabled = guest.token != null && !model.busy && project.status == "PUBLISHED", cancel = "Закрыть") {
        Text(guest.answer(), color = Wine)
        guest.details.forEach { Caption(it) }
        Caption(when {
            project.status != "PUBLISHED" -> "Отправить ссылку можно после публикации."
            guest.token == null -> "Этот гость ответил без личной ссылки."
            else -> "Это личная ссылка. Отправьте её только указанному гостю."
        })
    }
    val rows = remember(guests, query, filter) { guestRows(guests.orEmpty(), query, filter) }
    @Composable fun summary() {
        Heading("Гости")
        if (project == null) {
            Spacer(Modifier.height(12.dp))
            Caption("Список привязан к приглашению. Создайте его или откройте свою свадьбу в кабинете.")
            Spacer(Modifier.height(18.dp))
            Action("Создать приглашение") { open("/create") }
            Option("Личный кабинет", icon = Icons.Outlined.AccountCircle, onClick = account)
            return
        }
        Option(project.names, project.stage(), Icons.Outlined.MailOutline, onClick = account)
        if (guests == null) {
            if (model.busy) LinearProgressIndicator(Modifier.fillMaxWidth()) else
                Option("Загрузить ответы", "Для списка гостей нужен интернет", Icons.Outlined.Refresh) { model.refresh() }
            return
        }
        val stats = seats(guests)
        Spacer(Modifier.height(16.dp))
        Row(Modifier.fillMaxWidth().background(Blush, Round).padding(vertical = 18.dp)) {
            listOf("Придут" to stats.accepted, "Ждём" to stats.pending, "Не придут" to stats.declined).forEach { (text, n) ->
                Column(Modifier.weight(1f), horizontalAlignment = Alignment.CenterHorizontally) {
                    Text(n.toString(), color = Wine, fontFamily = Serif, fontSize = 28.sp, lineHeight = 32.sp)
                    Caption(text)
                }
            }
        }
        Spacer(Modifier.height(10.dp))
        Caption("Всего мест · ${stats.total}. Приглашений · ${guests.size}.")
        if (project.status != "ARCHIVED") Action("Добавить гостя или пару", !model.busy) { adding = true }
        if (project.status != "PUBLISHED") Option("Открыть публикацию", "Чтобы отправить приглашения", Icons.Outlined.Share) {
            open("/builder/${project.id}?tab=publish")
        } else if (model.signedIn) {
            val granted = canNotify(context)
            Row(Modifier.padding(vertical = 8.dp), verticalAlignment = Alignment.CenterVertically) {
                Column(Modifier.weight(1f)) {
                    Text("Уведомлять об ответах")
                    Caption("Периодически, когда есть интернет")
                }
                Switch(model.data.notifications && granted, onCheckedChange = { on ->
                    when {
                        !on || granted -> model.setAlerts(on)
                        Build.VERSION.SDK_INT >= 33 -> permission.launch(Manifest.permission.POST_NOTIFICATIONS)
                        else -> context.startActivity(Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS)
                            .putExtra(Settings.EXTRA_APP_PACKAGE, context.packageName))
                    }
                })
            }
        }
        if (guests.isEmpty()) {
            Section("Список пока пуст")
            Caption("Отправьте личную ссылку каждому или поделитесь общей ссылкой из студии.")
        } else {
            Spacer(Modifier.height(12.dp))
            OutlinedTextField(query, { query = it }, Modifier.fillMaxWidth(), placeholder = { Text("Поиск по имени") },
                leadingIcon = { Icon(Icons.Outlined.Search, null) }, singleLine = true, shape = Round)
            Row(Modifier.horizontalScroll(rememberScrollState()), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                GuestFilter.entries.forEach { choice ->
                    FilterChip(filter == choice, onClick = { filter = choice }, label = { Text(choice.label) })
                }
            }
            if (rows.isEmpty()) Caption("Никого не нашли. Попробуйте другое имя или фильтр.")
        }
    }
    LazyColumn(Modifier.fillMaxSize().testTag("guest-list"),
        contentPadding = PaddingValues(start = 20.dp, end = 20.dp, top = 12.dp, bottom = 40.dp)) {
        item { Column { summary() } }
        if (project == null || guests == null) return@LazyColumn
        items(rows, key = { it.id }) { row ->
            val answer = if (filter == GuestFilter.NO && row.status == "ACCEPTED") "Не придёт ${row.absent}" else row.answer()
            Option(row.title, answer) { selected = row.id }
        }
        item {
            Column {
                if (guests.isNotEmpty()) Option("Сохранить список гостей", "CSV со всеми ответами · выберите папку") {
                    exportGuests(project.id)
                }
                Option("Все ответы и обращения", "Открыть в студии") { open("/builder/${project.id}?tab=guests") }
                if (model.signedIn && project.status != "ARCHIVED") Option("Рассадка гостей", "Распределить по столам") {
                    open("/dashboard/plan?project=${project.id}&tool=seating")
                }
            }
        }
    }
}

@Composable
private fun NewGuest(model: AppModel, dismiss: () -> Unit) {
    var name by rememberSaveable { mutableStateOf("") }
    var partner by rememberSaveable { mutableStateOf("") }
    var greeting by rememberSaveable { mutableStateOf("") }
    var submitted by rememberSaveable { mutableStateOf(false) }
    DialogForm("Добавить гостя", "Добавить", { if (!model.busy) dismiss() }, {
        submitted = true
        model.addGuest(name.trim(), partner.trim(), greeting.trim(), dismiss)
    }, enabled = !model.busy && name.isNotBlank()) {
        OutlinedTextField(name, { if (it.length <= 120) name = it }, label = { Text("Имя гостя") }, singleLine = true)
        OutlinedTextField(partner, { if (it.length <= 120) partner = it }, label = { Text("Второй гость, если пара") }, singleLine = true)
        OutlinedTextField(greeting, { if (it.length <= 120) greeting = it }, label = { Text("Обращение") }, singleLine = true)
        Caption("Добавление не отправляет сообщение. Поделиться ссылкой можно из карточки гостя.")
        if (submitted && model.error != null) Caption("Проверьте список перед повтором. Ответ сервера не получен.", Wine)
    }
}
