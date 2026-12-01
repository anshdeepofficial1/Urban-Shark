# Nightly feature and design contract

## Architecture
The original application engine is pinned, not reimplemented or replaced with placeholders. The Nightly layer replaces presentation files, maintains the route contracts and keeps existing providers, persistence, extension bridge and player integrations.

## Screen implementation
| Surface | Nightly changes | Behavior retained |
| --- | --- | --- |
| Home | Editorial header, spotlight, content rails, sliver layout, recoverable discovery failure | Custom sections, real feeds, sync |
| Continue watching | Larger resume cards | Exact progress, downloaded episode fallback, tracker |
| Discover | Dedicated search masthead, poster layout | Search, voice search, filters, paged catalog |
| Details | Larger artwork, new tab treatment | Favorites, list tracking, related manga, synopsis, watch order |
| Episode list | New artwork-first action cards | Selection, download, language/filler badges, progress |
| Player | Filled primary playback action, scrub area, settings sheet, reaction labels | Existing engine, audio, subtitles, sources, gestures, PiP |
| Downloads | Live queue summary, offline cards | Local playback, pause, resume, retry, cancel, export |
| Library | Collection tabs and new poster cards | Local and remote tracking, selection, tab customization |
| Manga | Reader masthead, chapter cards, jump to page in book mode | Sources, progress, reader modes, orientation |
| Preferences | New settings dashboard, common item layout, quick access | All original settings and admin guards |
| Devices | Dedicated pairing masthead | Original QR pairing, account and device controls |
| Onboarding | New intro, step progress, responsive actions | All setup steps and skip |
| History, news, inbox | New headings and recoverable states | Existing data and actions |
| About | Separate Nightly identity | Original support and license links |
| Responsive navigation | Bottom bar and rail | Visible branch settings, desktop shortcuts |

## Additional functionality
- Searchable quick access to twelve real routes.
- Book-mode page jump.
- Actual download queue counts.
- Improved recoverable home and news states.
- No hard-coded debug media download or invented public reaction counts.

## Verification
- Flutter analyze, unit and widget tests, and debug APK are build gates.
- Real device checks: all source and language combinations authorized for playback, seeking, subtitles, offline downloads, history, library sync, QR pairing, manga, theme and accessibility.
- Firebase and OneSignal require independent registration/configuration for the Nightly package; existing OAuth callback isolation requires testing.
- Material 3 Expressive is implemented using supported Flutter APIs. Not all native Compose components are available in Flutter.
- Original alternate card styles, alternate episode layouts, extension catalog, AI and several specialized settings remain inherited rather than independently redesigned. Do not claim full visual parity or a production-ready APK without testing.
