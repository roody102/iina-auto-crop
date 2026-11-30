# GitHub updates

## Configuration
Prepared 1.5.0 uses ghVersion 2; RC.3 remains the installed update-test baseline.
RC.3 uses ghRepo roody102/iina-auto-crop and ghVersion 1.
The visible version remains 1.5.0-rc.3; ghVersion is an independent increasing integer.
RC.2 has no update metadata and must be replaced manually once.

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
- Prepared 1.5.0 uses ghVersion 2; every later distributed update must increase it.
- Preserve identifier, preference keys and crops-v7.json across this update.

## Native test still required
1. Manually install RC.3 (counter 1); preserve existing data and preferences.
2. Finish publication review before making the repository public. Changing visibility requires the user's publication decision.
3. Make reviewed 1.5.0 source public with counter 2. With no release asset yet, IINA downloads main.zip; keep main frozen. Test this path before publishing the first release asset. For later releases, keep main metadata and the latest release installer synchronized.
4. From RC.3, check for updates in IINA and confirm the expected newer version is offered.
5. Accept it and verify installed version/counter, Auto and Manual settings, cache reuse, diagnostics setting and Forced Crop on/off.
6. Check again: no further update should be offered at an equal counter.

Do not describe a metadata comparison, mock test or manual installer replacement as a successful native GitHub update.
