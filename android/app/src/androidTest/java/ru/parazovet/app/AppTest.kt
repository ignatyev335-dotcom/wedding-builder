package ru.parazovet.app

import android.graphics.Bitmap
import android.webkit.WebView
import androidx.compose.ui.graphics.asAndroidBitmap
import androidx.compose.ui.test.*
import androidx.compose.ui.test.junit4.createAndroidComposeRule
import androidx.test.platform.app.InstrumentationRegistry
import org.junit.Assert.*
import org.junit.Assume.assumeTrue
import org.junit.Rule
import org.junit.Test
import java.io.File

class AppTest {
    @get:Rule val ui = createAndroidComposeRule<MainActivity>()

    private fun tab(text: String) {
        ui.onNode(hasText(text) and isSelectable()).performClick()
        ui.waitForIdle()
    }

    @Test fun tabsFormsAndBack() {
        tab("Дела")
        ui.onNodeWithText("Добавить дело").performClick()
        ui.onNodeWithText("Что сделать").performTextInput("Забрать букет")
        ui.onNodeWithText("Отмена").performClick()
        tab("Бюджет")
        ui.onNodeWithText("Планируемый бюджет").performClick()
        ui.onNodeWithText("Сумма в рублях").performTextReplacement("999999999")
        ui.onNodeWithText("Сохранить").assertIsNotEnabled()
        ui.onNodeWithText("Отмена").performClick()
        tab("Студия")
        ui.onNodeWithText("До Луны и обратно").performClick()
        ui.onNodeWithText("Открыть живой пример").assertExists()
        ui.onNodeWithText("Отмена").performClick()
        ui.runOnUiThread { ui.activity.onBackPressedDispatcher.onBackPressed() }
        ui.onNodeWithText("Ближайшие дела").assertExists()
    }

    @Test fun calendarEditorIsIsolatedFromThePlanner() {
        val event = CalendarEvent("Примерить платье", java.time.LocalDate.of(2027, 1, 13))
        val intent = event.insertIntent()
        assertEquals(android.content.Intent.ACTION_INSERT, intent.action)
        assertEquals(android.provider.CalendarContract.Events.CONTENT_URI, intent.data)
        assertTrue(intent.flags and android.content.Intent.FLAG_ACTIVITY_NEW_TASK != 0)
        assertEquals(event.title, intent.getStringExtra(android.provider.CalendarContract.Events.TITLE))
        assertEquals(event.begin.toEpochMilli(), intent.getLongExtra(android.provider.CalendarContract.EXTRA_EVENT_BEGIN_TIME, 0))
        assertEquals(event.end.toEpochMilli(), intent.getLongExtra(android.provider.CalendarContract.EXTRA_EVENT_END_TIME, 0))
    }

    @Test fun noWebViewStillAllowsOfflinePlanningAndSafeBack() {
        assumeTrue(WebView.getCurrentWebViewPackage() == null)
        ui.onNodeWithText("Ближайшие дела").assertExists()
        ui.onNodeWithText("Нет связи с сайтом. Планы доступны на телефоне.").assertDoesNotExist()
        tab("Студия")
        ui.onNodeWithText("На сайте").performClick()
        ui.onNodeWithText("Встроенный браузер недоступен").assertExists()
        ui.onNodeWithText("Открыть в браузере").assertIsEnabled()
        ui.runOnUiThread { ui.activity.onBackPressedDispatcher.onBackPressed() }
        tab("Дела")
        ui.onNodeWithText("Добавить дело").assertIsEnabled()
    }

    // Only the disposable, pre-populated loopback site is eligible for store images.
    @Test fun localWedding() {
        assumeTrue(BuildConfig.ORIGIN == "http://127.0.0.1:3198")
        assumeTrue(InstrumentationRegistry.getArguments().getString("gallery") == "1")
        ui.waitUntil(20_000) { ui.onAllNodesWithText("Андрей и София").fetchSemanticsNodes().isNotEmpty() }
        ui.waitUntil(20_000) { ui.onAllNodesWithContentDescription("Обновить данные").fetchSemanticsNodes().isNotEmpty() }
        fun capture(name: String) {
            ui.waitForIdle()
            Thread.sleep(700) // asynchronous asset decode and final display frame
            val bitmap = ui.onNodeWithTag("app").captureToImage().asAndroidBitmap()
            File(ui.activity.filesDir, "$name.png").outputStream().use {
                assertTrue(bitmap.compress(Bitmap.CompressFormat.PNG, 100, it))
            }
        }
        capture("01-wedding")
        ui.onNodeWithText("Выбрать фотографа и ведущего").performClick()
        ui.onNodeWithText("Детали дела").assertExists()
        ui.onNodeWithText("Отмена").performClick()
        tab("Дела")
        ui.onNodeWithText("Примерить платье").assertExists()
        capture("02-tasks")
        tab("Бюджет")
        ui.onNodeWithText("Синхронизировано с сайтом").assertExists()
        capture("03-budget")
        tab("Гости")
        ui.onNodeWithText("Добавить гостя или пару").assertExists()
        capture("04-guests")
        val list = ui.onNodeWithTag("guest-list")
        list.performScrollToNode(hasText("Алексей и Юлия"))
        ui.onNodeWithText("Алексей и Юлия").performClick()
        ui.onNode(hasText("Придёт только Юлия") and hasAnyAncestor(isDialog())).assertExists()
        ui.onNodeWithText("Закрыть").performClick()
        list.performScrollToIndex(0)
        ui.onNode(hasText("Не придут") and hasClickAction()).performClick()
        list.performScrollToNode(hasText("Не придёт Алексей"))
        ui.onNodeWithText("Не придёт Алексей").assertExists()
        tab("Студия")
        ui.onNodeWithTag("studio-grid").performScrollToIndex(1)
        ui.onNodeWithText("До Луны и обратно").assertIsDisplayed()
        ui.onNodeWithText("Горько!").assertIsDisplayed()
        capture("05-collection")
        ui.onNodeWithTag("studio-grid").performScrollToKey("in-frame")
        ui.onNodeWithText("Вдвоём").performClick()
        ui.onNodeWithText("Открыть живой пример").assertExists()
    }
}
