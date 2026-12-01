# AniDash Nightly — Urban Shark

Independent Material 3 Expressive Flutter redesign of AniDash.

## Project structure
- `overlay/lib/nightly/`: new design system, adaptive navigation, quick access, recoverable UI states.
- `overlay/lib/features/`: redesigned screens, with original providers, callbacks and models retained.
- `overlay/lib/shared/`: shared media presentation.
- `overlay/test/`: new UI contract tests.
- `scripts/assemble.py`: reproducible integration against the immutable upstream commit.
- `scripts/bootstrap.sh`: generates a complete, conventional Flutter project in `app/`.
- `.github/workflows/nightly.yml`: builds, checks, and exports complete source and debug APK artifacts.

## Build from source
```sh
bash scripts/bootstrap.sh
cd app
flutter pub get
flutter analyze --no-fatal-infos --no-fatal-warnings
flutter test
flutter build apk --debug
```

Flutter 3.35.7 and Java 21 are used by CI. The separate application ID is `com.anidash.anime.nightly` (debug suffix added by Gradle).

## Status
Active development. The source retains the existing AniDash engine through commit `c8727f2957bd1e3100b0f47dd7bf1e487c7e9c0c`. Existing features are integrated, not re-certified. No release claim is made until CI and device playback, auth, sync and accessibility checks pass.

[Builds and full source artifacts](https://github.com/anshdeepofficial1/Urban-Shark/actions) · [Design and parity checklist](docs/REDESIGN.md) · [Upstream](https://github.com/anshdeepofficial1/AniDash) · [Material Expressive skill](https://github.com/asimawdah/material-expressive-skill)

The original project is Apache-2.0 licensed. Its license and attribution remain in the assembled source.
