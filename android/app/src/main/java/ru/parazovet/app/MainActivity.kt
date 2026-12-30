package ru.parazovet.app

import android.content.Intent
import android.net.ConnectivityManager
import android.net.Network
import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.BackHandler
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.activity.viewModels
import androidx.compose.foundation.background
import androidx.compose.foundation.selection.selectable
import androidx.compose.foundation.selection.selectableGroup
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.layout.*
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.saveable.rememberSaveableStateHolder
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.LifecycleEventObserver

class MainActivity : ComponentActivity() {
    private val model by viewModels<AppModel>()
    private var replies by mutableStateOf(false)

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()
        if (savedInstanceState == null) replies = intent.action == "ru.parazovet.app.REPLIES"
        setContent {
            MaterialTheme(colorScheme = colors) {
                WeddingApp(this@MainActivity, model, replies) { replies = false }
            }
        }
    }

    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        replies = intent.action == "ru.parazovet.app.REPLIES"
    }
}

enum class Page(val label: String, val icon: ImageVector?) {
    HOME("Свадьба", Icons.Outlined.FavoriteBorder),
    TASKS("Дела", Icons.Outlined.CheckCircle),
    BUDGET("Бюджет", null),
    GUESTS("Гости", Icons.Outlined.Person),
    STUDIO("Студия", Icons.Outlined.MailOutline)
}

@Composable
private fun TabIcon(page: Page) {
    if (page.icon != null) Icon(page.icon, null)
    else Text("₽", fontSize = 22.sp, lineHeight = 24.sp)
}

@Composable
private fun WeddingApp(activity: ComponentActivity, model: AppModel, replies: Boolean, consumed: () -> Unit) {
    var page by rememberSaveable { mutableStateOf(Page.HOME) }
    var profile by rememberSaveable { mutableStateOf(false) }
    var web by rememberSaveable { mutableStateOf("") }
    val screen = rememberSaveableStateHolder()
    val snackbar = remember { SnackbarHostState() }
    val open: (String) -> Unit = { path -> web = path }
    val go: (Page) -> Unit = { page = it; profile = false }
    val lifecycle = activity.lifecycle
    DisposableEffect(lifecycle) {
        val connectivity = activity.getSystemService(ConnectivityManager::class.java)
        val callback = object : ConnectivityManager.NetworkCallback() {
            override fun onAvailable(network: Network) {
                activity.runOnUiThread {
                    if (lifecycle.currentState.isAtLeast(Lifecycle.State.RESUMED) && web.isEmpty() &&
                        (model.error != null || (model.dirty && model.signedIn))) model.refresh()
                }
            }
        }
        val listening = runCatching { connectivity.registerDefaultNetworkCallback(callback) }.isSuccess
        val observer = LifecycleEventObserver { _, event ->
            if (event == Lifecycle.Event.ON_RESUME && web.isEmpty()) model.refresh()
        }
        lifecycle.addObserver(observer)
        onDispose {
            lifecycle.removeObserver(observer)
            if (listening) connectivity.unregisterNetworkCallback(callback)
        }
    }
    LaunchedEffect(model.notice) {
        val message = model.notice ?: return@LaunchedEffect
        snackbar.showSnackbar(message)
        model.notice = null
    }
    LaunchedEffect(replies) {
        if (replies) {
            web = ""
            go(Page.GUESTS)
            model.refresh()
            consumed()
        }
    }
    BackHandler(web.isEmpty() && (profile || page != Page.HOME)) {
        if (profile) profile = false else page = Page.HOME
    }
    Surface(Modifier.fillMaxSize(), color = Paper) {
        BoxWithConstraints(Modifier.windowInsetsPadding(WindowInsets.safeDrawing).testTag("app")) {
            if (web.isNotEmpty()) {
                WebScreen(web, model) { id ->
                    if (web.startsWith("/login") || id.isNotEmpty()) profile = false
                    web = ""
                    model.refresh(id)
                }
                return@BoxWithConstraints
            }
            val wide = maxWidth >= 680.dp
            Row(Modifier.fillMaxSize()) {
                if (wide) NavigationRail(containerColor = Paper, windowInsets = WindowInsets(0)) {
                    Column(Modifier.verticalScroll(rememberScrollState())) {
                        Page.entries.forEach { tab ->
                            NavigationRailItem(selected = tab == page && !profile, onClick = { go(tab) },
                                icon = { TabIcon(tab) }, label = { Text(tab.label) })
                        }
                    }
                }
                Scaffold(Modifier.weight(1f), containerColor = Paper, contentWindowInsets = WindowInsets(0),
                    snackbarHost = { SnackbarHost(snackbar) },
                    topBar = {
                        Column(Modifier.fillMaxWidth(), horizontalAlignment = Alignment.CenterHorizontally) {
                            Row(Modifier.widthIn(max = 720.dp).fillMaxWidth().padding(start = 16.dp, end = 6.dp).heightIn(min = 56.dp),
                                verticalAlignment = Alignment.CenterVertically) {
                                if (profile) IconButton(onClick = { profile = false }) {
                                    Icon(Icons.Outlined.Close, "Закрыть кабинет")
                                } else Icon(painterResource(R.drawable.rings), null, Modifier.size(36.dp), tint = Wine)
                                Text(if (profile) "Кабинет" else "Пара зовёт", Modifier.weight(1f),
                                    color = Wine, fontFamily = Serif, fontSize = 23.sp)
                                if (model.busy) Box(Modifier.size(48.dp), contentAlignment = Alignment.Center) {
                                    CircularProgressIndicator(Modifier.size(19.dp), strokeWidth = 2.dp)
                                } else IconButton(onClick = { model.refresh() }) {
                                    Icon(Icons.Outlined.Refresh, "Обновить данные", tint = Muted)
                                }
                                if (!profile) IconButton(onClick = { profile = true }) {
                                    Icon(Icons.Outlined.AccountCircle, "Личный кабинет", Modifier.size(28.dp), tint = Wine)
                                }
                            }
                            model.error?.let { text ->
                                Row(Modifier.fillMaxWidth().background(Blush).padding(horizontal = 16.dp),
                                    verticalAlignment = Alignment.CenterVertically) {
                                    Box(Modifier.weight(1f).padding(vertical = 8.dp)) { Caption(text, Wine) }
                                    TextButton({ model.refresh() }) { Text("Повторить") }
                                }
                            }
                        }
                    },
                    bottomBar = {
                        if (!wide && !profile) {
                            val large = LocalDensity.current.fontScale > 1.4f
                            Row(Modifier.fillMaxWidth().selectableGroup(), verticalAlignment = Alignment.CenterVertically) {
                                Page.entries.forEach { tab ->
                                    val active = page == tab
                                    Column(Modifier.weight(if (large && active) 2.4f else 1f)
                                        .selectable(active, role = Role.Tab) { go(tab) }
                                        .semantics { if (large && !active) contentDescription = tab.label }
                                        .padding(vertical = 9.dp), horizontalAlignment = Alignment.CenterHorizontally) {
                                        val tint = if (active) Wine else Muted
                                        Box(Modifier.width(50.dp).heightIn(min = 32.dp)
                                            .background(if (active) Blush else Paper, CircleShape),
                                            contentAlignment = Alignment.Center) {
                                            CompositionLocalProvider(LocalContentColor provides tint) { TabIcon(tab) }
                                        }
                                        if (!large || active) Text(tab.label, Modifier.padding(top = 3.dp),
                                            color = tint, fontSize = 11.sp, lineHeight = 15.sp)
                                    }
                                }
                            }
                        }
                    }
                ) { padding ->
                    Box(Modifier.padding(padding).fillMaxSize(), contentAlignment = Alignment.TopCenter) {
                        val key = if (profile) "account" else page.name
                        screen.SaveableStateProvider(key + model.data.owner + model.data.project) {
                            Box(Modifier.widthIn(max = 720.dp).fillMaxSize()) {
                                if (profile) AccountPane(model, open)
                                else when (page) {
                                    Page.HOME -> Home(model, go, open) { profile = true }
                                    Page.TASKS -> TasksPane(model)
                                    Page.BUDGET -> BudgetPane(model, open)
                                    Page.GUESTS -> GuestsPane(model, open) { profile = true }
                                    Page.STUDIO -> StudioPane(model, open) { profile = true }
                                }
                            }
                        }
                    }
                }
            }
            model.conflicts.entries.firstOrNull()?.let { (tool, merge) ->
                ConflictDialog(tool, merge) { model.resolve(tool, it) }
            }
        }
    }
}
