package com.urbanshark.protection
import java.security.KeyPairGenerator
import java.security.Signature
import java.util.Base64
import org.junit.Assert.*
import org.junit.Test
class TrustTest {
    private val keys = KeyPairGenerator.getInstance("EC").apply { initialize(256) }.generateKeyPair()
    private val verifier = SignatureVerifier(keys.public)
    private fun sign(p: ByteArray) = Signature.getInstance("SHA256withECDSA").run { initSign(keys.private); update(p); sign() }
    @Test fun validUpdate() { val p = "urban-shark-rules-v1:2\nexample.test".toByteArray(); assertEquals(2L, SignedRuleVerifier(verifier).verify(p,sign(p),1).version) }
    @Test(expected=IllegalArgumentException::class) fun replay() { val p = "urban-shark-rules-v1:2\nexample.test".toByteArray(); SignedRuleVerifier(verifier).verify(p,sign(p),2) }
    @Test fun tamper() { val p = "original".toByteArray(); assertFalse(verifier.verify("changed".toByteArray(),sign(p))) }
    @Test fun entitlement() { val p = "urban-shark-premium-v1\naccount\n200".toByteArray(); val b = Base64.getUrlEncoder().withoutPadding(); val token = b.encodeToString(p)+"."+b.encodeToString(sign(p)); val v = EntitlementVerifier(verifier); assertNotNull(v.verify(token,"account",100)); assertNull(v.verify(token,"other",100)); assertNull(v.verify(token,"account",200)) }
}
