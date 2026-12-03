package com.urbanshark.protection

import java.net.IDN
import java.util.Locale

object Hosts {
    fun normalize(raw: String): String? = runCatching {
        val h = IDN.toASCII(raw.trim().trimEnd('.'), IDN.USE_STD3_ASCII_RULES).lowercase(Locale.ROOT)
        h.takeIf { it.length in 3..253 && it.contains('.') && it.split('.').all { label -> label.isNotEmpty() && label.length <= 63 } &&
            it.any { c -> c in 'a'..'z' } }
    }.getOrNull()
}

data class RuleSet(val blocked: Set<String>, val exceptions: Set<String> = emptySet()) {
    fun merge(other: RuleSet) = RuleSet(blocked + other.blocked, exceptions + other.exceptions)
}
enum class RuleDecision { BLOCK, ALLOW_EXCEPTION, NO_MATCH, INVALID_HOST }

class DomainRules(blocked: Set<String>, exceptions: Set<String> = emptySet()) {
    constructor(rules: RuleSet) : this(rules.blocked, rules.exceptions)
    private val deny = blocked.mapNotNull(Hosts::normalize).toSet()
    private val allow = exceptions.mapNotNull(Hosts::normalize).toSet()
    private fun matches(host: String, rules: Set<String>): Boolean {
        var suffix = host
        while (true) {
            if (suffix in rules) return true
            val dot = suffix.indexOf('.')
            if (dot < 0) return false
            suffix = suffix.substring(dot + 1)
        }
    }
    fun decide(host: String): RuleDecision {
        val h = Hosts.normalize(host) ?: return RuleDecision.INVALID_HOST
        return when {
            matches(h, allow) -> RuleDecision.ALLOW_EXCEPTION
            matches(h, deny) -> RuleDecision.BLOCK
            else -> RuleDecision.NO_MATCH
        }
    }
    fun blocks(host: String) = decide(host) == RuleDecision.BLOCK
}

object RuleParser {
    const val MAX_CHARS = 200_000
    const val MAX_LINES = 10_000
    fun parse(text: String): RuleSet {
        require(text.length <= MAX_CHARS) { "Rule list is too large." }
        val lines = text.lineSequence().take(MAX_LINES + 1).toList()
        require(lines.size <= MAX_LINES) { "Too many rule lines." }
        val deny = linkedSetOf<String>()
        val allow = linkedSetOf<String>()
        lines.forEachIndexed { index, raw ->
            val line = raw.trim()
            if (line.isEmpty() || line.startsWith("#") || line.startsWith("!")) return@forEachIndexed
            val exception = line.startsWith("@@")
            val host = Hosts.normalize(if (exception) line.substring(2) else line)
                ?: throw IllegalArgumentException("Invalid domain at line ${index + 1}.")
            (if (exception) allow else deny).add(host)
        }
        return RuleSet(deny, allow)
    }
}
object StarterRules {
    // Small, auditable starter list; not a comprehensive third-party filter list.
    val rules = RuleSet(setOf("doubleclick.net", "googlesyndication.com", "googleadservices.com",
        "adnxs.com", "adsrvr.org", "criteo.com", "criteo.net", "taboola.com", "outbrain.com"))
}
fun runControlledProbe(): Pair<Int, Int> {
    val rules = DomainRules(setOf("ads.example.test"), setOf("safe.ads.example.test"))
    val cases = listOf("ads.example.test" to true, "a.ads.example.test" to true,
        "safe.ads.example.test" to false, "notads.example.test" to false,
        "ads.example.test.evil.test" to false, "ADS.EXAMPLE.TEST." to true)
    return cases.count { (host, expected) -> rules.blocks(host) == expected } to cases.size
}
