package com.urbanshark.protection

import android.content.Context

data class Settings(val enabled: Boolean = true, val javascript: Boolean = false, val customRules: String = "")
class SettingsStore(context: Context) {
    private val prefs = context.getSharedPreferences("protection_settings_v1", Context.MODE_PRIVATE)
    fun read(): Settings {
        val raw = prefs.getString("rules", "").orEmpty()
        val valid = runCatching { RuleParser.parse(raw) }.isSuccess
        return Settings(prefs.getBoolean("enabled", true), prefs.getBoolean("javascript", false),
            if (valid) raw else "")
    }
    fun save(settings: Settings) {
        RuleParser.parse(settings.customRules)
        prefs.edit().putBoolean("enabled", settings.enabled).putBoolean("javascript", settings.javascript)
            .putString("rules", settings.customRules).apply()
    }
}
