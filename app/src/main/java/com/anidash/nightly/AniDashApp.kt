package com.anidash.nightly

import androidx.compose.foundation.layout.*
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.rounded.MenuBook
import androidx.compose.material.icons.rounded.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.platform.LocalConfiguration
import androidx.navigation.NavGraph.Companion.findStartDestination
import androidx.navigation.NavHostController
import androidx.navigation.NavType
import androidx.navigation.compose.*
import androidx.navigation.navArgument
import com.anidash.nightly.screens.*

private data class Tab(val route: String, val label: String, val icon: ImageVector)

private val tabs = listOf(
    Tab("home", "Home", Icons.Rounded.Home),
    Tab("browse", "Browse", Icons.Rounded.Explore),
    Tab("manga", "Manga", Icons.AutoMirrored.Rounded.MenuBook),
    Tab("downloads", "Downloads", Icons.Rounded.Download),
    Tab("library", "Library", Icons.Rounded.VideoLibrary),
)

@Composable
fun AniDashApp(state: AppState, nav: NavHostController = rememberNavController()) {
    val entry by nav.currentBackStackEntryAsState()
    val route = entry?.destination?.route
    val showNav = tabs.any { it.route == route }
    val wide = LocalConfiguration.current.screenWidthDp >= 600
    val select: (String) -> Unit = { target ->
        nav.navigate(target) {
            popUpTo(nav.graph.findStartDestination().id) { saveState = true }
            launchSingleTop = true
            restoreState = true
        }
    }
    Surface(Modifier.fillMaxSize()) {
        Row {
            if (wide && showNav) NavigationRail {
                tabs.forEach {
                    NavigationRailItem(route == it.route, { select(it.route) }, { Icon(it.icon, null) }, label = { Text(it.label) })
                }
            }
            Scaffold(
                Modifier.weight(1f),
                contentWindowInsets = WindowInsets(0),
                bottomBar = {
                    if (!wide && showNav) NavigationBar {
                        tabs.forEach {
                            NavigationBarItem(route == it.route, { select(it.route) }, { Icon(it.icon, null) }, label = { Text(it.label, maxLines = 1) })
                        }
                    }
                },
            ) { padding ->
                Box(Modifier.padding(padding).consumeWindowInsets(padding)) { Routes(state, nav) }
            }
        }
    }
}

@Composable
private fun Routes(state: AppState, nav: NavHostController) {
    val go: (String) -> Unit = { nav.navigate(it) }
    val back: () -> Unit = { nav.popBackStack() }
    val id = listOf(navArgument("id") { type = NavType.IntType })
    val idAndNumber = id + navArgument("n") { type = NavType.IntType }
    val start = remember { if (state.onboarded) "home" else "onboarding" }

    NavHost(nav, startDestination = start) {
        composable("onboarding") {
            OnboardingScreen(state) {
                state.onboarded = true
                nav.navigate("home") { popUpTo("onboarding") { inclusive = true } }
            }
        }
        composable("home") { HomeScreen(state, go) }
        composable("browse") { BrowseScreen(go) }
        composable("manga") { MangaScreen(state, go) }
        composable("downloads") { DownloadsScreen(state, go) }
        composable("library") { LibraryScreen(state, go) }
        composable("section/{name}") { SectionScreen(it.arguments?.getString("name").orEmpty(), go, back) }
        composable("details/{id}", id) { DetailsScreen(it.arguments!!.getInt("id"), state, go, back) }
        composable("watch/{id}/{n}", idAndNumber) {
            PlayerScreen(it.arguments!!.getInt("id"), it.arguments!!.getInt("n"), state, back)
        }
        composable("mangaDetails/{id}", id) { MangaDetailsScreen(it.arguments!!.getInt("id"), state, go, back) }
        composable("reader/{id}/{n}", idAndNumber) {
            ReaderScreen(it.arguments!!.getInt("id"), it.arguments!!.getInt("n"), back)
        }
        composable("history") { HistoryScreen(state, go, back) }
        composable("news") { NewsScreen(go, back) }
        composable("newsDetail/{id}", id) { NewsDetailScreen(it.arguments!!.getInt("id"), back) }
        composable("notifications") { NotificationsScreen(state, back) }
        composable("ai") { AiChatScreen(back) }
        composable("quick") { QuickAccessScreen(go, back) }
        composable("settings") { SettingsScreen(go, back) }
        composable("settings/{page}") { SettingsPage(it.arguments?.getString("page").orEmpty(), state, go, back) }
    }
}
