# Upstream evaluation and integration decisions — 2026-12-03
Desk research, not runtime validation. No upstream program code incorporated in this commit.

| Project / mechanism | Applicability and disposition |
| --- | --- |
| https://github.com/eyalm2000/adns | Android native Private DNS; optional elevated setup in upstream. Implemented independent manual OS setup and real active-network status using public API. No Shizuku needed for our implementation. |
| https://github.com/Shishir-ip/AppDNS | Switching global Private DNS based on app usage; not a selective in-app feed/player filter. Not integrated. |
| https://github.com/codegeasse1/hikari-adblock | VPN/root filtering plus claimed Shizuku mode in releases; no end-to-end proof of native YouTube/Instagram blocking. Main README describes VPN; GPL-3.0. Not integrated. |
| https://github.com/NexAlloy/NexAlloy | Native ad-removal module for YouTube and Instagram. Upstream explicitly requires root; GPL-3.0. No integration under current requirements. |
| https://github.com/MorpheApp/morphe-patches | Bytecode patches for YouTube; requires patched app; GPL-3.0 with additional conditions. Not integrated. |
| https://github.com/crimera/piko | Instagram patches; modified APK; GPL-3.0-or-later. Not integrated. |
| https://github.com/LSPosed/LSPatch | Rootless framework inserts DEX/native code into target APK; contradicts original APK requirement. |
| https://github.com/Sharif-bot-cmd/ShizuPosed | Shell-spawned runtime is not necessarily the process launched by the Android activity manager. README lists target UID, SELinux, process survival, hook callback as unverified. Not an established stock-device solution. |
| https://github.com/brave/adblock-rust | Browser filtering library, potential richer URL filtering and cosmetic rules. Requires dependency/license audit, JNI integration and browser-level validation. Not incorporated. |
| https://github.com/AdguardTeam/ContentBlocker | Browser-specific content-blocking API, Samsung Internet and Yandex; not native Instagram/YouTube. |
| https://github.com/AhmetCanArslan/ShizuWall | Per-app network access firewall, not individual ads. Blocking all connectivity would break the app. |
| https://adaway.org/ | Root hosts or VPN mode, neither meets current local system filter requirements. |

Other evaluated paths: accessibility can sometimes dismiss visible elements after loading, not reliably prevent their delivery; no accessibility permissions added. HTTPS proxy/certificate interception is not equivalent to app-internal filtering and may conflict with certificate trust, pinning, and the no-tunnel design; no interception added. Virtualized or alternative clients do not preserve the normal original launcher/process/update path. Do not treat these as working integrations.

## Implemented source change
Private DNS onboarding, provider validation, copy action, public Android network settings launch, active-network status read, external VPN indicator, and a refresh action. The app does not write protected global settings or install another application. Android 9+ required. The user must explicitly set the provider; no DNS changes occur merely by launching our app. Public DNS provider sees DNS requests; disclose provider policy. This is system-level domain filtering, not a claim of first-party video or feed ad removal.

## Official references
- Android sandbox: https://source.android.com/docs/security/app-sandbox
- LinkProperties: https://developer.android.com/reference/android/net/LinkProperties
- System settings intent: https://developer.android.com/reference/android/provider/Settings
- Provider documentation: https://adguard-dns.io/en/public-dns.html
- AdGuard native app limitations: https://adguard.com/en/support/adguard_for_android/doesnt_block_ads/in_app.html

## Required future proof
On unrooted stock devices, verify the official APK signature and version before/after, normal launcher operation, no VPN, correct blocking in an authorized controlled app, and no content or playback regression. Native Instagram and YouTube remain unsupported pending a demonstrable compliant integration. Do not use a DNS connectivity indicator or browser test as evidence for either.
