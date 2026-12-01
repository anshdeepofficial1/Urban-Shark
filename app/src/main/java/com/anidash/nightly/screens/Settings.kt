package com.anidash.nightly.screens

import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.selection.toggleable
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.ChevronRight
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.ui.Modifier
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.unit.dp
import com.anidash.nightly.AppState
import com.anidash.nightly.ThemeMode
import com.anidash.nightly.ui.*

sealed interface Setting {
    data class Switch(val label: String, val default: Boolean = false) : Setting
    data class Choice(val label: String, val options: List<String>) : Setting
    data class Link(val label: String, val route: String) : Setting
    data class Info(val label: String, val detail: String) : Setting
}

data class SettingsSpec(val title: String, val items: List<Setting>)

private fun s(label: String, default: Boolean = false) = Setting.Switch(label, default)
private fun c(label: String, vararg options: String) = Setting.Choice(label, options.toList())
private fun i(label: String, detail: String) = Setting.Info(label, detail)
private const val LATER = "Not connected in this UI build"

val settingsPages: Map<String, SettingsSpec> = linkedMapOf(
    "account" to SettingsSpec("Account", listOf(Setting.Link("Profile", "settings/profile"), i("Sign in", LATER))),
    "profile" to SettingsSpec("Profile", listOf(i("Display name", "Guest"), i("Avatar", LATER))),
    "tracking" to SettingsSpec("Tracking", listOf(s("Update progress automatically", true), s("Ask before updating"), i("AniList", LATER))),
    "theme" to SettingsSpec("Theme", emptyList()),
    "interface" to SettingsSpec("Interface", listOf(c("Card style", "Poster", "Compact"), c("Start page", "Home", "Library"), s("Large artwork", true))),
    "home-layout" to SettingsSpec("Home layout", listOf(s("Spotlight", true), s("Continue watching", true), s("Trending", true), s("Popular", true))),
    "content" to SettingsSpec("Content", listOf(c("Title language", "English", "Romaji", "Native"), s("Show adult content"))),
    "player" to SettingsSpec("Player", listOf(
        c("Preferred audio", "Japanese", "English"), s("Autoplay next episode", true), s("Skip intro button", true),
        Setting.Link("Subtitles", "settings/subtitles"), Setting.Link("Advanced player", "settings/advanced-player"),
    )),
    "subtitles" to SettingsSpec("Subtitles", listOf(c("Text size", "Medium", "Small", "Large"), c("Background", "Shadow", "Box", "None"))),
    "advanced-player" to SettingsSpec("Advanced player", listOf(s("Hardware decoding", true), s("Picture in picture", true), c("Buffer", "Balanced", "Large"))),
    "downloads" to SettingsSpec("Downloads", listOf(s("Wi-Fi only", true), c("Parallel downloads", "2", "1", "3"), i("Location", "App storage"))),
    "notifications" to SettingsSpec("Notifications", listOf(s("App updates", true), s("New episodes", true), s("Continue watching"), s("Downloads", true))),
    "permissions" to SettingsSpec("Permissions", listOf(i("Notifications", "Not requested"), i("Camera", "Not requested"), i("Storage", "Not requested"))),
    "security" to SettingsSpec("Security", listOf(s("App lock"), s("Hide content in recent apps"))),
    "devices" to SettingsSpec("Devices", listOf(i("Pair with QR code", LATER), i("Connected devices", "None"))),
    "data" to SettingsSpec("Data and storage", listOf(i("Back up library", LATER), i("Restore backup", LATER), i("Image cache", "0 MB"))),
    "experimental" to SettingsSpec("Experimental", listOf(s("Gesture seeking"), s("New episode layout"))),
    "update" to SettingsSpec("Updates", listOf(i("Installed version", "0.1.0 Nightly"), i("Check for updates", LATER))),
    "about" to SettingsSpec("About", listOf(i("AniDash Nightly", "Native Material 3 interface preview with sample data"), i("Developer", "Anshdeep Singh"), Setting.Link("Updates", "settings/update"))),
)

@Composable
fun SettingsScreen(go: (String) -> Unit, back: () -> Unit) {
    var query by rememberSaveable { mutableStateOf("") }
    Page("Settings", back) { padding ->
        Column(Modifier.padding(padding)) {
            SearchField(query, { query = it }, "Search settings")
            LazyColumn(contentPadding = PaddingValues(horizontal = 20.dp, vertical = 8.dp), verticalArrangement = Arrangement.spacedBy(4.dp)) {
                items(settingsPages.entries.filter { it.value.title.contains(query.trim(), true) }.toList()) { (key, spec) ->
                    ListItem(
                        headlineContent = { Text(spec.title) },
                        trailingContent = { Icon(Icons.Rounded.ChevronRight, null) },
                        modifier = Modifier.pressable { go("settings/$key") },
                    )
                }
            }
        }
    }
}

@Composable
private fun SwitchRow(label: String, checked: Boolean, onChange: (Boolean) -> Unit) {
    ListItem(
        headlineContent = { Text(label) },
        trailingContent = { Switch(checked, null) },
        modifier = Modifier.toggleable(checked, role = Role.Switch, onValueChange = onChange),
    )
}

@Composable
fun SettingsPage(page: String, state: AppState, go: (String) -> Unit, back: () -> Unit) {
    val spec = settingsPages[page] ?: SettingsSpec("Settings", emptyList())
    Page(spec.title, back) { padding ->
        LazyColumn(Modifier.padding(padding)) {
            if (page == "theme") {
                item { SectionHeader("Appearance") }
                item { ChipRow(ThemeMode.entries, state.themeMode, { it.name }) { state.themeMode = it } }
                item { SwitchRow("Dynamic colour (Android 12+)", state.dynamicColor) { state.dynamicColor = it } }
                item { SwitchRow("Pure black in dark mode", state.amoled) { state.amoled = it } }
            }
            items(spec.items) { setting ->
                when (setting) {
                    is Setting.Switch -> {
                        val key = "$page/${setting.label}"
                        SwitchRow(setting.label, state.toggle(key, setting.default)) { state.setToggle(key, it) }
                    }
                    is Setting.Choice -> Column {
                        SectionHeader(setting.label)
                        val key = "$page/${setting.label}"
                        ChipRow(setting.options, state.choice(key, setting.options.first()), { it }) { state.setChoice(key, it) }
                    }
                    is Setting.Link -> ListItem(
                        headlineContent = { Text(setting.label) },
                        trailingContent = { Icon(Icons.Rounded.ChevronRight, null) },
                        modifier = Modifier.pressable { go(setting.route) },
                    )
                    is Setting.Info -> ListItem(headlineContent = { Text(setting.label) }, supportingContent = { Text(setting.detail) })
                }
            }
        }
    }
}
