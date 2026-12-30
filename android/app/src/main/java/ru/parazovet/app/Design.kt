package ru.parazovet.app

import android.app.DatePickerDialog
import android.graphics.BitmapFactory
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.outlined.KeyboardArrowRight
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.asImageBitmap
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import java.text.NumberFormat
import java.time.LocalDate

val Paper = Color(0xFFFFFAF3)
val Ink = Color(0xFF322423)
val Wine = Color(0xFF91253F)
val Muted = Color(0xFF71615C)
val Line = Color(0xFFDFD4C9)
val Blush = Color(0xFFF6E5E3)
val Sage = Color(0xFF365F53)
val Serif = FontFamily.Serif
val Round = RoundedCornerShape(14.dp)
val colors = lightColorScheme(
    primary = Wine, onPrimary = Color.White, secondary = Sage,
    surface = Paper, onSurface = Ink, background = Paper, onBackground = Ink,
    surfaceContainerHigh = Paper, onSurfaceVariant = Muted,
    outline = Muted, outlineVariant = Line, secondaryContainer = Blush, onSecondaryContainer = Wine
)

fun Long.rub() = NumberFormat.getIntegerInstance(russian).format(this) + " ₽"

@Composable
fun Artwork(file: String, modifier: Modifier, alignment: Alignment = Alignment.Center) {
    val context = LocalContext.current
    val bitmap by produceState<androidx.compose.ui.graphics.ImageBitmap?>(null, file) {
        value = withContext(Dispatchers.IO) {
            context.assets.open(file).use { BitmapFactory.decodeStream(it).asImageBitmap() }
        }
    }
    val image = bitmap
    if (image != null) Image(image, null, modifier, alignment = alignment, contentScale = ContentScale.Crop)
    else Spacer(modifier.background(Blush))
}

@Composable
fun Pane(content: @Composable ColumnScope.() -> Unit) {
    Column(Modifier.fillMaxSize().verticalScroll(rememberScrollState()).padding(horizontal = 20.dp)) {
        Spacer(Modifier.height(12.dp))
        content()
        Spacer(Modifier.height(40.dp))
    }
}

@Composable
fun Caption(text: String, color: Color = Muted) {
    Text(text, fontSize = 14.sp, lineHeight = 20.sp, color = color)
}

@Composable
fun Eyebrow(text: String, color: Color = Wine) {
    Text(text.uppercase(russian), fontSize = 11.sp, lineHeight = 16.sp,
        fontWeight = FontWeight.SemiBold, letterSpacing = 1.5.sp, color = color)
}

@Composable
fun Heading(text: String, italic: Boolean = false) {
    Text(text, fontFamily = Serif, color = Ink, fontSize = 32.sp, lineHeight = 38.sp,
        fontStyle = if (italic) FontStyle.Italic else FontStyle.Normal)
}

@Composable
fun Section(text: String) {
    Text(text, Modifier.padding(top = 24.dp, bottom = 10.dp), fontFamily = Serif,
        fontSize = 23.sp, color = Ink, lineHeight = 29.sp)
}

@Composable
fun Action(text: String, enabled: Boolean = true, onClick: () -> Unit) {
    Button(onClick, Modifier.fillMaxWidth().padding(vertical = 5.dp).heightIn(min = 52.dp),
        enabled = enabled, shape = Round) {
        Text(text, fontSize = 16.sp, lineHeight = 21.sp)
    }
}

@Composable
fun Option(title: String, subtitle: String? = null, icon: ImageVector? = null, enabled: Boolean = true,
           onClick: () -> Unit) {
    Row(Modifier.fillMaxWidth().clickable(enabled, role = Role.Button, onClick = onClick)
        .heightIn(min = 58.dp).padding(vertical = 12.dp), verticalAlignment = Alignment.CenterVertically) {
        if (icon != null) {
            Icon(icon, null, tint = Wine, modifier = Modifier.size(23.dp))
            Spacer(Modifier.width(14.dp))
        }
        Column(Modifier.weight(1f)) {
            Text(title, fontSize = 16.sp, lineHeight = 22.sp, fontWeight = FontWeight.Medium,
                color = if (enabled) Ink else Muted)
            if (!subtitle.isNullOrEmpty()) Caption(subtitle)
        }
        Icon(Icons.AutoMirrored.Outlined.KeyboardArrowRight, null, tint = Muted)
    }
    HorizontalDivider(color = Line)
}

@Composable
fun DialogForm(title: String, confirm: String, dismiss: () -> Unit, submit: () -> Unit,
               enabled: Boolean = true, cancel: String = "Отмена", content: @Composable ColumnScope.() -> Unit) {
    AlertDialog(onDismissRequest = dismiss, title = {
        Text(title, fontFamily = Serif, fontSize = 25.sp, lineHeight = 30.sp)
    }, text = {
        Column(Modifier.fillMaxWidth().verticalScroll(rememberScrollState()),
            verticalArrangement = Arrangement.spacedBy(10.dp), content = content)
    }, confirmButton = { TextButton(onClick = submit, enabled = enabled) { Text(confirm) } },
        dismissButton = { TextButton(onClick = dismiss) { Text(cancel) } }, containerColor = Paper)
}

@Composable
fun PickDate(initial: LocalDate?, close: () -> Unit, apply: (LocalDate) -> Unit) {
    val context = LocalContext.current
    DisposableEffect(initial) {
        val date = initial ?: LocalDate.now()
        val picker = DatePickerDialog(context, { _, y, m, d -> apply(LocalDate.of(y, m + 1, d)) },
            date.year, date.monthValue - 1, date.dayOfMonth)
        picker.setOnDismissListener { close() }
        picker.show()
        onDispose { picker.setOnDismissListener(null); picker.dismiss() }
    }
}
