package ru.parazovet.app

import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp

private val fixed = mapOf("0" to "Планируемый бюджет", "1" to "Количество гостей", "2" to "Меню на человека",
    "service" to "Обслуживание", "reserve" to "Резерв", "paid" to "Уже оплачено")

private fun unit(id: String) = when (id) {
    "service", "reserve" -> "%"
    "1" -> "чел."
    else -> "₽"
}

@Composable
private fun Figure(label: String, value: String, change: (() -> Unit)? = null) {
    Row(Modifier.fillMaxWidth().then(if (change == null) Modifier else Modifier.clickable(onClick = change))
        .heightIn(min = if (change == null) 36.dp else 54.dp).padding(vertical = 5.dp),
        verticalAlignment = Alignment.CenterVertically) {
        Text(label, Modifier.weight(1f), fontSize = 15.sp, lineHeight = 20.sp,
            color = if (change != null) Ink else Muted)
        Spacer(Modifier.width(10.dp))
        Text(value, Modifier.widthIn(max = 164.dp), fontSize = 16.sp, lineHeight = 21.sp,
            color = if (change == null) Ink else Wine)
    }
    if (change != null) HorizontalDivider(color = Line)
}

@Composable
fun BudgetPane(model: AppModel, open: (String) -> Unit) {
    val fields = model.fields(Tool.MONEY)
    val b = budget(fields)
    val names = fixed + expenseRows(fields).toMap()
    var edit by rememberSaveable { mutableStateOf("") }
    if (edit.isNotEmpty()) key(edit) {
        ExpenseDialog(model, edit, names[edit].orEmpty(), fields[edit].orEmpty()) { edit = "" }
    }
    @Composable fun field(id: String) {
        val n = fields[id]?.toLongOrNull()
        Figure(names.getValue(id), when {
            n == null -> "Указать"
            unit(id) == "₽" -> n.rub()
            else -> "$n " + unit(id)
        }) { edit = id }
    }
    Pane {
        Heading("Бюджет")
        Caption(model.statusText())
        Spacer(Modifier.height(18.dp))
        Column(Modifier.fillMaxWidth().background(Blush, Round).padding(18.dp)) {
            Eyebrow(if (b.reserve > 0) "Расходы с резервом" else "Расходы")
            Text(b.total.rub(), fontFamily = Serif, color = Wine, fontSize = 33.sp, lineHeight = 43.sp)
            if (b.limit > 0) {
                LinearProgressIndicator(progress = { (b.total.toFloat() / b.limit).coerceIn(0f, 1f) },
                    Modifier.padding(vertical = 10.dp).fillMaxWidth(), color = if (b.balance < 0) Wine else Sage,
                    trackColor = Paper)
                Caption(if (b.balance < 0) "Сверх бюджета " + (-b.balance).rub() else "Осталось " + b.balance.rub())
            } else Caption("Укажите общий бюджет, чтобы видеть остаток.")
        }
        Spacer(Modifier.height(12.dp))
        field("0")
        field("reserve")
        if (b.reserve > 0) Figure("Резерв в рублях", b.reserve.rub())
        Section("Банкет")
        field("1")
        field("2")
        field("service")
        Figure("Банкет с обслуживанием", (b.banquet + b.service).rub())
        b.perGuest?.let { Figure("Вся смета на человека", it.rub()) }
        Section("Остальные расходы")
        expenseRows(fields).forEach { (id, _) -> field(id) }
        TextButton({ edit = "new" }) {
            Icon(Icons.Outlined.Add, null)
            Text("Добавить расход")
        }
        Section("Оплата")
        field("paid")
        if (b.over > 0) Figure("Переплата", b.over.rub()) else Figure("Осталось оплатить", b.due.rub())
        Caption("Резерв не входит в сумму к оплате.")
        Spacer(Modifier.height(16.dp))
        Option("График платежей", "По подрядчикам и датам на сайте", Icons.Outlined.DateRange) { open("/tools/payments") }
        val project = model.current
        if (project != null && model.signedIn && project.status != "ARCHIVED") {
            Option("Смета приглашения", "Отдельный расчёт по ответам гостей на сайте") {
                open("/dashboard/plan?project=${project.id}&tool=budget")
            }
        }
    }
}

@Composable
private fun ExpenseDialog(model: AppModel, id: String, label: String, value: String, dismiss: () -> Unit) {
    var amount by rememberSaveable { mutableStateOf(value) }
    var name by rememberSaveable { mutableStateOf(label) }
    var deleting by rememberSaveable { mutableStateOf(false) }
    val custom = id == "new" || id.startsWith("cost:")
    val valid = validAmount(id, amount)
    if (deleting) {
        DialogForm("Удалить расход?", "Удалить", { deleting = false }, {
            if (model.edit(Tool.MONEY, mapOf(id to "", id.replace("cost:", "expense:") to ""))) dismiss()
        }) { Caption(label) }
        return
    }
    DialogForm(if (id == "new") "Новый расход" else label, "Сохранить", dismiss, {
        val key = if (id == "new") "cost:" + System.currentTimeMillis() else id
        val patch = mutableMapOf(key to amount.toLongOrNull()?.toString().orEmpty())
        if (custom) patch[key.replace("cost:", "expense:")] = name.trim()
        if (model.edit(Tool.MONEY, patch)) dismiss()
    }, enabled = valid && name.isNotBlank()) {
        if (custom) OutlinedTextField(name, { if (it.length <= 60 && !it.any(Char::isISOControl)) name = it },
            label = { Text("Название") }, singleLine = true)
        OutlinedTextField(amount, { raw ->
            val cleaned = raw.filterNot(Char::isWhitespace)
            if (cleaned.length <= 12 && cleaned.all { it in '0'..'9' }) amount = cleaned
        }, label = { Text(when (id) {
            "1" -> "Человек"
            "service", "reserve" -> "Процентов"
            else -> "Сумма в рублях"
        }) }, singleLine = true, suffix = { Text(unit(id)) },
            keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number), isError = !valid)
        if (!valid) Caption(when (id) {
            "1" -> "До 10 000 гостей"
            "service", "reserve" -> "Укажите от 0 до 100 %"
            else -> "До 99 999 999 ₽"
        }, Wine)
        if (id.startsWith("cost:")) TextButton({ deleting = true }) { Text("Удалить расход") }
    }
}
