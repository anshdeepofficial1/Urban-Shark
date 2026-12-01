package com.anidash.nightly.screens

import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.LazyListScope
import androidx.compose.foundation.lazy.items
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.unit.dp
import com.anidash.nightly.AppState
import com.anidash.nightly.data.*
import com.anidash.nightly.ui.*

private fun LazyListScope.masthead(t: Title, state: AppState, primary: String, onPrimary: () -> Unit) {
    item {
        Artwork(t.id, t.name, Modifier.fillMaxWidth().height(260.dp).padding(horizontal = 20.dp).clip(MaterialTheme.shapes.extraLarge))
    }
    item {
        Column(Modifier.padding(20.dp)) {
            Text(t.name, style = MaterialTheme.typography.displaySmall)
            Text("★ ${t.score}  ·  ${t.year}  ·  ${t.episodes} ${if (t.isManga) "chapters" else "episodes"}")
            Text(t.genres.joinToString(" · "), color = MaterialTheme.colorScheme.primary)
            Button(onPrimary, Modifier.fillMaxWidth().padding(top = 16.dp).height(56.dp)) {
                Icon(Icons.Rounded.PlayArrow, null)
                Text("  $primary")
            }
            var open by remember { mutableStateOf(false) }
            Box(Modifier.padding(top = 8.dp)) {
                FilledTonalButton({ open = true }) { Text(state.library[t.id]?.label ?: "Add to list") }
                DropdownMenu(open, { open = false }) {
                    ListStatus.entries.forEach { s ->
                        DropdownMenuItem({ Text(s.label) }, { state.setStatus(t.id, s); open = false })
                    }
                    if (t.id in state.library) DropdownMenuItem({ Text("Remove from list") }, { state.setStatus(t.id, null); open = false })
                }
            }
        }
    }
}

@Composable
private fun FavoriteButton(id: Int, state: AppState) {
    val on = id in state.favorites
    IconToggleButton(on, { state.toggleFavorite(id) }) {
        Icon(if (on) Icons.Rounded.Favorite else Icons.Rounded.FavoriteBorder, if (on) "Remove favorite" else "Add favorite")
    }
}

@Composable
fun DetailsScreen(id: Int, state: AppState, go: (String) -> Unit, back: () -> Unit) {
    val t = SampleData.title(id)
    var tab by rememberSaveable { mutableIntStateOf(0) }
    var expanded by rememberSaveable { mutableStateOf(false) }
    val resume = state.history.firstOrNull { it.titleId == id }?.episode ?: 1
    Page("Details", back, actions = { FavoriteButton(id, state) }) { padding ->
        LazyColumn(Modifier.padding(padding), contentPadding = PaddingValues(bottom = 24.dp)) {
            masthead(t, state, "Play episode $resume") { go("watch/$id/$resume") }
            item {
                ScrollableTabRow(tab, edgePadding = 20.dp) {
                    listOf("Overview", "Episodes", "Characters", "Related").forEachIndexed { i, s ->
                        Tab(tab == i, { tab = i }, text = { Text(s) })
                    }
                }
            }
            when (tab) {
                0 -> item {
                    Column(Modifier.padding(20.dp)) {
                        Text(t.synopsis, maxLines = if (expanded) Int.MAX_VALUE else 3)
                        TextButton({ expanded = !expanded }) { Text(if (expanded) "Show less" else "Read more") }
                    }
                }
                1 -> items((1..t.episodes).toList()) { n ->
                    ListItem(
                        headlineContent = { Text("Episode $n") },
                        supportingContent = { Text("24 min · Sample episode") },
                        leadingContent = { Artwork(id + n, "$n", Modifier.size(96.dp, 56.dp).clip(MaterialTheme.shapes.medium)) },
                        trailingContent = {
                            IconButton({ state.queueDownload(id, n) }) {
                                val queued = state.downloads.any { it.titleId == id && it.episode == n }
                                Icon(if (queued) Icons.Rounded.DownloadDone else Icons.Rounded.Download, if (queued) "In downloads" else "Download episode $n")
                            }
                        },
                        modifier = Modifier.pressable { go("watch/$id/$n") },
                    )
                }
                2 -> items(SampleData.characters) { (name, role) ->
                    ListItem(
                        headlineContent = { Text(name) }, supportingContent = { Text(role) },
                        leadingContent = { Artwork(name.length, name, Modifier.size(56.dp).clip(MaterialTheme.shapes.extraLarge)) },
                    )
                }
                else -> item {
                    Column {
                        SectionHeader("You might also like")
                        PosterRail(SampleData.anime.filter { it.id != id && it.genres.any(t.genres::contains) }) { go("details/${it.id}") }
                    }
                }
            }
        }
    }
}

@Composable
fun MangaDetailsScreen(id: Int, state: AppState, go: (String) -> Unit, back: () -> Unit) {
    val t = SampleData.title(id)
    Page("Manga", back, actions = { FavoriteButton(id, state) }) { padding ->
        LazyColumn(Modifier.padding(padding), contentPadding = PaddingValues(bottom = 24.dp)) {
            masthead(t, state, "Read chapter 1") { go("reader/$id/1") }
            item { Text(t.synopsis, Modifier.padding(horizontal = 20.dp)) }
            item { SectionHeader("Chapters") }
            items((t.episodes downTo 1).toList()) { n ->
                ListItem(
                    headlineContent = { Text("Chapter $n") }, supportingContent = { Text("Sample chapter") },
                    trailingContent = { Icon(Icons.Rounded.ChevronRight, null) },
                    modifier = Modifier.pressable { go("reader/$id/$n") },
                )
            }
        }
    }
}
