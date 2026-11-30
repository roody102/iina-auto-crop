# Final preparation review — 2026-11-30

> Historical record from the preparation of 1.5.0. Status statements and pending steps describe that stage, not the current release. See the [publication report](../../PUBLICATION.md) for the final outcome.
Prepared version: 1.5.0, ghVersion 2. Not published.

## Verified
- User reports RC.3 fresh-account smoke test passed; FRESH-ACCOUNT-TEST.md records its scope.
- Automated regression suites passed: 686 + 343 differential scenarios, with diagnostics, manual precedence and Forced Crop assertions.
- main.js matches packaged RC.3 except version strings and two corrected stale comments.
- Info.json differs from RC.3 only in version and ghVersion; identifier, permissions and preferences remain unchanged.
- Installer integrity and all 14 packaged files verified against sources; local documentation links resolve inside the installer.
- MIT, author, English UI/message documentation, dependencies, cache/log paths and removal instructions reviewed.
- Compatibility statements narrowed to observed/tested environments.
- No user logs/cache, external binaries or tests included in installer.
- Related mpv script reviewed and acknowledged; see PROVENANCE-REVIEW.md.
- IINA v1.5.2 source retains the update mechanism reviewed in v1.5.1.

## Remaining steps and limits
Repository visibility requires the owner's publication decision.
Test installed RC.3 updating to 1.5.0 through public main.zip before publishing the first release asset; freeze main during the test.
The README says prepared/not published. Change that status only at publication; rebuild the installer and checksum if packaged documents change.
Dependency installation on an empty Mac and an exact minimum supported IINA/macOS version remain unverified.
No native tests or installation were run automatically in this review.

Installer SHA256: ecb1349d0356d54f28f2767068a45bb3e8d34e6607b0651abb2c0bc741e07f56
