package com.anidash.nightly.screens

import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.pager.HorizontalPager
import androidx.compose.foundation.pager.rememberPagerState
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.rounded.Send
import androidx.compose.material.icons.rounded.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import com.anidash.nightly.AppState
import com.anidash.nightly.ThemeMode
import com.anidash.nightly.data.SampleData
import com.anidash.nightly.ui.*
import kotlinx.coroutines.launch

@Composable
fun OnboardingScreen(state: AppState, done: () -> Unit) {
    val pager = rememberPagerState { 3 }
    val scope = rememberCoroutineScope()
    val steps = listOf(
        "Find your next story" to "Browse, search and filter in one place.",
        "Keep your place" to "Lists, history and resume across your library.",
        "Make it yours" to "Pick a theme. You can change it later.",
    )
    Column(Modifier.fillMaxSize().safeDrawingPadding().padding(20.dp)) {
        TextButton(done, Modifier.align(Alignment.End)) { Text("Skip") }
        HorizontalPager(pager, Modifier.weight(1f)) { page ->
            Column(Modifier.fillMaxSize(), Arrangement.Center, Alignment.CenterHorizontally) {
                Artwork(page, "Ani Dash", Modifier.size(200.dp))
                Spacer(Modifier.height(24.dp))
                Text(steps[page].first, style = MaterialTheme.typography.displaySmall, textAlign = TextAlign.Center)
                Text(steps[page].second, textAlign = TextAlign.Center)
                if (page == 2) ChipRow(ThemeMode.entries, state.themeMode, { it.name }) { state.themeMode = it }
            }
        }
        LinearProgressIndicator({ (pager.currentPage + 1) / 3f }, Modifier.fillMaxWidth())
        Button(
            { if (pager.currentPage == 2) done() else scope.launch { pager.animateScrollToPage(pager.currentPage + 1) } },
            Modifier.fillMaxWidth().padding(top = 16.dp).height(56.dp),
        ) { Text(if (pager.currentPage == 2) "Get started" else "Continue") }
    }
}

@Composable
fun HistoryScreen(state: AppState, go: (String) -> Unit, back: () -> Unit) {
    Page("Watch history", back, actions = {
        if (state.history.isNotEmpty()) TextButton({ state.history.clear() }) { Text("Clear") }
    }) { padding ->
        if (state.history.isEmpty()) Box(Modifier.padding(padding)) {
            EmptyState(Icons.Rounded.History, "No history yet", "Episodes you open appear here.")
        } else LazyColumn(Modifier.padding(padding)) {
            items(state.history, key = { it.titleId }) { HistoryRow(it, go) }
        }
    }
}

@Composable
fun NewsScreen(go: (String) -> Unit, back: () -> Unit) {
    Page("News", back) { padding ->
        LazyColumn(Modifier.padding(padding), contentPadding = PaddingValues(20.dp), verticalArrangement = Arrangement.spacedBy(14.dp)) {
            items(SampleData.news) { n ->
                Card({ go("newsDetail/${n.id}") }, shape = MaterialTheme.shapes.extraLarge) {
                    Artwork(n.id, n.headline, Modifier.fillMaxWidth().height(140.dp))
                    Column(Modifier.padding(20.dp)) {
                        Text(n.headline, style = MaterialTheme.typography.titleLarge)
                        Text(n.age, style = MaterialTheme.typography.labelMedium)
                    }
                }
            }
        }
    }
}

@Composable
fun NewsDetailScreen(id: Int, back: () -> Unit) {
    val n = SampleData.news.firstOrNull { it.id == id } ?: SampleData.news.first()
    Page("Article", back) { padding ->
        LazyColumn(Modifier.padding(padding), contentPadding = PaddingValues(20.dp)) {
            item { Text(n.headline, style = MaterialTheme.typography.headlineMedium) }
            item { Text(n.age, Modifier.padding(vertical = 12.dp), style = MaterialTheme.typography.labelMedium) }
            item { Text(n.body, style = MaterialTheme.typography.bodyLarge) }
        }
    }
}

@Composable
fun NotificationsScreen(state: AppState, back: () -> Unit) {
    Page("Notifications", back, actions = { TextButton(state::markAllRead) { Text("Mark all read") } }) { padding ->
        LazyColumn(Modifier.padding(padding)) {
            items(state.notices, key = { it.id }) { n ->
                ListItem(
                    headlineContent = { Text(n.title) }, supportingContent = { Text(n.detail) },
                    trailingContent = { if (!n.read) Badge { Text("New") } },
                    modifier = Modifier.pressable { state.markRead(n.id) },
                )
            }
        }
    }
}

@Composable
fun AiChatScreen(back: () -> Unit) {
    val messages = remember { mutableStateListOf("Ask me for something to watch." to false) }
    var input by rememberSaveable { mutableStateOf("") }
    fun send() {
        if (input.isBlank()) return
        messages.add(input.trim() to true)
        messages.add("No assistant is connected yet. This is a placeholder reply." to false)
        input = ""
    }
    Page("Assistant", back) { padding ->
        Column(Modifier.padding(padding).imePadding()) {
            LazyColumn(Modifier.weight(1f), contentPadding = PaddingValues(20.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                items(messages) { (text, mine) ->
                    Box(Modifier.fillMaxWidth(), if (mine) Alignment.CenterEnd else Alignment.CenterStart) {
                        Surface(
                            shape = MaterialTheme.shapes.large,
                            color = if (mine) MaterialTheme.colorScheme.primaryContainer else MaterialTheme.colorScheme.surfaceVariant,
                        ) { Text(text, Modifier.padding(14.dp)) }
                    }
                }
            }
            Row(Modifier.padding(12.dp).navigationBarsPadding(), verticalAlignment = Alignment.CenterVertically) {
                OutlinedTextField(input, { input = it }, Modifier.weight(1f), placeholder = { Text("Message") }, shape = MaterialTheme.shapes.extraLarge)
                IconButton(::send, enabled = input.isNotBlank()) { Icon(Icons.AutoMirrored.Rounded.Send, "Send") }
            }
        }
    }
}

val quickDestinations = listOf(
    "Home" to "home", "Browse" to "browse", "Manga" to "manga", "Downloads" to "downloads",
    "Library" to "library", "Watch history" to "history", "News" to "news",
    "Notifications" to "notifications", "Assistant" to "ai", "Settings" to "settings",
    "Theme" to "settings/theme", "Devices" to "settings/devices",
)

@Composable
fun QuickAccessScreen(go: (String) -> Unit, back: () -> Unit) {
    var query by rememberSaveable { mutableStateOf("") }
    Page("Quick access", back) { padding ->
        Column(Modifier.padding(padding)) {
            SearchField(query, { query = it }, "Search app features")
            LazyColumn {
                items(quickDestinations.filter { it.first.contains(query.trim(), true) }) { (label, target) ->
                    ListItem(
                        headlineContent = { Text(label) },
                        trailingContent = { Icon(Icons.Rounded.ChevronRight, null) },
                        modifier = Modifier.pressable { go(target) },
                    )
                }
            }
        }
    }
}
