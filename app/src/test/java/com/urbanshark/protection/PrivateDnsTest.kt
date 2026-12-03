package com.urbanshark.protection
import org.junit.Assert.*
import org.junit.Test
class PrivateDnsTest {
    @Test fun inactiveDoesNotClaimProtection() {
        assertEquals(DnsState.INACTIVE,DnsStatus.classify(false,"dns.adguard-dns.com").state)
    }
    @Test fun automaticHasNoNamedServer() {
        assertEquals(DnsState.AUTOMATIC_ENCRYPTED,DnsStatus.classify(true,null).state)
    }
    @Test fun namedProviderAndVpnAreReportedSeparately() {
        val result = DnsStatus.classify(true,"dns.adguard-dns.com",true)
        assertEquals(DnsState.HOSTNAME_ENCRYPTED,result.state)
        assertEquals("dns.adguard-dns.com",result.hostname)
        assertTrue(result.vpn)
    }
    @Test fun hostnameValidation() {
        assertEquals("dns.adguard-dns.com",DnsProvider.hostname(" DNS.ADGUARD-DNS.COM. "))
        assertNull(DnsProvider.hostname("https://dns.adguard-dns.com/dns-query"))
    }
}
