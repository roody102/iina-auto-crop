# Release readiness
Status: local RC preparation, not published.

## Completed
- [x] RC.2 native smoke tests reported by user on 2026-11-29: Yellowstone Auto crop and cache reuse, The Dark Knight IMAX Forced Crop on/off.
- [x] User-tested beta with Forced Crop and 3% threshold.
- [x] English menu/dialogs in RC.1, visually accepted by the user.
- [x] English user documentation and support templates.
- [x] New release-line cache name crops-v7.json, old caches preserved.
- [x] Local build tooling and regression tests included.

## Must complete before public release
- [x] GitHub repository: roody102/iina-auto-crop (created by the user); public author: roody102.
- [x] MIT selected by the user on 2026-11-29; LICENSE added.
- [ ] Complete source provenance/attribution review before publication.
- [x] RC.3: ghRepo roody102/iina-auto-crop; ghVersion 1.
- [ ] Test the GitHub update path after public availability; keep beta code off main (see UPDATES.md).
- [ ] Validate the clean-install guide on a temporary macOS account.
- [ ] Verify RC.2 reads/writes v7 and leaves old cache files unchanged in native IINA.
- [ ] Check minimum supported IINA/macOS claims against actual tested environments.
- [ ] Set final version 1.5.0; rebuild installer and checksum from the final source.
- [ ] Confirm final native smoke test, metadata, license, documentation links and package contents.
- [ ] Publish repository and release; submit IINA listing.

## Clean installation test
Use a separate macOS account; do not remove the user's working setup.
Record macOS/IINA versions, architecture and actual FFmpeg/FFprobe paths.
Homebrew executables may be shared across accounts, so a new account does not prove missing-tool behavior.

Follow INSTALLATION.md without relying on old plugin preferences.
Verify default Auto, default logging off, a valid automatic crop, C on/off, an inconclusive case, manual FC, variable-AR refusal and a no-bars case.
Check Manual persistence, restart, current-video reanalysis, log rotation/clearing, cache clearing and quick file changes.
Test missing-tool behavior in the automated harness; if native confirmation is required, use an isolated environment rather than uninstalling shared tools.
Inspect picture and subtitle behavior, and test disable/uninstall/reinstall.

## Future work, not release blockers
Continuous aspect-ratio monitoring, optional change notifications, Dynamic Crop, metadata-assisted detection, translations and later outreach.
