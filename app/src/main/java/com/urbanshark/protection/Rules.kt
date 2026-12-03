package com.urbanshark.protection

import java.net.IDN
import java.util.Locale

/** A local, deterministic domain-rule evaluator. Not a network interception engine. */
class DomainRules(blocked: Set<String>, exceptions: Set<String> = emptySet()) {
    private val deny = blocked.mapNotNull(::normalize).toSet()
    private val allow = exceptions.mapNotNull(::normalize).toSet()
    fun blocks(host: String): Boolean {
        val h = normalize(host) ?: return false
        fun matches(rule: String) = h == rule || h.endsWith(".$rule")
        return allow.none(::matches) && deny.any(::matches)
    }
    private fun normalize(raw: String): String? = runCatching {
        val host = IDN.toASCII(raw.trim().trimEnd('.'), IDN.USE_STD3_ASCII_RULES).lowercase(Locale.ROOT)
        host.takeIf { it.isNotEmpty() && it.contains('.') && it.length <= 253 }
    }.getOrNull()
}
fun runControlledProbe(): Pair<Int, Int> {
    val rules = DomainRules(setOf("ads.example.test"), setOf("safe.ads.example.test"))
    val cases = listOf("ads.example.test" to true, "a.ads.example.test" to true,
        "safe.ads.example.test" to false, "notads.example.test" to false,
        "ads.example.test.evil.test" to false, "ADS.EXAMPLE.TEST." to true)
    return cases.count { (host, expected) -> rules.blocks(host) == expected } to cases.size
}
