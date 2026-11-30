# Local verification — 2026-11-29

> Historical record from the preparation of 1.5.0. Status statements and pending steps describe that stage, not the current release. See the [publication report](../../PUBLICATION.md) for the final outcome.
Version: 1.5.0-rc.2. Not published or installed by this preparation task.

- PASS: 686 differential comparisons against archived 1.4.5 with normalized cache path; diagnostics, menu, manual precedence, error paths, cache clearing and rotation checks.
- PASS: 343 automatic differential scenarios and Forced Crop cases; 3% threshold, thin bars, variable AR, toggles and cancellation.
- PASS: main.js differs from RC.1 only in version strings and the cache path (crops-v7.json).
- PASS: all relative Markdown links resolve.
- PASS: installer ZIP integrity; main.js and Info.json at root; no user diagnostics or cache included.
- Installer SHA256: 09bea56d361da11facc30f97ee2ce88788eb270c3509ea0061a3d745dd4e0a0f

Tests use a mocked IINA runtime. They do not establish native menu behavior, actual FFmpeg picture results, clean installation, GitHub updates or cache behavior in the installed application. Those remain in READINESS.md.

License packaging check (2026-11-29): PASS. MIT LICENSE included verbatim; author roody102 in installer metadata. Runtime code unchanged by this update.
