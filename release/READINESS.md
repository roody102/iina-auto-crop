# Release readiness
Status: 1.5.0 prepared in the private repository. Not published.

## Completed
- [x] Beta tests of Forced Crop and 3% threshold.
- [x] English UI accepted; documentation, support templates and MIT license prepared.
- [x] RC.2 native Auto crop, cache reuse and IMAX Forced Crop tests.
- [x] RC.3 fresh-user-account installation, default settings, Auto, C and cache reuse passed (FRESH-ACCOUNT-TEST.md).
- [x] Source/attribution review recorded (PROVENANCE-REVIEW.md); related projects acknowledged.
- [x] Compatibility claims limited to observed/tested environments.
- [x] ghRepo roody102/iina-auto-crop, final ghVersion 2; identifier and v7 cache retained.
- [x] Final package and repository checks recorded in FINAL-REVIEW.md.

## Publication sequence still to perform
1. Owner approves making the repository and its history public.
2. Expose the reviewed 1.5.0 source and verify unauthenticated access to Info.json and main archive.
3. From installed RC.3, check for updates in IINA, accept 1.5.0, verify version, saved decisions and preferences; recheck for no further update.
4. Publish matching 1.5.0 release/tag, installer and checksum; verify source/asset correspondence.
5. Submit IINA plugin listing.

Until step 4 there is no release asset, so IINA's fallback downloads main.zip. Keep main frozen during the update test. Later release assets must stay synchronized with main's ghVersion (UPDATES.md).

## Explicit validation limits
- Fresh user account is not a clean machine: dependency installation from scratch remains untested.
- Minimum supported IINA/macOS versions are not established.
- Uninstall/reinstall, Intel, rotated video and non-square-pixel material are not newly verified by the fresh-account test.
- Native GitHub update is not yet verified.
- Existing RC.3 installation is retained as the update-test starting point; do not manually replace it with 1.5.0 before the test.

## Later work
Optional AR monitoring / Dynamic Crop, metadata-assisted detection, translations and outreach.
