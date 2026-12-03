# Release gates
## Native apps
An ordinary unrooted Android application cannot attach to arbitrary unrelated production app processes through the supported SDK. No VPN, replacement APK, accessibility scraping, shell privilege, or security bypass is implemented. Do not confuse the cooperative fixture with an actual native-app integration. Any future partner integration requires authorization, version-specific evidence and rollback tests.
## Browser
WebView shouldInterceptRequest covers initial resource URLs, not all redirects or blob URLs. Main document is intentionally excluded. Same-host injected ads, server-side video insertion, service-worker traffic and cosmetic filtering are not claimed. Verify with an instrumented HTTPS fixture, normal sites, false-positive tests, rotation, process death, accessibility, and physical devices.
## Security
No arbitrary JS interfaces, certificate bypass, file access, downloaded code, private signing keys, or payment data. Review WebView dependencies and storage. A production signed rule feed needs a release-controlled trust key, persistent anti-rollback high-water mark, revocation and atomic storage; the current verifier is a pure primitive, not a deployed updater. Billing requires separate verified server-side purchase checks, refund/expiry handling, secure time, and legal review. No payment UI enabled.
## UI
Use only the supplied Material 3 Expressive skill as design authority. Stable components are used intentionally. Validate theme contrast, TalkBack, text scaling, RTL, large screens, reduced motion, and exact dependency APIs before release. No visual or Android build audit has been run.
## Acceptance
No claims of full blocking until supported applications pass reproducible real-device tests with real ads, official launch paths, update survival, and functional regression checks.

## System Private DNS
Verify on Android 9+ with active and inactive providers, no network, another VPN, invalid provider, settings return, refresh, and restoration of the prior DNS configuration. A connected hostname is not evidence of filtered advertisements. Test DNS-separated advertising and content delivered via the same host separately. No APK or device testing performed for this change.
