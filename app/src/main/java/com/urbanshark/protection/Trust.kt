package com.urbanshark.protection

import java.nio.charset.StandardCharsets
import java.security.PublicKey
import java.security.Signature
import java.util.Base64

/** Separate trusted keys should be supplied by the release owner, not by downloaded data. */
class SignatureVerifier(private val key: PublicKey) {
    fun verify(payload: ByteArray, signature: ByteArray): Boolean = runCatching {
        if (payload.size > 1_000_000 || signature.size > 256) return false
        Signature.getInstance("SHA256withECDSA").apply { initVerify(key); update(payload) }.verify(signature)
    }.getOrDefault(false)
}
data class VerifiedRules(val version: Long, val rules: RuleSet)
class SignedRuleVerifier(private val verifier: SignatureVerifier) {
    fun verify(payload: ByteArray, signature: ByteArray, highestAcceptedVersion: Long): VerifiedRules {
        require(verifier.verify(payload, signature)) { "Untrusted rule signature." }
        val text = payload.toString(StandardCharsets.UTF_8)
        val split = text.indexOf('\n')
        require(split > 0 && text.startsWith("urban-shark-rules-v1:")) { "Unknown rule format." }
        val version = text.substring("urban-shark-rules-v1:".length, split).toLongOrNull()
            ?: throw IllegalArgumentException("Invalid rule version.")
        require(version > highestAcceptedVersion && version > 0) { "Stale or replayed rule update." }
        return VerifiedRules(version, RuleParser.parse(text.substring(split + 1)))
    }
}
data class Entitlement(val subject: String, val expiresAt: Long)
class EntitlementVerifier(private val verifier: SignatureVerifier) {
    /** Pure verification primitive. No live licensing server, billing, or device fingerprinting. */
    fun verify(token: String, expectedSubject: String, nowEpochSeconds: Long): Entitlement? = runCatching {
        require(token.length <= 8192)
        val parts = token.split('.')
        require(parts.size == 2)
        val decoder = Base64.getUrlDecoder()
        val payload = decoder.decode(parts[0])
        require(verifier.verify(payload, decoder.decode(parts[1])))
        val fields = payload.toString(StandardCharsets.UTF_8).split('\n')
        require(fields.size == 3 && fields[0] == "urban-shark-premium-v1")
        require(fields[1] == expectedSubject && expectedSubject.isNotBlank())
        val expiry = fields[2].toLong()
        require(expiry > nowEpochSeconds)
        Entitlement(fields[1], expiry)
    }.getOrNull()
}
