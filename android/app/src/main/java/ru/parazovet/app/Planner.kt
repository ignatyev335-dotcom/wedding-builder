package ru.parazovet.app

import java.time.LocalDate
import java.time.format.DateTimeFormatter
import java.util.Locale

typealias Fields = Map<String, String>
enum class Tool(val key: String, val comparisonTitle: String) {
    TASKS("checklist", "Две версии списка дел"), MONEY("budget", "Две версии бюджета")
}

// The site stores these labels as keys, including punctuation. Never translate IDs.
private val stages = listOf(
    Triple("В начале", 180L, listOf("Согласовать бюджет", "Выбрать дату", "Составить список гостей", "Забронировать площадку")),
    Triple("До приглашений", 90L, listOf("Выбрать фотографа и ведущего", "Продумать программу дня",
        "Определиться с дресс-кодом", "Отправить приглашения")),
    Triple("За неделю", 7L, listOf("Проверить ответы гостей", "Подтвердить меню и рассадку",
        "Отправить маршрут и время трансфера")),
    Triple("Накануне", 1L, listOf("Собрать документы и кольца", "Передать контакты координатору",
        "Договориться, кто заберёт вещи"))
)

data class Task(val id: String, val label: String, val group: String, val done: Boolean, val due: LocalDate?) {
    val custom get() = id.startsWith("item:")
}

fun String?.date() = this?.takeIf { it.isNotBlank() }?.let { runCatching { LocalDate.parse(it) }.getOrNull() }
val russian = Locale.forLanguageTag("ru-RU")
fun LocalDate.pretty(pattern: String = "d MMMM yyyy") = format(DateTimeFormatter.ofPattern(pattern, russian))
fun dayCount(days: Long): String {
    val suffix = when {
        days % 100 in 11..14 -> "дней"
        days % 10 == 1L -> "день"
        days % 10 in 2..4 -> "дня"
        else -> "дней"
    }
    return "$days $suffix"
}

fun tasks(v: Fields): List<Task> {
    val date = v["wedding"].date()
    fun task(id: String, label: String, group: String, due: LocalDate? = null) =
        Task(id, label, group, v["done:$id"] == "yes", v["date:$id"].date() ?: due)
    val custom = v.keys.filter { it.startsWith("item:") && !v[it].isNullOrBlank() }.sorted()
    return custom.map { task(it, v.getValue(it), "Свои дела") } +
        stages.flatMap { (group, days, items) ->
            items.map { task(it, it, group, date?.minusDays(days)) }
        }
}

val expenseTitles = listOf("Аренда площадки", "Фото и видео", "Ведущий и музыка", "Декор и цветы",
    "Образы пары", "Транспорт", "Прочие расходы")
fun expenseRows(v: Fields) = expenseTitles.mapIndexed { i, name -> (i + 3).toString() to name } +
    v.keys.filter { it.startsWith("expense:") && !v[it].isNullOrBlank() }.sorted()
        .map { "cost:" + it.substringAfter(':') to v.getValue(it) }

fun validAmount(key: String, input: String): Boolean {
    val limit = when (key) {
        "1" -> 10000
        "reserve", "service" -> 100
        else -> 99999999
    }
    return input.isEmpty() || (input.length <= 12 && input.all { it in '0'..'9' } && input.toLong() <= limit)
}

data class Budget(val limit: Long, val guests: Long, val banquet: Long, val service: Long, val expenses: Long,
                  val reserve: Long, val paid: Long) {
    val total get() = expenses + reserve
    val perGuest get() = if (guests > 0) (total + guests / 2) / guests else null
    val balance get() = limit - total
    val due get() = (expenses - paid).coerceAtLeast(0)
    val over get() = (paid - expenses).coerceAtLeast(0)
}

fun budget(v: Fields): Budget {
    fun n(key: String) = v[key]?.toLongOrNull() ?: 0L
    fun percent(amount: Long, field: String) = (amount * n(field) + 50L) / 100L
    val banquet = n("1") * n("2")
    val service = percent(banquet, "service")
    val expenses = banquet + service + expenseRows(v).sumOf { n(it.first) }
    return Budget(n("0"), n("1"), banquet, service, expenses, percent(expenses, "reserve"), n("paid"))
}

data class Project(val id: String, val names: String, val status: String, val date: LocalDate?)
data class Account(val owner: String, val anonymous: Boolean, val projects: List<Project>)
data class Guest(
    val id: String, val name: String, val status: String,
    val partner: String? = null, val choice: String? = null, val plusOne: Boolean = false,
    val companion: String = "", val token: String? = null, val replied: String = "",
    val details: List<String> = emptyList()
) {
    val title get() = if (partner == null) name else "$name и $partner"
    val absent get() = when {
        status == "DECLINED" -> title
        status != "ACCEPTED" || partner == null -> null
        choice == "PRIMARY" -> partner
        choice == "PARTNER" -> name
        else -> null
    }
    val attending get() = when {
        status != "ACCEPTED" -> ""
        partner != null && choice == "PARTNER" -> partner
        partner != null && choice == "PRIMARY" -> name
        partner == null && plusOne -> "$name и " + companion.ifBlank { "спутник" }
        else -> title
    }
}

enum class GuestFilter(val label: String) {
    ALL("Все"), PENDING("Ждём"), YES("Придут"), NO("Не придут")
}

fun guestRows(guests: List<Guest>, query: String, filter: GuestFilter): List<Guest> {
    val term = query.trim()
    return guests.filter { guest ->
        val names = when (filter) {
            GuestFilter.ALL -> guest.title + " " + guest.companion
            GuestFilter.PENDING -> guest.title.takeIf { guest.status == "PENDING" }
            GuestFilter.YES -> guest.attending.takeIf { guest.status == "ACCEPTED" }
            GuestFilter.NO -> guest.absent
        }
        names?.contains(term, ignoreCase = true) == true
    }.sortedByDescending { if (it.status == "PENDING") "" else it.replied }
}

data class Seats(val accepted: Int, val pending: Int, val declined: Int) {
    val total get() = accepted + pending + declined
}

fun seats(guests: List<Guest>): Seats {
    var yes = 0
    var pending = 0
    var no = 0
    for (g in guests) {
        val n = if (g.partner != null || (g.status == "ACCEPTED" && g.plusOne)) 2 else 1
        when {
            g.status == "PENDING" -> pending += n
            g.status == "DECLINED" -> no += n
            g.partner != null && g.choice in setOf("PRIMARY", "PARTNER") -> { yes++; no++ }
            else -> yes += n
        }
    }
    return Seats(yes, pending, no)
}
