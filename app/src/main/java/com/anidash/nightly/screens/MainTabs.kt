package com.anidash.nightly.screens

import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.grid.*
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.pager.HorizontalPager
import androidx.compose.foundation.pager.rememberPagerState
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import com.anidash.nightly.AppState
import com.anidash.nightly.data.*
import com.anidash.nightly.searchTitles
import com.anidash.nightly.ui.*

private fun route(t: Title) = if (t.isManga) "mangaDetails/${t.id}" else "details/${t.id}"

@Composable
fun HomeScreen(state: AppState, go: (String) -> Unit) {
    val unread = state.notices.count { !it.read }
    Page("AniDash", actions = {
        IconButton({ go("quick") }) { Icon(Icons.Rounded.Search, "Quick access") }
        IconButton({ go("notifications") }) {
            BadgedBox({ if (unread > 0) Badge { Text("$unread") } }) { Icon(Icons.Rounded.Notifications, "Notifications") }
        }
        IconButton({ go("settings") }) { Icon(Icons.Rounded.Settings, "Settings") }
    }) { padding ->
        LazyColumn(Modifier.padding(padding), contentPadding = PaddingValues(bottom = 24.dp)) {
            item { Spotlight(SampleData.anime.take(4), go) }
            if (state.history.isNotEmpty()) {
                item { SectionHeader("Continue watching", "History") { go("history") } }
                items(state.history.take(2), key = { "h${it.titleId}" }) { HistoryRow(it, go) }
            }
            listOf(
                "Trending" to SampleData.anime,
                "Popular" to SampleData.anime.sortedByDescending { it.score },
                "Recently updated" to SampleData.anime.reversed(),
            ).forEach { (name, list) ->
                item { SectionHeader(name, "See all") { go("section/$name") } }
                item { PosterRail(list) { go(route(it)) } }
            }
            item {
                Row(Modifier.padding(20.dp), horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                    FilledTonalButton({ go("news") }, Modifier.weight(1f)) { Text("News") }
                    FilledTonalButton({ go("ai") }, Modifier.weight(1f)) { Text("Assistant") }
                }
            }
        }
    }
}

@Composable
private fun Spotlight(titles: List<Title>, go: (String) -> Unit) {
    val pager = rememberPagerState { titles.size }
    HorizontalPager(pager, contentPadding = PaddingValues(horizontal = 20.dp), pageSpacing = 12.dp) { page ->
        val t = titles[page]
        Box(Modifier.fillMaxWidth().height(300.dp).clip(MaterialTheme.shapes.extraLarge).pressable { go(route(t)) }) {
            Artwork(t.id, t.name, Modifier.fillMaxSize())
            Column(Modifier.align(Alignment.BottomStart).fillMaxWidth()) {
                Surface(color = Color.Black.copy(alpha = .62f), contentColor = Color.White) {
                    Column(Modifier.fillMaxWidth().padding(20.dp)) {
                        Text(t.name, style = MaterialTheme.typography.headlineMedium, maxLines = 2, overflow = TextOverflow.Ellipsis)
                        Text(t.genres.joinToString(" · "))
                        Button({ go(route(t)) }, Modifier.padding(top = 10.dp)) {
                            Icon(Icons.Rounded.Info, null)
                            Text("  View details")
                        }
                    }
                }
            }
        }
    }
}

@Composable
fun HistoryRow(entry: HistoryEntry, go: (String) -> Unit) {
    val t = SampleData.title(entry.titleId)
    Card(
        Modifier.fillMaxWidth().padding(horizontal = 20.dp, vertical = 6.dp).clip(MaterialTheme.shapes.large)
            .pressable { go("watch/${t.id}/${entry.episode}") },
        shape = MaterialTheme.shapes.large,
    ) {
        Row(Modifier.padding(12.dp), verticalAlignment = Alignment.CenterVertically) {
            Artwork(t.id, t.name, Modifier.size(104.dp, 64.dp).clip(MaterialTheme.shapes.medium))
            Column(Modifier.weight(1f).padding(horizontal = 12.dp)) {
                Text(t.name, style = MaterialTheme.typography.titleMedium, maxLines = 1, overflow = TextOverflow.Ellipsis)
                Text("Episode ${entry.episode}", style = MaterialTheme.typography.bodySmall)
                LinearProgressIndicator({ entry.progress }, Modifier.fillMaxWidth().padding(top = 8.dp))
            }
            Icon(Icons.Rounded.PlayArrow, "Resume")
        }
    }
}

@Composable
fun TitleGrid(titles: List<Title>, go: (String) -> Unit, modifier: Modifier = Modifier) {
    if (titles.isEmpty()) {
        EmptyState(Icons.Rounded.SearchOff, "Nothing found", "Try a different search or filter.")
        return
    }
    LazyVerticalGrid(
        GridCells.Adaptive(140.dp), modifier.fillMaxSize(), contentPadding = PaddingValues(20.dp),
        horizontalArrangement = Arrangement.spacedBy(14.dp), verticalArrangement = Arrangement.spacedBy(16.dp),
    ) { items(titles, key = { it.id }) { PosterCard(it, { go(route(it)) }) } }
}

@Composable
fun SearchField(value: String, onChange: (String) -> Unit, hint: String) {
    OutlinedTextField(
        value, onChange, Modifier.fillMaxWidth().padding(horizontal = 20.dp, vertical = 8.dp),
        placeholder = { Text(hint) }, singleLine = true, shape = MaterialTheme.shapes.extraLarge,
        leadingIcon = { Icon(Icons.Rounded.Search, null) },
        trailingIcon = { if (value.isNotEmpty()) IconButton({ onChange("") }) { Icon(Icons.Rounded.Close, "Clear search") } },
    )
}

@Composable
fun BrowseScreen(go: (String) -> Unit) {
    var query by rememberSaveable { mutableStateOf("") }
    var genre by rememberSaveable { mutableStateOf("All") }
    var byScore by rememberSaveable { mutableStateOf(true) }
    Page("Browse", actions = {
        TextButton({ byScore = !byScore }) { Text(if (byScore) "Top rated" else "Newest") }
    }) { padding ->
        Column(Modifier.padding(padding)) {
            SearchField(query, { query = it }, "Search anime")
            ChipRow(listOf("All") + SampleData.genres, genre, { it }) { genre = it }
            TitleGrid(searchTitles(SampleData.anime, query, genre.takeIf { it != "All" }, byScore), go)
        }
    }
}

@Composable
fun SectionScreen(name: String, go: (String) -> Unit, back: () -> Unit) {
    val list = when (name) {
        "Popular" -> SampleData.anime.sortedByDescending { it.score }
        "Recently updated" -> SampleData.anime.reversed()
        else -> SampleData.anime
    }
    Page(name, back) { TitleGrid(list, go, Modifier.padding(it)) }
}

@Composable
fun MangaScreen(state: AppState, go: (String) -> Unit) {
    var query by rememberSaveable { mutableStateOf("") }
    Page("Manga") { padding ->
        Column(Modifier.padding(padding)) {
            SearchField(query, { query = it }, "Search manga")
            TitleGrid(searchTitles(SampleData.manga, query, null, true), go)
        }
    }
}

@Composable
fun DownloadsScreen(state: AppState, go: (String) -> Unit) {
    Page("Downloads", actions = {
        IconButton({ go("settings/downloads") }) { Icon(Icons.Rounded.Tune, "Download settings") }
    }) { padding ->
        if (state.downloads.isEmpty()) {
            Box(Modifier.padding(padding)) {
                EmptyState(Icons.Rounded.DownloadDone, "No downloads", "Saved episodes appear here.", "Browse") { go("browse") }
            }
            return@Page
        }
        LazyColumn(Modifier.padding(padding), contentPadding = PaddingValues(20.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
            item {
                Surface(color = MaterialTheme.colorScheme.primaryContainer, shape = MaterialTheme.shapes.extraLarge) {
                    Row(Modifier.fillMaxWidth().padding(24.dp)) {
                        listOf("Saved" to state.downloads.count { it.done }, "In queue" to state.downloads.count { !it.done }).forEach {
                            Column(Modifier.weight(1f)) {
                                Text("${it.second}", style = MaterialTheme.typography.displaySmall)
                                Text(it.first)
                            }
                        }
                    }
                }
            }
            items(state.downloads, key = { it.id }) { d ->
                val t = SampleData.title(d.titleId)
                Card(shape = MaterialTheme.shapes.large) {
                    ListItem(
                        headlineContent = { Text("${t.name} · E${d.episode}") },
                        supportingContent = {
                            Column {
                                Text(if (d.done) "Saved" else if (d.paused) "Paused" else "Queued ${(d.progress * 100).toInt()}%")
                                if (!d.done) LinearProgressIndicator({ d.progress }, Modifier.fillMaxWidth().padding(top = 6.dp))
                            }
                        },
                        trailingContent = {
                            Row {
                                IconButton({ if (d.done) go("watch/${t.id}/${d.episode}") else state.togglePause(d.id) }) {
                                    Icon(
                                        if (d.done || d.paused) Icons.Rounded.PlayArrow else Icons.Rounded.Pause,
                                        if (d.done) "Play" else if (d.paused) "Resume" else "Pause",
                                    )
                                }
                                IconButton({ state.removeDownload(d.id) }) { Icon(Icons.Rounded.Delete, "Remove") }
                            }
                        },
                    )
                }
            }
        }
    }
}

@Composable
fun LibraryScreen(state: AppState, go: (String) -> Unit) {
    var tab by rememberSaveable { mutableStateOf("Watching") }
    val options = ListStatus.entries.map { it.name } + "Favorites"
    val ids = if (tab == "Favorites") state.favorites.toList() else state.library.filterValues { it.name == tab }.keys.toList()
    Page("Your library", actions = {
        IconButton({ go("history") }) { Icon(Icons.Rounded.History, "Watch history") }
    }) { padding ->
        Column(Modifier.padding(padding)) {
            ChipRow(options, tab, { it }) { tab = it }
            if (ids.isEmpty()) EmptyState(Icons.Rounded.VideoLibrary, "This list is empty", "Add titles from their detail page.", "Browse") { go("browse") }
            else TitleGrid(ids.map(SampleData::title), go)
        }
    }
}
