package com.anidash.nightly

import androidx.compose.ui.test.junit4.createComposeRule
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.performClick
import androidx.navigation.NavHostController
import androidx.navigation.compose.rememberNavController
import com.anidash.nightly.screens.settingsPages
import com.anidash.nightly.ui.AniDashTheme
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config

/** Composes every route once so that crashes on open fail the build. */
@RunWith(RobolectricTestRunner::class)
@Config(sdk = [34])
class ScreensTest {
    @get:Rule val compose = createComposeRule()

    private val routes = listOf(
        "home", "browse", "manga", "downloads", "library", "section/Popular", "details/1", "watch/1/1",
        "mangaDetails/101", "reader/101/1", "history", "news", "newsDetail/1", "notifications", "ai",
        "quick", "settings",
    ) + settingsPages.keys.map { "settings/$it" }

    private fun openAll() {
        lateinit var nav: NavHostController
        val state = AppState().apply { onboarded = true }
        compose.setContent {
            nav = rememberNavController()
            AniDashTheme(ThemeMode.Light, false, false) { AniDashApp(state, nav) }
        }
        routes.forEach { route ->
            compose.runOnUiThread { nav.navigate(route) }
            compose.waitForIdle()
        }
    }

    @Test fun everyRouteOpensOnPhone() = openAll()

    @Config(sdk = [34], qualifiers = "w900dp-h600dp")
    @Test fun everyRouteOpensOnTablet() = openAll()

    @Test fun onboardingCanBeSkipped() {
        val state = AppState()
        compose.setContent { AniDashTheme(ThemeMode.Dark, false, true) { AniDashApp(state) } }
        compose.onNodeWithText("Skip").performClick()
        compose.waitForIdle()
        compose.onNodeWithText("AniDash").assertExists()
    }
}
