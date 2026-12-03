package com.urbanshark.protection

import android.content.ActivityNotFoundException
import android.content.ClipData
import android.content.ClipboardManager
import android.content.Context
import android.content.Intent
import android.net.ConnectivityManager
import android.net.NetworkCapabilities
import android.os.Build
import android.provider.Settings as AndroidSettings
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.text.selection.SelectionContainer
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.unit.dp

enum class DnsState { UNSUPPORTED, NO_NETWORK, UNAVAILABLE, INACTIVE, AUTOMATIC_ENCRYPTED, HOSTNAME_ENCRYPTED }
data class DnsSnapshot(val state: DnsState, val hostname: String? = null, val vpn: Boolean = false)

object DnsStatus {
    fun classify(active: Boolean, hostname: String?, vpn: Boolean = false): DnsSnapshot =
        DnsSnapshot(when {
            !active -> DnsState.INACTIVE
            hostname.isNullOrBlank() -> DnsState.AUTOMATIC_ENCRYPTED
            else -> DnsState.HOSTNAME_ENCRYPTED
        }, hostname, vpn)

    fun read(context: Context): DnsSnapshot {
        if (Build.VERSION.SDK_INT < 28) return DnsSnapshot(DnsState.UNSUPPORTED)
        return try {
            val manager = context.getSystemService(ConnectivityManager::class.java)
                ?: return DnsSnapshot(DnsState.UNAVAILABLE)
            val network = manager.activeNetwork ?: return DnsSnapshot(DnsState.NO_NETWORK)
            val properties = manager.getLinkProperties(network) ?: return DnsSnapshot(DnsState.UNAVAILABLE)
            val vpn = manager.getNetworkCapabilities(network)?.hasTransport(NetworkCapabilities.TRANSPORT_VPN) == true
            classify(properties.isPrivateDnsActive, properties.privateDnsServerName, vpn)
        } catch (_: SecurityException) {
            DnsSnapshot(DnsState.UNAVAILABLE)
        }
    }
}

object DnsProvider {
    const val ADGUARD_DEFAULT = "dns.adguard-dns.com"
    fun hostname(input: String): String? = Hosts.normalize(input)
}
@Composable fun PrivateDnsSection() {
    val context = LocalContext.current
    var snapshot by remember { mutableStateOf(DnsStatus.read(context)) }
    var provider by rememberSaveable { mutableStateOf(DnsProvider.ADGUARD_DEFAULT) }
    var feedback by rememberSaveable { mutableStateOf("") }
    val launcher = rememberLauncherForActivityResult(ActivityResultContracts.StartActivityForResult()) {
        snapshot = DnsStatus.read(context)
    }
    val validHost = DnsProvider.hostname(provider)
    Text("System DNS", style = MaterialTheme.typography.titleLarge)
    Card(shape = MaterialTheme.shapes.extraLarge) {
        Column(Modifier.fillMaxWidth().padding(20.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
            Text(when(snapshot.state) {
                DnsState.UNSUPPORTED -> "Android 9 or newer required"
                DnsState.NO_NETWORK -> "No active network"
                DnsState.UNAVAILABLE -> "DNS status unavailable"
                DnsState.INACTIVE -> "Encrypted Private DNS not active"
                DnsState.AUTOMATIC_ENCRYPTED -> "Automatic encrypted DNS active"
                DnsState.HOSTNAME_ENCRYPTED -> "Private DNS connected"
            }, style = MaterialTheme.typography.headlineSmall)
            snapshot.hostname?.let { SelectionContainer { Text(it) } }
            if (snapshot.vpn) Text("Another VPN is active and may affect DNS.", color = MaterialTheme.colorScheme.error)
            Text("Android handles DNS directly. Urban-Shark starts no VPN or background tunnel. A connected DNS server is not proof that advertising is blocked.")
            OutlinedTextField(value = provider, onValueChange = { if(it.length <= 253) provider = it; feedback = "" },
                modifier = Modifier.fillMaxWidth(), label = { Text("Filtering DNS provider hostname") },
                singleLine = true, isError = validHost == null)
            Text("The default suggestion is AdGuard's public filtering DNS. DNS queries are sent to the selected provider under its privacy terms. Custom providers may not filter ads.",
                style = MaterialTheme.typography.bodySmall)
            Button(onClick = {
                val clip = context.getSystemService(ClipboardManager::class.java)
                if (clip == null || validHost == null) feedback = "Could not copy hostname."
                else { clip.setPrimaryClip(ClipData.newPlainText("Private DNS hostname", validHost)); feedback = "Hostname copied." }
            }, enabled = validHost != null && Build.VERSION.SDK_INT >= 28, modifier = Modifier.fillMaxWidth()) { Text("Copy provider hostname") }
            OutlinedButton(onClick = {
                try { launcher.launch(Intent(AndroidSettings.ACTION_WIRELESS_SETTINGS)); feedback = "" }
                catch (_: ActivityNotFoundException) {
                    try { launcher.launch(Intent(AndroidSettings.ACTION_SETTINGS)); feedback = "" }
                    catch (_: ActivityNotFoundException) { feedback = "Open system Settings manually." }
                }
            }, enabled = Build.VERSION.SDK_INT >= 28, modifier = Modifier.fillMaxWidth()) { Text("Open network settings") }
            Text("Find Private DNS, choose provider hostname, paste and save. On Samsung: Connections → More connection settings → Private DNS. To undo, restore your previous setting.")
            OutlinedButton(onClick = { snapshot = DnsStatus.read(context); feedback = "Status refreshed." },
                modifier = Modifier.fillMaxWidth()) { Text("Refresh DNS status") }
            if (feedback.isNotBlank()) Text(feedback, style = MaterialTheme.typography.bodyMedium)
            HorizontalDivider()
            Text("Limits", style = MaterialTheme.typography.titleMedium)
            Text("May filter separate advertising and tracking domains used by apps. Cannot selectively remove ads delivered through the same host as Instagram posts or YouTube video streams.")
        }
    }
}
