# GitHub updates

## Configuration
Published version 1.5.0 uses ghRepo roody102/iina-auto-crop and ghVersion 2. The visible version and the increasing integer update counter have different roles. Documentation-only edits leave both unchanged.

## Verified upstream behavior
Source reviewed: IINA v1.5.1 and v1.5.2, iina/JavascriptPlugin.swift:
https://github.com/iina/iina/blob/v1.5.1/iina/JavascriptPlugin.swift

checkNewVersion reads raw.githubusercontent.com/<ghRepo>/main/Info.json and offers an update only when remote ghVersion exceeds the installed value.
updated invokes create(fromGitURL:). That first tries the latest release API and its first .iinaplgz asset; otherwise it downloads archive/main.zip.
These requests do not authenticate with the user's browser or ChatGPT connection.

Therefore:
- A private repository cannot support the normal unauthenticated update flow.
- Update detection on main and the latest release installer must agree on version, ghVersion and identifier. A stale latest-release installer could otherwise be downloaded after a newer main counter is detected.
- Keep experimental versions on another branch or repository. A prerelease label alone is not sufficient because main controls detection.
- Do not increase main's counter for an experimental package intended only for manual testing.
- Published 1.5.0 uses ghVersion 2; every later distributed update must increase it.
- Preserve identifier, preference keys and crops-v7.json across this update.

## Verified release tests
See the [publication report](PUBLICATION.md) for completed tests and their limits, and the [historical fresh-account report](archive/1.5.0/FRESH-ACCOUNT-TEST.md) for the original procedure and observations.

## Procedure for future updates
1. Keep a previous public installer as the starting point on the test account.
2. Prepare and test the next version away from the stable main branch. Increment the visible version and ghVersion for a distributed update.
3. Build the reviewed installer, verify its contents and checksum, and prepare a matching source tag.
4. Coordinate publication of the release asset and main metadata. Do not expose a higher counter on main while the latest release still contains the old installer.
5. From the previous installed version, check for updates in IINA, accept the update and restart.
6. Verify the installed version, preferences, saved decisions, diagnostics and Auto/Forced Crop controls.
7. Check for updates again: none should be offered at an equal counter.
8. Verify anonymous asset downloads and agreement between source tag, installer and update metadata.

Do not describe a metadata comparison, mock test or manual installer replacement as a successful native GitHub update.
