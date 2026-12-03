package com.urbanshark.protection
import org.junit.Assert.*
import org.junit.Test
class RulesTest {
    @Test fun fixture() { assertEquals(6 to 6, runControlledProbe()) }
    @Test fun malformed() { assertFalse(DomainRules(setOf("ads.example.test")).blocks("https://ads.example.test")) }
    @Test fun exception() { assertFalse(DomainRules(setOf("example.test"), setOf("safe.example.test")).blocks("child.safe.example.test")) }
    @Test fun suffixBoundary() { assertFalse(DomainRules(setOf("example.test")).blocks("notexample.test")) }
    @Test fun idn() { assertEquals("xn--bcher-kva.test", Hosts.normalize("bücher.test")) }
    @Test fun parser() { val r = RuleParser.parse("# comment\nEXAMPLE.TEST.\n@@safe.example.test"); assertEquals(setOf("example.test"),r.blocked); assertEquals(setOf("safe.example.test"),r.exceptions) }
    @Test(expected = IllegalArgumentException::class) fun rejectsUrl() { RuleParser.parse("https://example.test") }
    @Test(expected = IllegalArgumentException::class) fun rejectsOversize() { RuleParser.parse("a".repeat(RuleParser.MAX_CHARS + 1)) }
    @Test fun merge() { assertFalse(DomainRules(StarterRules.rules.merge(RuleParser.parse("@@doubleclick.net"))).blocks("ad.doubleclick.net")) }
}
