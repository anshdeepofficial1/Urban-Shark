# AniDash Nightly (native UI)

Native Android interface in Kotlin and Jetpack Compose, written from scratch on this branch and guided by
[material-expressive-skill](https://github.com/asimawdah/material-expressive-skill).

**This is a UI build.** It uses invented sample titles and generated artwork. There is no network access,
streaming, downloading, sign-in or persistence; state resets when the app process ends.

## Build
Open in Android Studio, or run `./gradlew assembleDebug` (JDK 17+, Android SDK 36).
Every push to `native` runs tests, lint and a debug APK build in GitHub Actions.

## Layout
- `app/src/main/java/com/anidash/nightly/ui/`: theme and shared components
- `.../screens/`: screens
- `.../AniDashApp.kt`: navigation (bottom bar on phones, rail from 600dp)
- `.../AppState.kt`: in-memory UI state
- `.../data/`: models and sample data

## Design notes
Uses stable Material 3 APIs. Expression comes from the type scale, shape scale, large primary actions and
spring press feedback. Experimental M3 Expressive components are not used.
