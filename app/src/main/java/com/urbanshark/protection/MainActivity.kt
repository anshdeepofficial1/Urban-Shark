package com.urbanshark.protection

import android.os.Build
import android.os.Bundle
import androidx.core.splashscreen.SplashScreen.Companion.installSplashScreen
import androidx.activity.enableEdgeToEdge
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.Home
import androidx.compose.material.icons.outlined.Apps
import androidx.compose.material.icons.outlined.Language
import androidx.compose.material.icons.outlined.Settings
import androidx.compose.foundation.Image
import androidx.compose.ui.res.painterResource
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        installSplashScreen()
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()
        setContent { SharkTheme { AppEntry() } }
    }
}
@Composable private fun SharkTheme(content: @Composable () -> Unit) {
    val dark = isSystemInDarkTheme()
    val context = LocalContext.current
    val colors = if (Build.VERSION.SDK_INT >= 31) {
        if (dark) dynamicDarkColorScheme(context) else dynamicLightColorScheme(context)
    } else if (dark) darkColorScheme(primary = Color(0xFFA9F3D2), onPrimary = Color(0xFF00382A),
        primaryContainer = Color(0xFF19513E), onPrimaryContainer = Color(0xFFC7F5E2))
    else lightColorScheme(primary = Color(0xFF206B53), onPrimary = Color.White,
        primaryContainer = Color(0xFFC7F5E2), onPrimaryContainer = Color(0xFF002117))
    MaterialTheme(colorScheme = colors, shapes = Shapes(large = RoundedCornerShape(24.dp),
        extraLarge = RoundedCornerShape(32.dp)), content = content)
}
private val tabs = listOf("Home", "Apps", "Browser", "Settings")
private val tabIcons = listOf(Icons.Outlined.Home, Icons.Outlined.Apps, Icons.Outlined.Language, Icons.Outlined.Settings)
@Composable private fun AppEntry() {
    val context = LocalContext.current
    val prefs = remember { context.getSharedPreferences("onboarding", android.content.Context.MODE_PRIVATE) }
    var seen by remember { mutableStateOf(prefs.getBoolean("complete", false)) }
    if (seen) ProtectionApp() else Scaffold { padding ->
        Box(Modifier.fillMaxSize().padding(padding), contentAlignment = Alignment.Center) {
            Column(Modifier.widthIn(max = 520.dp).fillMaxWidth().verticalScroll(rememberScrollState()).padding(28.dp),
                verticalArrangement = Arrangement.spacedBy(20.dp)) {
                Image(painterResource(R.drawable.ic_shieldmark), contentDescription = null, modifier = Modifier.size(88.dp))
                Text("Meet AdVanta", style = MaterialTheme.typography.displaySmall, fontWeight = FontWeight.Bold)
                Text("A calmer way to browse.", style = MaterialTheme.typography.headlineSmall)
                Text("Explore privacy controls without a VPN or modified app installations.")
                Card(shape = MaterialTheme.shapes.extraLarge, colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.secondaryContainer)) {
                    Column(Modifier.padding(20.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                        Text("What is available", style = MaterialTheme.typography.titleLarge)
                        Text("Protected browser and optional system Private DNS setup.")
                        Text("Native Instagram and YouTube ad removal is not supported in this preview.")
                    }
                }
                Button(onClick = { prefs.edit().putBoolean("complete", true).apply(); seen = true }, modifier = Modifier.fillMaxWidth().heightIn(min = 56.dp)) { Text("Get started") }
                Text("No account or payment required for this debug preview.", style = MaterialTheme.typography.bodySmall)
            }
        }
    }
}
@Composable private fun ProtectionApp() {
    val ctx = LocalContext.current
    val store = remember { SettingsStore(ctx.applicationContext) }
    var settings by remember { mutableStateOf(store.read()) }
    var tab by rememberSaveable { mutableIntStateOf(0) }
    var apps by remember { mutableStateOf(DeviceInspector.inspect(ctx)) }
    fun save(next: Settings) { store.save(next); settings = next }
    BoxWithConstraints(Modifier.fillMaxSize()) {
        val wide = maxWidth >= 700.dp
        Scaffold(bottomBar = {
            if (!wide) NavigationBar { tabs.forEachIndexed { i, label ->
                NavigationBarItem(selected = i == tab, onClick = { tab = i },
                    icon = { Icon(tabIcons[i], contentDescription = null) }, label = { Text(label) })
            } }
        }) { padding ->
            Row(Modifier.fillMaxSize().padding(padding)) {
                if (wide) NavigationRail { tabs.forEachIndexed { i, label ->
                    NavigationRailItem(selected = i == tab, onClick = { tab = i },
                        icon = { Icon(tabIcons[i], contentDescription = null) }, label = { Text(label) })
                } }
                if (tab == 2) Box(Modifier.weight(1f).fillMaxHeight().padding(top = 12.dp)) { ProtectedBrowser(settings) }
                else Box(Modifier.weight(1f).fillMaxHeight(), contentAlignment = Alignment.TopCenter) {
                    Column(Modifier.widthIn(max = 760.dp).fillMaxWidth().verticalScroll(rememberScrollState())
                        .padding(horizontal = 24.dp, vertical = 20.dp), verticalArrangement = Arrangement.spacedBy(18.dp)) {
                        Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                            Image(painterResource(R.drawable.ic_shieldmark), contentDescription = null, modifier = Modifier.size(34.dp))
                            Text("AdVanta", style = MaterialTheme.typography.titleLarge, fontWeight = FontWeight.SemiBold)
                        }
                        when(tab) {
                            0 -> Overview(settings, apps.count { it.support == NativeSupport.NOT_VERIFIED },
                                { save(settings.copy(enabled = it)) }, { tab = 2 }, { apps = DeviceInspector.inspect(ctx); tab = 1 })
                            1 -> AppsPage(apps) { apps = DeviceInspector.inspect(ctx) }
                            3 -> SettingsPage(settings, ::save)
                        }
                    }
                }
            }
        }
    }
}

@Composable private fun Overview(settings: Settings, detected: Int, toggle: (Boolean) -> Unit,
    browse: () -> Unit, inspect: () -> Unit) {
    Text("Your protection", style = MaterialTheme.typography.displaySmall)
    Card(shape = MaterialTheme.shapes.extraLarge,
        colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.primaryContainer)) {
        Column(Modifier.fillMaxWidth().padding(24.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
            Text(if (settings.enabled) "Browser filtering enabled" else "Browser filtering paused",
                style = MaterialTheme.typography.headlineMedium)
            Text("Applies only to pages opened inside AdVanta. Official Android apps are unchanged.")
            Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                Text("Filter web requests", Modifier.weight(1f)); Switch(checked = settings.enabled, onCheckedChange = toggle)
            }
            Button(onClick = browse, modifier = Modifier.fillMaxWidth()) { Text("Open protected browser") }
        }
    }
    PrivateDnsSection()
    Text("Native app compatibility", style = MaterialTheme.typography.titleLarge)
    Text("$detected installed target apps detected · no native app protection verified")
    OutlinedButton(onClick = inspect, modifier = Modifier.fillMaxWidth()) { Text("Inspect installed apps") }
    HorizontalDivider()
    Text("Android ${Build.VERSION.RELEASE} · API ${Build.VERSION.SDK_INT}")
    Text("No VPN · no root · no replacement APK")
    Text("Premium purchasing is unavailable until the native protection capability is verified.",
        color = MaterialTheme.colorScheme.onSurfaceVariant)
}
@Composable private fun AppsPage(apps: List<AppInfo>, refresh: () -> Unit) {
    Text("App compatibility", style = MaterialTheme.typography.headlineLarge)
    Text("Versions are inspected locally. No other app is altered.")
    OutlinedButton(onClick = refresh) { Text("Refresh installed apps") }
    apps.forEach { app ->
        ListItem(headlineContent = { Text(app.name) }, supportingContent = {
            Text(when (app.support) {
                NativeSupport.NOT_INSTALLED -> "Not detected"
                NativeSupport.INSPECTION_UNAVAILABLE -> "Inspection unavailable"
                NativeSupport.NOT_VERIFIED -> "Version ${app.version ?: "unknown"} · code ${app.versionCode} · native protection unsupported"
            })
        })
        HorizontalDivider()
    }
}
@Composable private fun SettingsPage(settings: Settings, save: (Settings) -> Unit) {
    var draft by rememberSaveable(settings.customRules) { mutableStateOf(settings.customRules) }
    var status by rememberSaveable { mutableStateOf("") }
    var invalid by rememberSaveable { mutableStateOf(false) }
    var probe by rememberSaveable { mutableStateOf("") }
    Text("Settings", style = MaterialTheme.typography.headlineLarge)
    Row(verticalAlignment = Alignment.CenterVertically) {
        Column(Modifier.weight(1f)) {
            Text("JavaScript", style = MaterialTheme.typography.titleMedium)
            Text("Enable for sites that need scripting.", style = MaterialTheme.typography.bodyMedium)
        }
        Switch(checked = settings.javascript, onCheckedChange = { save(settings.copy(javascript = it)) })
    }
    HorizontalDivider()
    Text("Custom domain rules", style = MaterialTheme.typography.titleLarge)
    Text("One domain per line. Prefix with @@ for an exception. Lines beginning with # or ! are comments.")
    OutlinedTextField(value = draft, onValueChange = {
        if (it.length <= RuleParser.MAX_CHARS) { draft = it; invalid = false; status = "" }
    }, modifier = Modifier.fillMaxWidth(), label = { Text("Local rules") }, minLines = 4, maxLines = 8, isError = invalid)
    Button(onClick = {
        try {
            val parsed = RuleParser.parse(draft); save(settings.copy(customRules = draft))
            status = "Saved ${parsed.blocked.size} block rules and ${parsed.exceptions.size} exceptions."; invalid = false
        } catch (e: IllegalArgumentException) { status = e.message ?: "Invalid rules."; invalid = true }
    }, modifier = Modifier.fillMaxWidth()) { Text("Save rules") }
    if (status.isNotEmpty()) Text(status, color = if (invalid) MaterialTheme.colorScheme.error else MaterialTheme.colorScheme.onSurface)
    HorizontalDivider()
    Text("Diagnostics", style = MaterialTheme.typography.titleLarge)
    Text("Run local domain-rule and cooperative feed fixtures. These are not tests of installed third-party apps.")
    OutlinedButton(onClick = {
        val (passed, total) = runControlledProbe()
        probe = "$passed/$total domain cases · cooperative fixture " + if (runCooperativeProbe()) "passed" else "failed"
    }) { Text("Run local diagnostics") }
    if (probe.isNotEmpty()) Text(probe)
    Text("Privacy", style = MaterialTheme.typography.titleLarge)
    Text("No telemetry, remote logs, payment collection or VPN. Browser traffic goes to the website; system DNS queries go to the provider you select.")
}
