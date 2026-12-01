# Material Expressive Nightly

Design direction: editorial streaming interface, purposeful shape variation, artwork-led spotlight, semantic light/dark colors, clear actions and accessible navigation. Use Flutter's stable Material 3 widgets rather than assuming Jetpack Compose API parity.

## Coverage and verification
- Implemented in this increment: theme system, mobile navigation shell, editorial spotlight and home media sections.
- Next UI rewrites: home header and continue watching; browse, filters and results; detail/episode list; player and subtitles; library and downloads; manga and reader; all settings, pairing, onboarding, notifications and error states; tablet/desktop layouts.
- Existing services and flows come from pinned upstream, not mocked data. Their availability and parity must be validated on-device.
- Package ID separated; Firebase and push require Nightly registration. OAuth redirects and deep-link isolation need explicit verification.
- Build gate: analyze, upstream tests and debug APK. Device gate: actual playback with authorized sources, pause/resume, downloads, subtitle/audio selection, account linking, pairing, storage, accessibility and navigation across window sizes.
- No stable publication until all gates pass. No new sources or private credentials are introduced.
