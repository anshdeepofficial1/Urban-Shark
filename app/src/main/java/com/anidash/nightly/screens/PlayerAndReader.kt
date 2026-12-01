package com.anidash.nightly.screens

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.pager.HorizontalPager
import androidx.compose.foundation.pager.rememberPagerState
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.dp
import com.anidash.nightly.AppState
import com.anidash.nightly.data.SampleData
import com.anidash.nightly.ui.*
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch

private const val DURATION = 24 * 60

private fun clock(seconds: Int) = "%d:%02d".format(seconds / 60, seconds % 60)

/** Player controls only. The video surface is a placeholder with a simulated clock. */
@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun PlayerScreen(id: Int, number: Int, state: AppState, back: () -> Unit) {
    val t = SampleData.title(id)
    var episode by rememberSaveable { mutableIntStateOf(number) }
    var position by rememberSaveable {
        mutableIntStateOf(state.history.firstOrNull { it.titleId == id && it.episode == number }?.let { (it.progress * DURATION).toInt() } ?: 0)
    }
    var playing by rememberSaveable { mutableStateOf(false) }
    var locked by rememberSaveable { mutableStateOf(false) }
    var sheet by remember { mutableStateOf(false) }
    LaunchedEffect(playing) {
        while (playing && position < DURATION) { delay(1000); position++ }
    }
    DisposableEffect(Unit) { onDispose { state.record(id, episode, position.toFloat() / DURATION) } }
    fun change(next: Int) {
        state.record(id, episode, position.toFloat() / DURATION)
        episode = next; position = 0
    }
    Page(t.name, back, actions = {
        IconButton({ sheet = true }) { Icon(Icons.Rounded.Settings, "Playback settings") }
    }) { padding ->
        LazyColumn(Modifier.padding(padding)) {
            item {
                Box(Modifier.fillMaxWidth().aspectRatio(16f / 9f).background(Color.Black), Alignment.Center) {
                    Text("Video surface", color = Color.White.copy(alpha = .6f), modifier = Modifier.align(Alignment.TopCenter).padding(12.dp))
                    if (!locked) Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(20.dp)) {
                        FilledTonalIconButton({ position = (position - 10).coerceAtLeast(0) }) { Icon(Icons.Rounded.Replay10, "Back 10 seconds") }
                        FilledIconButton({ playing = !playing }, Modifier.size(72.dp)) {
                            Icon(if (playing) Icons.Rounded.Pause else Icons.Rounded.PlayArrow, if (playing) "Pause" else "Play", Modifier.size(40.dp))
                        }
                        FilledTonalIconButton({ position = (position + 10).coerceAtMost(DURATION) }) { Icon(Icons.Rounded.Forward10, "Forward 10 seconds") }
                    }
                    FilledTonalIconButton({ locked = !locked }, Modifier.align(Alignment.TopEnd).padding(8.dp)) {
                        Icon(if (locked) Icons.Rounded.Lock else Icons.Rounded.LockOpen, if (locked) "Unlock controls" else "Lock controls")
                    }
                }
            }
            item {
                Column(Modifier.padding(20.dp)) {
                    Slider(
                        position.toFloat(), { position = it.toInt() }, enabled = !locked,
                        valueRange = 0f..DURATION.toFloat(),
                        modifier = Modifier.semantics { contentDescription = "Seek" },
                    )
                    Row {
                        Text(clock(position), Modifier.weight(1f))
                        Text(clock(DURATION))
                    }
                    Text("Episode $episode", style = MaterialTheme.typography.headlineSmall)
                    Row(Modifier.padding(top = 12.dp), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        OutlinedButton({ change(episode - 1) }, enabled = episode > 1 && !locked) { Text("Previous") }
                        Button({ change(episode + 1) }, enabled = episode < t.episodes && !locked) { Text("Next") }
                        TextButton({ position = (position + 85).coerceAtMost(DURATION) }, enabled = !locked) { Text("+85s") }
                    }
                }
            }
        }
    }
    if (sheet) ModalBottomSheet({ sheet = false }) {
        Column(Modifier.padding(bottom = 32.dp)) {
            listOf(
                "Speed" to listOf("1x", "0.5x", "1.25x", "1.5x", "2x"),
                "Quality" to listOf("Auto", "1080p", "720p", "480p"),
                "Audio" to listOf("Japanese", "English"),
                "Subtitles" to listOf("English", "Off"),
            ).forEach { (name, options) ->
                SectionHeader(name)
                ChipRow(options, state.choice(name, options.first()), { it }) { state.setChoice(name, it) }
            }
        }
    }
}

@Composable
fun ReaderScreen(id: Int, chapter: Int, back: () -> Unit) {
    val pages = 18
    var vertical by rememberSaveable { mutableStateOf(false) }
    val pager = rememberPagerState { pages }
    val scope = rememberCoroutineScope()
    Page("Chapter $chapter", back, actions = {
        TextButton({ vertical = !vertical }) { Text(if (vertical) "Paged" else "Vertical") }
    }) { padding ->
        Column(Modifier.padding(padding)) {
            if (vertical) {
                LazyColumn(Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(4.dp)) {
                    items(pages) { Artwork(id + it, "Page ${it + 1}", Modifier.fillMaxWidth().aspectRatio(.7f)) }
                }
            } else {
                HorizontalPager(pager, Modifier.weight(1f)) { Artwork(id + it, "Page ${it + 1}", Modifier.fillMaxSize().padding(12.dp)) }
                Column(Modifier.padding(horizontal = 20.dp, vertical = 8.dp).navigationBarsPadding()) {
                    Text("Page ${pager.currentPage + 1} of $pages", Modifier.align(Alignment.CenterHorizontally))
                    Slider(
                        pager.currentPage.toFloat(), { scope.launch { pager.scrollToPage(it.toInt()) } },
                        valueRange = 0f..(pages - 1).toFloat(),
                        modifier = Modifier.semantics { contentDescription = "Jump to page" },
                    )
                }
            }
        }
    }
}
