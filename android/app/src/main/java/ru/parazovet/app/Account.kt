package ru.parazovet.app

import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.outlined.ExitToApp
import androidx.compose.material.icons.outlined.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp

fun Project.stage() = when (status) {
    "PUBLISHED" -> "Опубликовано"
    "ARCHIVED" -> "Скрыто от гостей"
    else -> "Черновик"
}

@Composable
fun AccountPane(model: AppModel, open: (String) -> Unit) {
    var confirm by rememberSaveable { mutableStateOf("") }
    if (confirm == "privacy") DialogForm("Данные на телефоне", "Подробнее", { confirm = "" }, {
        confirm = ""
        open("/privacy#android")
    }, cancel = "Закрыть") {
        Caption("Дата свадьбы, дела и смета доступны без интернета. После входа изменения плана передаются в ваш кабинет. Для планов, созданных до входа, перенос нужно выбрать отдельно.")
        Caption("Гости загружаются с сайта. Если вы включите уведомления, Android будет периодически проверять ответы выбранной свадьбы. Имена в уведомлениях не показываются.")
        Caption("Вы сами выбираете файлы для студии, место сохранения CSV и получателя приглашения. Экспортированные файлы останутся после выхода.")
        Caption("При входе и работе в студии используются cookie сайта. Для выхода на этом телефоне используйте кнопку в кабинете приложения.")
    }
    if (confirm == "logout") DialogForm("Выйти на телефоне?", "Выйти", { confirm = "" }, {
        confirm = ""
        model.logout()
    }) {
        Caption("Синхронизированные планы останутся на сайте. Данные этого аккаунта будут убраны с телефона.")
    }
    if (confirm == "import") DialogForm("Перенести планы?", "Перенести", { confirm = "" }, {
        confirm = ""
        model.importLocal()
    }) {
        Caption("Дела и смета, созданные до входа на этом телефоне, добавятся в текущий аккаунт. При совпадении правок вы сможете выбрать версию.")
    }
    Pane {
        Heading(if (model.signedIn) "Мои свадьбы" else "Личный кабинет")
        Spacer(Modifier.height(8.dp))
        Caption(if (model.signedIn) model.statusText() else
            "Для доступа с компьютера и телефона войдите тем же способом, что на сайте.")
        if (!model.signedIn) {
            Spacer(Modifier.height(12.dp))
            Action("Войти в «Пара зовёт»", !model.busy) { open(LOGIN) }
            if (model.account?.anonymous == true) {
                Caption("Приглашения пока привязаны к этому приложению. Войдите до его удаления или очистки данных.")
            } else Caption("Если создавали приглашение без входа, сначала войдите в том браузере, где его делали.")
        } else {
            if (model.localDraft) Option("Перенести планы с телефона",
                "Дела и бюджет, созданные до входа", Icons.Outlined.AddCircle, !model.busy) { confirm = "import" }
            Option("Обновить данные", "Бюджет и дела общие для аккаунта", Icons.Outlined.Refresh, !model.busy) {
                model.refresh()
            }
        }
        model.account?.projects?.forEach { project ->
            val selected = model.current == project
            Option(project.names, listOfNotNull(project.date?.pretty(), project.stage(), if (selected) "Выбрано" else null)
                .joinToString(" · "), if (selected) Icons.Outlined.CheckCircle else Icons.Outlined.MailOutline, !model.busy) {
                if (selected) open("/builder/${project.id}") else model.select(project.id)
            }
        }
        Option("Создать приглашение", icon = Icons.Outlined.Add) { open("/create") }
        if (model.account != null) Option("Кабинет на сайте", "Все проекты и отчёты") { open("/dashboard") }
        Section("Помощь")
        Option("Написать в поддержку", icon = Icons.Outlined.Email) { open("/support") }
        Option("Данные и разрешения", "Хранение, уведомления и файлы", Icons.Outlined.Info) { confirm = "privacy" }
        Option("Политика конфиденциальности", icon = Icons.Outlined.Lock) { open("/privacy") }
        Option("Условия использования") { open("/terms") }
        if (model.signedIn) {
            val unsaved = model.dirty || model.conflicts.isNotEmpty()
            Option("Выйти на этом устройстве", if (unsaved) "Сначала синхронизируйте правки" else null,
                Icons.AutoMirrored.Outlined.ExitToApp, !model.busy && !unsaved) { confirm = "logout" }
        }
        Spacer(Modifier.height(18.dp))
        Caption("Пара зовёт · ${BuildConfig.VERSION_NAME}")
        Caption("Дела и смета хранятся на телефоне. После входа новые правки синхронизируются с сайтом. Список гостей загружается при подключении к сети.")
    }
}

private fun describe(plan: Plan, key: String, tool: Tool): String {
    val v = plan.values
    if (key == "wedding") return v[key].date()?.pretty() ?: "Дата не задана"
    if (tool == Tool.TASKS) {
        val task = tasks(v).find { it.id == key } ?: return "Дело удалено"
        return listOfNotNull(task.label, if (task.done) "готово" else "в работе", task.due?.pretty()).joinToString(" · ")
    }
    val field = key.replace("expense:", "cost:")
    val name = expenseRows(v).find { it.first == field }?.second ?: when (key) {
        "0" -> "Бюджет"
        "1" -> "Гостей"
        "2" -> "Меню"
        "service" -> "Обслуживание"
        "paid" -> "Оплачено"
        "reserve" -> "Резерв"
        else -> "Расход удалён"
    }
    val number = v[field]?.toLongOrNull() ?: return "$name · не указано"
    return name + " · " + when (field) {
        "1" -> "$number чел."
        "service", "reserve" -> "$number %"
        else -> number.rub()
    }
}

@Composable
fun ConflictDialog(tool: Tool, merge: Merge, choose: (Boolean) -> Unit) {
    AlertDialog(onDismissRequest = {}, title = { Text(tool.comparisonTitle, fontFamily = Serif) },
        text = {
            Column(Modifier.verticalScroll(rememberScrollState())) {
                Caption("Выберите, какие значения сохранить для этих строк. Остальные изменения объединим.")
                merge.conflicts.forEach { key ->
                    Spacer(Modifier.height(16.dp))
                    Eyebrow("На телефоне")
                    Text(describe(merge.plan, key, tool))
                    Eyebrow("На сайте")
                    Text(describe(merge.preferSite, key, tool))
                }
            }
        }, confirmButton = { TextButton({ choose(true) }) { Text("С телефона") } },
        dismissButton = { TextButton({ choose(false) }) { Text("С сайта") } })
}
