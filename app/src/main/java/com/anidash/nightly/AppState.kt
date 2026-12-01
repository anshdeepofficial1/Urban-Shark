package com.anidash.nightly

import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateListOf
import androidx.compose.runtime.mutableStateMapOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.lifecycle.ViewModel
import com.anidash.nightly.data.*

enum class ThemeMode { System, Light, Dark }

/** In-memory UI state. Nothing here is persisted or sent anywhere. */
class AppState : ViewModel() {
    var themeMode by mutableStateOf(ThemeMode.System)
    var dynamicColor by mutableStateOf(false)
    var amoled by mutableStateOf(false)
    var onboarded by mutableStateOf(false)

    private val toggles = mutableStateMapOf<String, Boolean>()
    private val choices = mutableStateMapOf<String, String>()
    fun toggle(key: String, default: Boolean = false) = toggles[key] ?: default
    fun setToggle(key: String, value: Boolean) { toggles[key] = value }
    fun choice(key: String, default: String) = choices[key] ?: default
    fun setChoice(key: String, value: String) { choices[key] = value }

    val library = mutableStateMapOf(
        1 to ListStatus.Watching, 2 to ListStatus.Watching, 4 to ListStatus.Planning,
        7 to ListStatus.Completed, 101 to ListStatus.Watching,
    )
    val favorites = mutableStateListOf(2)
    val history = mutableStateListOf(HistoryEntry(1, 5, .6f), HistoryEntry(2, 3, .25f), HistoryEntry(6, 8, .85f))
    val downloads = mutableStateListOf(Download(1, 1, 4, 1f), Download(2, 1, 5, .45f), Download(3, 2, 1, .1f, true))
    val notices = mutableStateListOf(
        Notice(1, "New episode", "Skyline Courier episode 6 is listed"),
        Notice(2, "Download complete", "Skyline Courier episode 4"),
        Notice(3, "Welcome", "This build uses sample data", true),
    )

    fun toggleFavorite(id: Int) { if (!favorites.remove(id)) favorites.add(id) }
    fun setStatus(id: Int, status: ListStatus?) { if (status == null) library.remove(id) else library[id] = status }

    fun record(titleId: Int, episode: Int, progress: Float) {
        history.removeAll { it.titleId == titleId }
        history.add(0, HistoryEntry(titleId, episode, progress.coerceIn(0f, 1f)))
    }

    fun queueDownload(titleId: Int, episode: Int) {
        if (downloads.any { it.titleId == titleId && it.episode == episode }) return
        downloads.add(Download((downloads.maxOfOrNull { it.id } ?: 0) + 1, titleId, episode, 0f))
    }

    fun togglePause(id: Int) {
        val i = downloads.indexOfFirst { it.id == id }
        if (i >= 0 && !downloads[i].done) downloads[i] = downloads[i].copy(paused = !downloads[i].paused)
    }

    fun removeDownload(id: Int) { downloads.removeAll { it.id == id } }

    fun markRead(id: Int) {
        val i = notices.indexOfFirst { it.id == id }
        if (i >= 0) notices[i] = notices[i].copy(read = true)
    }

    fun markAllRead() { notices.indices.forEach { notices[it] = notices[it].copy(read = true) } }
}

fun searchTitles(items: List<Title>, query: String, genre: String?, byScore: Boolean): List<Title> =
    items.filter { it.name.contains(query.trim(), ignoreCase = true) && (genre == null || genre in it.genres) }
        .sortedBy { if (byScore) -it.score else -it.year.toDouble() }
