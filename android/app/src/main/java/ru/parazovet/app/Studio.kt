package ru.parazovet.app

import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.grid.GridCells
import androidx.compose.foundation.lazy.grid.GridItemSpan
import androidx.compose.foundation.lazy.grid.LazyVerticalGrid
import androidx.compose.foundation.lazy.grid.items
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import org.json.JSONArray

private data class Cover(val slug: String, val name: String)

@Composable
fun StudioPane(model: AppModel, open: (String) -> Unit, account: () -> Unit) {
    val project = model.current
    val context = LocalContext.current
    val collection = remember(context) {
        val catalog = context.assets.open("catalog.json").bufferedReader().use { JSONArray(it.readText()) }
        List(catalog.length()) { index ->
            val card = catalog.getJSONObject(index)
            Cover(checkedId(card.getString("slug")), card.getString("name"))
        }
    }
    var selected by rememberSaveable { mutableStateOf("") }
    collection.find { it.slug == selected }?.let { cover ->
        DialogForm(cover.name, "Создать", { selected = "" }, {
            selected = ""
            open("/create?theme=${cover.slug}")
        }) {
            Artwork("${cover.slug}.webp", Modifier.fillMaxWidth().aspectRatio(.75f).clip(Round))
            Caption("Посмотрите пример глазами гостя или начните новое приглашение.")
            TextButton({ selected = ""; open("/demo/${cover.slug}") }) { Text("Открыть живой пример") }
        }
    }
    BoxWithConstraints(Modifier.fillMaxSize()) {
        LazyVerticalGrid(columns = GridCells.Fixed(if (maxWidth >= 580.dp) 3 else 2),
            modifier = Modifier.fillMaxSize().testTag("studio-grid"),
            contentPadding = PaddingValues(horizontal = 22.dp, vertical = 8.dp),
            horizontalArrangement = Arrangement.spacedBy(14.dp),
            verticalArrangement = Arrangement.spacedBy(10.dp)) {
            item(span = { GridItemSpan(maxLineSpan) }) {
                Column {
                    Heading("Приглашения")
                    if (project != null) {
                        Option(project.names, project.stage(), Icons.Outlined.MailOutline, onClick = account)
                        Action("Редактировать") { open("/builder/${project.id}") }
                        if (project.status == "PUBLISHED") Option("Поделиться общей ссылкой",
                            "Без имени конкретного гостя", Icons.Outlined.Share, !model.busy) {
                            model.share(null) { context.sendInvitation(it) }
                        }
                        Option("Публикация и просмотр", icon = Icons.Outlined.Info) { open("/builder/${project.id}?tab=publish") }
                        Option("Команда и тайминг", icon = Icons.Outlined.DateRange) { open("/builder/${project.id}?tab=crew") }
                    } else {
                        Caption("Выберите обложку, чтобы посмотреть пример и начать своё приглашение.")
                        if (!model.signedIn) Option("Уже есть приглашение?", "Открыть личный кабинет",
                            Icons.Outlined.AccountCircle, onClick = account)
                    }
                }
            }
            item(span = { GridItemSpan(maxLineSpan) }) {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Text("Коллекция", Modifier.weight(1f), fontFamily = Serif, fontSize = 23.sp, lineHeight = 28.sp)
                    TextButton({ open("/#templates") }) { Text("На сайте") }
                }
            }
            items(collection, key = { it.slug }) { cover ->
                Column(Modifier.clip(Round).clickable { selected = cover.slug }) {
                    Artwork("${cover.slug}.webp", Modifier.fillMaxWidth().aspectRatio(.75f).clip(Round))
                    Text(cover.name, Modifier.padding(top = 6.dp), fontFamily = Serif, fontSize = 16.sp, lineHeight = 20.sp)
                }
            }
            item(span = { GridItemSpan(maxLineSpan) }) {
                Action("Новые коллекции на сайте") { open("/#templates") }
            }
        }
    }
}
