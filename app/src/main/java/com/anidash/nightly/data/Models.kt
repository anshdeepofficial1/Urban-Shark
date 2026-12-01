package com.anidash.nightly.data

enum class ListStatus(val label: String) {
    Watching("Watching"), Planning("Planning"), Completed("Completed"),
    Paused("Paused"), Dropped("Dropped")
}

data class Title(
    val id: Int,
    val name: String,
    val genres: List<String>,
    val score: Double,
    val year: Int,
    val episodes: Int,
    val synopsis: String,
    val isManga: Boolean = false,
)

data class NewsItem(val id: Int, val headline: String, val body: String, val age: String)
data class Notice(val id: Int, val title: String, val detail: String, val read: Boolean = false)
data class Download(val id: Int, val titleId: Int, val episode: Int, val progress: Float, val paused: Boolean = false) {
    val done: Boolean get() = progress >= 1f
}
data class HistoryEntry(val titleId: Int, val episode: Int, val progress: Float)
