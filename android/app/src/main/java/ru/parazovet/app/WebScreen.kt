package ru.parazovet.app

import android.annotation.SuppressLint
import android.content.Intent
import android.net.Uri
import android.webkit.*
import android.widget.Toast
import androidx.activity.compose.BackHandler
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.layout.*
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.outlined.ArrowBack
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.unit.dp
import androidx.compose.ui.viewinterop.AndroidView
import androidx.core.net.toUri
import java.net.URI

private val identityHosts = setOf("oauth.yandex.ru", "passport.yandex.ru", "id.yandex.ru",
    "oauth.yandex.com", "passport.yandex.com", "id.yandex.com")

private fun identity(url: String): Boolean = runCatching {
    val address = URI(url)
    address.scheme == "https" && address.rawAuthority in identityHosts
}.getOrDefault(false)

fun webViewAvailable() = runCatching { WebView.getCurrentWebViewPackage() != null }.getOrDefault(false)

@Composable
private fun BrowserFallback(path: String, close: () -> Unit) {
    val context = LocalContext.current
    BackHandler { close() }
    Pane {
        Heading("Встроенный браузер недоступен")
        Spacer(Modifier.height(16.dp))
        Caption("Для входа и работы со студией в приложении включите или обновите Android System WebView. Планы и обложки по-прежнему доступны.")
        Spacer(Modifier.height(16.dp))
        Caption("Можно продолжить в обычном браузере. Там отдельный вход. Если создадите приглашение, привяжите его к аккаунту в том же браузере.")
        Spacer(Modifier.height(12.dp))
        Action("Открыть в браузере") {
            runCatching { context.startActivity(Intent(Intent.ACTION_VIEW, links.forBrowser(path).toUri())) }
                .onFailure { Toast.makeText(context, "Браузер не найден. Откройте parazovet.ru на другом устройстве.", Toast.LENGTH_LONG).show() }
        }
        TextButton(onClick = close) { Text("Вернуться к планам") }
    }
}

@SuppressLint("SetJavaScriptEnabled")
@Composable
fun WebScreen(path: String, model: AppModel, close: (String) -> Unit) {
    var unavailable by remember { mutableStateOf(!webViewAvailable()) }
    if (unavailable) {
        BrowserFallback(path) { close("") }
        return
    }
    val exportGuests = rememberGuestExport(model)
    var requestExport by remember { mutableStateOf("") }
    val context = LocalContext.current
    var browser by remember { mutableStateOf<WebView?>(null) }
    var callback by remember { mutableStateOf<ValueCallback<Array<Uri>>?>(null) }
    var progress by remember { mutableIntStateOf(0) }
    var failed by remember { mutableStateOf(false) }
    var retry by remember { mutableIntStateOf(0) }
    var project by rememberSaveable { mutableStateOf("") }
    var current by rememberSaveable { mutableStateOf(path) }
    var externalAuth by remember { mutableStateOf(false) }
    var confirmClose by remember { mutableStateOf(false) }
    val result = rememberLauncherForActivityResult(ActivityResultContracts.StartActivityForResult()) { reply ->
        val uris = WebChromeClient.FileChooserParams.parseResult(reply.resultCode, reply.data)
            ?.filter { it.scheme == "content" && it.authority != null }?.take(24)?.toTypedArray()
        callback?.onReceiveValue(uris?.takeIf { it.isNotEmpty() })
        callback = null
    }
    fun toast(message: String) = Toast.makeText(context, message, Toast.LENGTH_LONG).show()
    fun finish() {
        CookieManager.getInstance().flush()
        close(project)
    }
    fun leave() {
        if (current.startsWith("/builder/")) confirmClose = true else finish()
    }
    fun back() {
        val view = browser
        if (!failed && view != null && view.canGoBack()) view.goBack() else leave()
    }
    BackHandler { back() }
    DisposableEffect(Unit) {
        onDispose {
            callback?.onReceiveValue(null)
            callback = null
        }
    }
    if (requestExport.isNotEmpty()) DialogForm("Сохранить список?", "Выбрать папку", { requestExport = "" }, {
        exportGuests(requestExport)
        requestExport = ""
    }) { Caption("В CSV попадут все гости этой свадьбы и их ответы. Храните файл в закрытой папке.") }
    if (confirmClose) DialogForm("Закрыть студию?", "Закрыть", { confirmClose = false }, { finish() },
        cancel = "Остаться") {
        Caption("Убедитесь, что редактор успел сохранить последние изменения.")
    }
    Column(Modifier.fillMaxSize()) {
        Row(Modifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically) {
            IconButton(onClick = { back() }) { Icon(Icons.AutoMirrored.Outlined.ArrowBack, "Назад") }
            Text(when {
                externalAuth -> "Яндекс ID"
                current.startsWith("/login") -> "Вход"
                current.startsWith("/builder") -> "Студия"
                current.startsWith("/demo") -> "Пример"
                else -> "Пара зовёт"
            }, Modifier.weight(1f), color = Wine)
            TextButton(onClick = { leave() }) { Text("Закрыть") }
        }
        if (progress in 1..99 && !failed) LinearProgressIndicator({ progress / 100f }, Modifier.fillMaxWidth())
        else HorizontalDivider(color = Line)
        if (failed) {
            Pane {
                Heading("Страница недоступна")
                Caption("Проверьте интернет или вернитесь к планам на телефоне.")
                Action("Попробовать снова") { progress = 0; failed = false; retry++ }
            }
        } else key(retry) {
            AndroidView<android.view.View>(modifier = Modifier.fillMaxSize(), factory = { ctx ->
                val embedded = try { WebView(ctx) } catch (_: RuntimeException) {
                    unavailable = true
                    return@AndroidView android.view.View(ctx)
                }
                embedded.apply {
                    browser = this
                    settings.javaScriptEnabled = true
                    settings.domStorageEnabled = true
                    settings.allowFileAccess = false
                    settings.allowContentAccess = false
                    settings.mixedContentMode = WebSettings.MIXED_CONTENT_NEVER_ALLOW
                    settings.javaScriptCanOpenWindowsAutomatically = false
                    CookieManager.getInstance().setAcceptThirdPartyCookies(this, false)
                    webViewClient = object : WebViewClient() {
                        override fun shouldOverrideUrlLoading(view: WebView, request: WebResourceRequest): Boolean {
                            val uri = request.url
                            val address = uri.toString()
                            if (links.internal(address) || identity(address)) return false
                            if (!request.isForMainFrame) return false
                            if (uri.scheme in setOf("https", "mailto", "tel", "geo")) {
                                val action = if (uri.scheme == "tel") Intent.ACTION_DIAL else Intent.ACTION_VIEW
                                runCatching { ctx.startActivity(Intent(action, uri)) }
                                    .onFailure { toast("Не удалось открыть ссылку") }
                            }
                            return true
                        }

                        override fun doUpdateVisitedHistory(view: WebView, url: String, reload: Boolean) {
                            externalAuth = identity(url)
                            if (!links.internal(url)) return
                            val route = url.toUri().path.orEmpty()
                            val id = Regex("^/builder/([A-Za-z0-9_-]+)").find(route)?.groupValues?.get(1)
                            if (id != null) {
                                project = id
                                current = route
                            } else if (route == "/dashboard" && path.startsWith("/login")) {
                                view.post { if (browser == view) finish() }
                            } else if (route == "/create" && current.startsWith("/builder/")) current = route
                        }

                        override fun onReceivedError(view: WebView, request: WebResourceRequest, error: WebResourceError) {
                            if (request.isForMainFrame) failed = true
                        }

                        override fun onReceivedHttpError(view: WebView, request: WebResourceRequest, response: WebResourceResponse) {
                            if (request.isForMainFrame && response.statusCode >= 400) failed = true
                        }

                        override fun onPageFinished(view: WebView, url: String) {
                            if (links.internal(url)) CookieManager.getInstance().flush()
                        }
                    }
                    webChromeClient = object : WebChromeClient() {
                        override fun onProgressChanged(view: WebView, newProgress: Int) { progress = newProgress }

                        override fun onShowFileChooser(view: WebView, upload: ValueCallback<Array<Uri>>,
                                                       params: FileChooserParams): Boolean {
                            if (!links.internal(view.url.orEmpty()) || callback != null) return false
                            val types = params.acceptTypes.flatMap { it.split(',') }.map { it.trim() }
                            val mime = buildList {
                                if (types.any { it.startsWith("image/") || it in listOf(".jpg", ".jpeg", ".png", ".webp") }) add("image/*")
                                if (types.any { it.startsWith("audio/") || it == ".mp3" }) add("audio/*")
                                if (types.any { "csv" in it || it == "text/plain" }) add("text/*")
                            }
                            val picker = Intent(Intent.ACTION_OPEN_DOCUMENT).apply {
                                addCategory(Intent.CATEGORY_OPENABLE)
                                type = mime.singleOrNull() ?: "*/*"
                                if (mime.size > 1) putExtra(Intent.EXTRA_MIME_TYPES, mime.toTypedArray())
                                putExtra(Intent.EXTRA_ALLOW_MULTIPLE, params.mode == FileChooserParams.MODE_OPEN_MULTIPLE)
                            }
                            callback = upload
                            runCatching { result.launch(picker) }.onFailure {
                                callback = null
                                upload.onReceiveValue(null)
                                toast("Выбор файла недоступен")
                            }
                            return true
                        }
                    }
                    setDownloadListener { url, _, _, mime, _ ->
                        val id = links.exportId(url) ?: project.takeIf {
                            it.isNotEmpty() && url.startsWith("blob:" + links.origin + "/") && mime.startsWith("text/csv")
                        }
                        if (id != null && links.internal(this.url.orEmpty())) requestExport = id
                        else toast("Этот файл можно скачать в браузере.")
                    }
                    loadUrl(links.origin + current)
                }
            }, onRelease = { view ->
                if (view !is WebView) return@AndroidView
                if (browser == view) browser = null
                view.stopLoading()
                view.onPause()
                view.destroy()
            })
        }
    }
}
