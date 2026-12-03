package com.urbanshark.protection

import android.content.Context
import android.content.pm.PackageManager
import android.os.Build
import android.os.Bundle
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
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp

data class AppInfo(val name: String, val id: String, val version: String?)
private val targets = listOf("Instagram" to "com.instagram.android", "YouTube" to "com.google.android.youtube", "Facebook" to "com.facebook.katana", "Reddit" to "com.reddit.frontpage", "Snapchat" to "com.snapchat.android")
private fun inspect(context: Context): List<AppInfo> = targets.map { (name, id) ->
    val version = try {
        @Suppress("DEPRECATION")
        context.packageManager.getPackageInfo(id, 0).versionName ?: "Unknown version"
    } catch (_: PackageManager.NameNotFoundException) { null } catch (_: SecurityException) { null }
    AppInfo(name, id, version)
}

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContent { SharkTheme { Dashboard() } }
    }
}
@Composable private fun SharkTheme(content: @Composable () -> Unit) {
    val dark = isSystemInDarkTheme()
    val colors = if (Build.VERSION.SDK_INT >= 31) {
        if (dark) dynamicDarkColorScheme(LocalContext.current) else dynamicLightColorScheme(LocalContext.current)
    } else if (dark) darkColorScheme(primary = Color(0xFFA9D2FF), onPrimary = Color(0xFF003354))
    else lightColorScheme(primary = Color(0xFF245F91), onPrimary = Color.White)
    MaterialTheme(colorScheme = colors, shapes = Shapes(extraLarge = RoundedCornerShape(32.dp)), content = content)
}

@Composable private fun Dashboard() {
    val ctx = LocalContext.current
    var tab by rememberSaveable { mutableIntStateOf(0) }
    var apps by remember { mutableStateOf(inspect(ctx)) }
    var result by rememberSaveable { mutableStateOf("") }
    val labels = listOf("Overview", "Apps", "Diagnostics")
    Scaffold(bottomBar = {
        NavigationBar { labels.forEachIndexed { index, label ->
            NavigationBarItem(selected = tab == index, onClick = { tab = index },
                icon = { Text(listOf("◉", "▦", "≋")[index], style = MaterialTheme.typography.titleLarge) },
                label = { Text(label) })
        } }
    }) { padding ->
        Column(Modifier.fillMaxSize().padding(padding).verticalScroll(rememberScrollState()).padding(horizontal = 24.dp, vertical = 20.dp),
            verticalArrangement = Arrangement.spacedBy(18.dp)) {
            Text("Urban-Shark", style = MaterialTheme.typography.titleLarge, fontWeight = FontWeight.SemiBold)
            when(tab) {
                0 -> {
                    Text("Protection", style = MaterialTheme.typography.displaySmall)
                    Card(shape = MaterialTheme.shapes.extraLarge, colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.secondaryContainer)) {
                        Column(Modifier.fillMaxWidth().padding(24.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                            Text("Research mode", style = MaterialTheme.typography.headlineMedium)
                            Text("No cross-app protection is active. Verify your device before enabling any supported engine.")
                            Button(onClick = { apps = inspect(ctx); tab = 1 }, modifier = Modifier.fillMaxWidth()) { Text("Check device compatibility") }
                        }
                    }
                    Text("Device", style = MaterialTheme.typography.titleMedium)
                    Text("Android ${Build.VERSION.RELEASE} · API ${Build.VERSION.SDK_INT}")
                    Text("${apps.count { it.version != null }} of ${apps.size} target apps detected")
                    HorizontalDivider()
                    Text("No VPN · No root requested · No replacement APK")
                    Text("Premium purchases are not available until protection is verified.", color = MaterialTheme.colorScheme.onSurfaceVariant)
                }
                1 -> {
                    Text("App compatibility", style = MaterialTheme.typography.headlineLarge)
                    Text("Installed versions are read locally. Detection is not proof of ad blocking.")
                    OutlinedButton(onClick = { apps = inspect(ctx) }) { Text("Refresh installed apps") }
                    apps.forEach { app ->
                        ListItem(headlineContent = { Text(app.name) },
                            supportingContent = { Text(app.version?.let { "Version $it · Protection unverified" } ?: "Not detected") })
                        HorizontalDivider()
                    }
                }
                else -> {
                    Text("Diagnostics", style = MaterialTheme.typography.headlineLarge)
                    Text("Rule evaluator", style = MaterialTheme.typography.titleMedium)
                    Text("Runs six deterministic domain-matching cases using reserved test domains. Does not access other apps.")
                    Button(onClick = { val (pass, total) = runControlledProbe(); result = "$pass / $total local rule cases passed" }) { Text("Run local rule test") }
                    if (result.isNotEmpty()) Text(result, style = MaterialTheme.typography.titleLarge)
                    HorizontalDivider()
                    Text("Runtime access", style = MaterialTheme.typography.titleMedium)
                    Text("Cross-app runtime integration is not implemented. No elevated permissions requested.")
                    Text("Data remains on this device. No telemetry or payment integration.")
                }
            }
        }
    }
}
