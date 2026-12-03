package com.urbanshark.protection
import org.junit.Assert.*
import org.junit.Test
class RulesTest {
    @Test fun fixture() { assertEquals(6 to 6, runControlledProbe()) }
    @Test fun malformed() { assertFalse(DomainRules(setOf("ads.example.test")).blocks("https://ads.example.test")) }
    @Test fun exception() { assertFalse(DomainRules(setOf("example.test"), setOf("safe.example.test")).blocks("child.safe.example.test")) }
}
