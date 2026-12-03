# Urban-Shark — Android protection research
Commercial product foundation; no open-source license is granted. Current milestone is a device compatibility diagnostic, not an operational system-wide ad blocker. No VPN, root, APK replacement, background service or payment collection. The public repository is not suitable for confidential code or signing keys. Android sandbox prevents ordinary apps from attaching to unrelated production processes. A controlled rule test does not establish cross-app protection.

## Build
JDK 17, Android SDK 35, Gradle 8.10.2: `gradle :app:assembleDebug :app:testDebugUnitTest`. Import into Android Studio with these versions. No CI or deployment configured.
## Next gate
Test on an authorized controlled target on physical Android devices. Only enable protection for a version after reproducible end-to-end evidence. Do not charge for unverified functionality.
UI design authority: https://github.com/asimawdah/material-expressive-skill (Material 3 Expressive).
