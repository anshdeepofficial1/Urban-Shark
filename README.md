# AdVanta — Android protection
Native Android commercial product foundation. No open-source license is granted. The source is currently public at the owner's direction; never commit credentials, private signing keys, payment secrets, or proprietary third-party code.

## Scope
- Android Private DNS onboarding and active-network status (Android 9+): no VPN, user chooses provider in system settings; domain-level filtering only.
- Device and installed application version diagnostics: real Android package metadata.
- Local rule engine: hostname suffix matching, exceptions, bounded rule parsing, persistent custom rules, starter advertising-domain rules.
- Optional protected browser: HTTPS WebView resource filtering, session-only blocked-request count, explicit JavaScript control, no third-party cookies, no VPN.
- Signed data-update and entitlement verification primitives: not wired to any live service; no production keys or payment collection.
- Native Instagram, YouTube and other unrelated app processes: unsupported until a legitimate, verified integration exists. The Android sandbox is not bypassed. Official APKs and updates are untouched.
- Controlled feed filtering: synthetic, explicitly labeled in-process fixture, not a third-party application test.

## Development
JDK 17, Android SDK 35, Gradle 8.10.2. Import into Android Studio. For local debugging, run `gradle :app:testDebugUnitTest :app:lintDebug :app:assembleDebug`. Debug CI builds an APK, runs tests and publishes an artifact with public signing certificate and checksum. AGP generates the debug keystore on the runner; the private key is never uploaded. Keys may differ between runs. No production signing or web deployment is configured.
The Compose BOM and AGP are deliberately retained from the initial commit until a dependency compatibility audit. The UI follows https://github.com/asimawdah/material-expressive-skill using stable Material 3 components, semantic colors, adaptive content spacing, explicit states, large controls, and restrained hierarchy. This is not a claim that every newest Expressive API has been integrated.

## Release gate
See docs/RELEASE-GATES.md and docs/ADBLOCK-RESEARCH.md. Do not charge or market native-app blocking based on browser or controlled-fixture results.
