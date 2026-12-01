package com.anidash.nightly.data

/** Placeholder catalogue with invented titles. Replace with your own data layer. */
object SampleData {
    private fun t(id: Int, name: String, genres: String, score: Double, year: Int, count: Int, manga: Boolean = false) =
        Title(
            id, name, genres.split(","), score, year, count,
            "$name follows an unlikely crew whose small choice pulls them into a much larger story. " +
                "This is sample text for layout, long enough to wrap over several lines and test expansion.",
            manga,
        )

    val anime = listOf(
        t(1, "Skyline Courier", "Action,Adventure", 8.6, 2026, 24),
        t(2, "The Quiet Observatory", "Drama,Mystery", 9.1, 2025, 12),
        t(3, "Lantern Street Cafe", "Slice of Life,Comedy", 7.9, 2026, 13),
        t(4, "Iron Tide", "Action,Sci-Fi", 8.2, 2024, 26),
        t(5, "Paper Moon Academy", "Fantasy,Comedy", 7.4, 2026, 12),
        t(6, "Ninth Signal", "Mystery,Sci-Fi", 8.8, 2025, 11),
        t(7, "Harvest of Embers", "Fantasy,Drama", 8.0, 2023, 24),
        t(8, "Overtime Heroes", "Comedy,Action", 7.7, 2026, 12),
    )
    val manga = listOf(
        t(101, "Ink and Thunder", "Action,Fantasy", 8.4, 2025, 48, true),
        t(102, "Window Seat", "Slice of Life,Drama", 8.9, 2024, 31, true),
        t(103, "Clockwork Orchard", "Mystery,Fantasy", 8.1, 2026, 17, true),
        t(104, "Last Train North", "Drama,Adventure", 7.8, 2023, 62, true),
    )
    fun title(id: Int): Title = (anime + manga).firstOrNull { it.id == id } ?: anime.first()
    val genres: List<String> get() = anime.flatMap { it.genres }.distinct().sorted()
    val characters = listOf("Aoi" to "Main", "Ren" to "Main", "Mika" to "Supporting", "Professor Hale" to "Supporting")
    val news = listOf(
        NewsItem(1, "Sample: Winter season line-up announced", "Placeholder article body used to lay out the reading view. It has enough text to show comfortable line length and spacing.", "2h ago"),
        NewsItem(2, "Sample: Skyline Courier gets a second cour", "Placeholder article body for the second story.", "1d ago"),
        NewsItem(3, "Sample: Original soundtrack release dated", "Placeholder article body for the third story.", "3d ago"),
    )
}
