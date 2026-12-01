package com.anidash.nightly

import com.anidash.nightly.data.ListStatus
import com.anidash.nightly.data.SampleData
import org.junit.Assert.*
import org.junit.Test

class AppStateTest {
    @Test fun searchFiltersAndSorts() {
        val result = searchTitles(SampleData.anime, " the ", null, true)
        assertEquals(listOf(2), result.map { it.id })
        val top = searchTitles(SampleData.anime, "", "Mystery", true)
        assertEquals(listOf(2, 6), top.map { it.id })
    }

    @Test fun libraryAndDownloads() {
        val state = AppState()
        state.setStatus(3, ListStatus.Planning)
        assertEquals(ListStatus.Planning, state.library[3])
        state.setStatus(3, null)
        assertNull(state.library[3])
        val before = state.downloads.size
        state.queueDownload(3, 1)
        state.queueDownload(3, 1)
        assertEquals(before + 1, state.downloads.size)
    }

    @Test fun historyKeepsLatestPerTitle() {
        val state = AppState()
        state.record(1, 9, 2f)
        assertEquals(1, state.history.count { it.titleId == 1 })
        assertEquals(9, state.history.first().episode)
        assertEquals(1f, state.history.first().progress)
    }
}
