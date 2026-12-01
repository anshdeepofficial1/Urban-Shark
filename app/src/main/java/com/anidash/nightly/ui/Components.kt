package com.anidash.nightly.ui

import androidx.compose.animation.core.Spring
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.spring
import androidx.compose.foundation.LocalIndication
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.interaction.collectIsPressedAsState
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.rounded.ArrowBack
import androidx.compose.material.icons.rounded.Star
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import com.anidash.nightly.data.Title

/** Springy press feedback. Compose honours the system animator duration scale. */
@Composable
fun Modifier.pressable(onClick: () -> Unit): Modifier {
    val source = remember { MutableInteractionSource() }
    val pressed by source.collectIsPressedAsState()
    val scale by animateFloatAsState(
        if (pressed) .96f else 1f,
        spring(dampingRatio = Spring.DampingRatioMediumBouncy), label = "press",
    )
    return graphicsLayer { scaleX = scale; scaleY = scale }
        .clickable(source, LocalIndication.current, onClick = onClick)
}

private val artPalettes = listOf(
    Color(0xFF3F2B96) to Color(0xFFA8C0FF), Color(0xFF8E2D56) to Color(0xFFF4A58A),
    Color(0xFF0B486B) to Color(0xFF4FC3A1), Color(0xFF5B2A86) to Color(0xFFE8A0BF),
    Color(0xFF7A3E12) to Color(0xFFF2C14E), Color(0xFF14342B) to Color(0xFF8CC084),
)

/** Generated artwork placeholder; swap for an image loader when real art exists. */
@Composable
fun Artwork(id: Int, label: String, modifier: Modifier = Modifier) {
    val (a, b) = artPalettes[Math.floorMod(id, artPalettes.size)]
    Box(modifier.background(Brush.linearGradient(listOf(a, b))), contentAlignment = Alignment.Center) {
        Text(
            label.split(" ").filter { it.isNotBlank() }.take(2).joinToString("") { it.take(1) },
            style = MaterialTheme.typography.headlineMedium, color = Color.White,
        )
    }
}

@Composable
fun PosterCard(title: Title, onClick: () -> Unit, modifier: Modifier = Modifier) {
    Column(modifier.clip(MaterialTheme.shapes.large).pressable(onClick).padding(bottom = 4.dp)) {
        Artwork(title.id, title.name, Modifier.fillMaxWidth().aspectRatio(.7f).clip(MaterialTheme.shapes.large))
        Text(title.name, Modifier.padding(top = 8.dp), maxLines = 2, overflow = TextOverflow.Ellipsis, style = MaterialTheme.typography.titleSmall)
        Row(verticalAlignment = Alignment.CenterVertically) {
            Icon(Icons.Rounded.Star, "Score", Modifier.size(14.dp), tint = MaterialTheme.colorScheme.tertiary)
            Text(" ${title.score} · ${title.year}", style = MaterialTheme.typography.labelMedium)
        }
    }
}

@Composable
fun SectionHeader(text: String, action: String? = null, onAction: () -> Unit = {}) {
    Row(Modifier.fillMaxWidth().padding(start = 20.dp, end = 8.dp, top = 20.dp, bottom = 8.dp), verticalAlignment = Alignment.CenterVertically) {
        Text(text, Modifier.weight(1f).semantics { heading() }, style = MaterialTheme.typography.titleLarge)
        if (action != null) TextButton(onAction) { Text(action) }
    }
}

@Composable
fun PosterRail(titles: List<Title>, onOpen: (Title) -> Unit) {
    LazyRow(contentPadding = PaddingValues(horizontal = 20.dp), horizontalArrangement = Arrangement.spacedBy(14.dp)) {
        items(titles, key = { it.id }) { PosterCard(it, { onOpen(it) }, Modifier.width(136.dp)) }
    }
}

@Composable
fun <T> ChipRow(options: List<T>, selected: T, label: (T) -> String, onSelect: (T) -> Unit) {
    LazyRow(contentPadding = PaddingValues(horizontal = 20.dp), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
        items(options) { FilterChip(it == selected, { onSelect(it) }, { Text(label(it)) }) }
    }
}

@Composable
fun EmptyState(icon: ImageVector, title: String, detail: String, action: String? = null, onAction: () -> Unit = {}) {
    Column(Modifier.fillMaxWidth().padding(32.dp), horizontalAlignment = Alignment.CenterHorizontally) {
        Surface(shape = MaterialTheme.shapes.extraLarge, color = MaterialTheme.colorScheme.secondaryContainer) {
            Icon(icon, null, Modifier.padding(24.dp).size(40.dp))
        }
        Spacer(Modifier.height(16.dp))
        Text(title, style = MaterialTheme.typography.titleLarge, textAlign = TextAlign.Center)
        Text(detail, textAlign = TextAlign.Center, color = MaterialTheme.colorScheme.onSurfaceVariant)
        if (action != null) FilledTonalButton(onAction, Modifier.padding(top = 16.dp)) { Text(action) }
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun Page(
    title: String,
    onBack: (() -> Unit)? = null,
    actions: @Composable RowScope.() -> Unit = {},
    content: @Composable (PaddingValues) -> Unit,
) {
    Scaffold(
        topBar = {
            TopAppBar(
                title = { Text(title, maxLines = 1, overflow = TextOverflow.Ellipsis, style = MaterialTheme.typography.headlineSmall) },
                navigationIcon = {
                    if (onBack != null) IconButton(onBack) { Icon(Icons.AutoMirrored.Rounded.ArrowBack, "Back") }
                },
                actions = actions,
            )
        },
        content = content,
    )
}
