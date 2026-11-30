# Release readiness

> Historical record from the preparation of 1.5.0. Status statements and pending steps describe that stage, not the current release. See the [publication report](../../PUBLICATION.md) for the final outcome.
Status: repository public; native update test passed. Release publication authorized on 2026-11-30.

## Completed
- [x] Beta tests of Forced Crop and 3% threshold.
- [x] English UI accepted; documentation, support templates and MIT license prepared.
- [x] RC.2 native Auto crop, cache reuse and IMAX Forced Crop tests.
- [x] RC.3 fresh-user-account installation, default settings, Auto, C and cache reuse passed (FRESH-ACCOUNT-TEST.md).
- [x] Source/attribution review recorded (PROVENANCE-REVIEW.md); related projects acknowledged.
- [x] Compatibility claims limited to observed/tested environments.
- [x] ghRepo roody102/iina-auto-crop, final ghVersion 2; identifier and v7 cache retained.
- [x] Final package and repository checks recorded in FINAL-REVIEW.md.

## Publication sequence
1. DONE — Owner approved public visibility.
2. DONE — Public Info.json and main.zip verified without authentication.
3. DONE — User confirmed RC.3 → 1.5.0 update, version, saved decisions, defaults and no repeat update.
4. Publish matching 1.5.0 release/tag, installer and checksum; verify source/asset correspondence.
5. Submit IINA plugin listing.

Until step 4 there is no release asset, so IINA's fallback downloads main.zip. Keep main frozen during the update test. Later release assets must stay synchronized with main's ghVersion (UPDATES.md).

## Explicit validation limits
- Fresh user account is not a clean machine: dependency installation from scratch remains untested.
- Minimum supported IINA/macOS versions are not established.
- Uninstall/reinstall, Intel, rotated video and non-square-pixel material are not newly verified by the fresh-account test.
- Native main.zip update path is verified; the release-asset path requires post-publication download verification.
- User now has 1.5.0 following the successful native update.

## Later work
Optional AR monitoring / Dynamic Crop, metadata-assisted detection, translations and outreach.
