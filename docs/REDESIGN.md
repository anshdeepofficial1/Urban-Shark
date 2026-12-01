# Material Expressive Nightly
Design direction: an editorial, artwork-led streaming product with meaningful shape hierarchy, clear navigation, semantic color and purposeful motion. Uses Flutter's real Material 3 APIs, not invented Compose-only APIs. Existing service/data layers are integrated from a pinned upstream revision.

## Implemented
- Material theme tokens and new compact navigation.
- New home masthead, featured carousel, content rail heading and media cards.
- Discover header, manga masthead, offline library title and removal of hard-coded test download button.
- Grouped settings sections and a new detail-tab selected surface.
- Player center controls now have distinct primary and secondary actions; seek area expanded, canceled seeks reset correctly, episode details use local reaction labels rather than invented counts.
- Details masthead and library tabs updated.
- Added widget tests for navigation branch mapping, single destination handling and theme roles.
- Independent package ID and Nightly update repository; isolated build pipeline.

## Not complete
The above is an initial visual implementation, not feature parity certification or the full requested end-to-end redesign. Detailed player controls, settings subpages, reader, onboarding, details/episode layouts, library layouts, download queue, adaptive layouts and accessibility checks still require dedicated design and device QA. Auth callback scheme and Firebase/remote push registration require separate verification; no new credentials have been copied into this repository. Nightly must not be published as stable before tests pass.

## Validation
CI assembles against the immutable upstream revision, runs analyze and tests, and builds an installable debug APK if successful. Device tests must cover real authorized playback, pause/resume, audio/subtitles, downloads, history, sync, pairing, account flows, accessibility and responsive layout.
