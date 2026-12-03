package com.urbanshark.protection

import android.net.Uri
import android.webkit.CookieManager
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import androidx.activity.compose.BackHandler
import androidx.compose.foundation.layout.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import androidx.compose.ui.viewinterop.AndroidView
import java.io.ByteArrayInputStream
import java.util.concurrent.atomic.AtomicLong
import java.util.concurrent.atomic.AtomicReference
import kotlinx.coroutines.delay

private data class BrowserPolicy(val enabled: Boolean, val rules: DomainRules)

private fun validHttps(uri: Uri): Boolean = uri.scheme.equals("https", true) &&
    !uri.host.isNullOrBlank() && uri.userInfo == null

private class FilteringClient(private val policy: AtomicReference<BrowserPolicy>,
    private val count: AtomicLong, private val navigation: (String) -> Unit) : WebViewClient() {
    override fun shouldOverrideUrlLoading(view: WebView, request: WebResourceRequest): Boolean =
        !validHttps(request.url)
    override fun onPageFinished(view: WebView, url: String) { navigation(url) }
    override fun shouldInterceptRequest(view: WebView, request: WebResourceRequest): WebResourceResponse? {
        val current = policy.get()
        if (!current.enabled || request.isForMainFrame || !validHttps(request.url)) return null
        if (!current.rules.blocks(request.url.host.orEmpty())) return null
        count.incrementAndGet()
        return WebResourceResponse("text/plain", "UTF-8", 403, "Blocked by local rule",
            mapOf("Cache-Control" to "no-store"), ByteArrayInputStream(ByteArray(0)))
    }
}

@Composable fun ProtectedBrowser(settings: Settings) {
    val browserSettings = settings
    val compiled = remember(settings.customRules) {
        DomainRules(StarterRules.rules.merge(RuleParser.parse(settings.customRules)))
    }
    val policy = remember { AtomicReference(BrowserPolicy(settings.enabled, compiled)) }
    SideEffect { policy.set(BrowserPolicy(settings.enabled, compiled)) }
    val counter = remember { AtomicLong(0) }
    var blocked by remember { mutableLongStateOf(0) }
    var address by rememberSaveable { mutableStateOf("") }
    var currentPage by rememberSaveable { mutableStateOf("") }
    var error by rememberSaveable { mutableStateOf<String?>(null) }
    var browser by remember { mutableStateOf<WebView?>(null) }
    LaunchedEffect(counter) { while (true) { blocked = counter.get(); delay(500) } }
    BackHandler(enabled = browser?.canGoBack() == true) { browser?.goBack() }
    DisposableEffect(Unit) {
        onDispose { browser?.let { it.stopLoading(); it.webViewClient = WebViewClient(); it.destroy() }; browser = null }
    }
    Column(Modifier.fillMaxSize().padding(horizontal = 16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
        Text("Protected browser", style = MaterialTheme.typography.headlineMedium)
        Text(if (settings.enabled) "$blocked requests blocked this session" else "Filtering paused")
        OutlinedTextField(value = address, onValueChange = { address = it; error = null },
            modifier = Modifier.fillMaxWidth(), label = { Text("HTTPS address") }, singleLine = true,
            isError = error != null)
        error?.let { Text(it, color = MaterialTheme.colorScheme.error) }
        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            Button(onClick = {
                val raw = address.trim()
                val candidate = if (raw.contains("://")) raw else "https://$raw"
                val uri = Uri.parse(candidate)
                if (validHttps(uri) && Hosts.normalize(uri.host.orEmpty()) != null) {
                    currentPage = candidate; browser?.loadUrl(candidate); error = null
                } else error = "Enter a valid HTTPS hostname."
            }, enabled = address.isNotBlank()) { Text("Open") }
            OutlinedButton(onClick = { browser?.goBack() }) { Text("Back") }
            OutlinedButton(onClick = { browser?.reload() }) { Text("Reload") }
        }
        Text(if (settings.javascript) "JavaScript on · third-party cookies off" else "JavaScript off · some sites may not work",
            style = MaterialTheme.typography.bodySmall)
        AndroidView(modifier = Modifier.fillMaxWidth().weight(1f), factory = { context ->
            WebView(context).apply {
                this.settings.apply {
                    javaScriptEnabled = browserSettings.javascript
                    domStorageEnabled = browserSettings.javascript
                    allowFileAccess = false
                    allowContentAccess = false
                    mixedContentMode = WebSettings.MIXED_CONTENT_NEVER_ALLOW
                    safeBrowsingEnabled = true
                    setSupportMultipleWindows(false)
                    javaScriptCanOpenWindowsAutomatically = false
                }
                CookieManager.getInstance().setAcceptThirdPartyCookies(this, false)
                webViewClient = FilteringClient(policy, counter) { url -> currentPage = url; address = url }
                browser = this
                if (validHttps(Uri.parse(currentPage))) loadUrl(currentPage)
            }
        }, update = { view ->
            view.settings.javaScriptEnabled = browserSettings.javascript
            view.settings.domStorageEnabled = browserSettings.javascript
        })
    }
}
