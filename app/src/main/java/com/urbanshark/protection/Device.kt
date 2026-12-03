package com.urbanshark.protection

import android.content.Context
import android.content.pm.PackageManager
import android.os.Build

enum class NativeSupport { NOT_INSTALLED, NOT_VERIFIED, INSPECTION_UNAVAILABLE }
data class AppInfo(val name: String, val id: String, val version: String?, val versionCode: Long?, val support: NativeSupport)
object DeviceInspector {
    private val targets = listOf("Instagram" to "com.instagram.android", "YouTube" to "com.google.android.youtube",
        "Facebook" to "com.facebook.katana", "Reddit" to "com.reddit.frontpage", "Snapchat" to "com.snapchat.android")
    fun inspect(context: Context): List<AppInfo> = targets.map { (name, id) ->
        try {
            @Suppress("DEPRECATION")
            val info = context.packageManager.getPackageInfo(id, 0)
            @Suppress("DEPRECATION")
            val code = if (Build.VERSION.SDK_INT >= 28) info.longVersionCode else info.versionCode.toLong()
            AppInfo(name, id, info.versionName, code, NativeSupport.NOT_VERIFIED)
        } catch (_: PackageManager.NameNotFoundException) {
            AppInfo(name, id, null, null, NativeSupport.NOT_INSTALLED)
        } catch (_: SecurityException) {
            AppInfo(name, id, null, null, NativeSupport.INSPECTION_UNAVAILABLE)
        }
    }
}

/** Cooperative in-process contract for an app that explicitly integrates our SDK. */
data class FeedItem(val id: String, val sponsored: Boolean)
fun filterAuthorizedFeed(items: List<FeedItem>, enabled: Boolean): List<FeedItem> =
    if (enabled) items.filterNot { it.sponsored } else items

fun runCooperativeProbe(): Boolean {
    val fixture = listOf(FeedItem("article-1", false), FeedItem("paid-1", true), FeedItem("article-2", false))
    return filterAuthorizedFeed(fixture, false) == fixture &&
        filterAuthorizedFeed(fixture, true).map { it.id } == listOf("article-1", "article-2")
}
