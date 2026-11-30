# Auto Crop 1.5.0

> Historical record from the preparation of 1.5.0. Status statements and pending steps describe that stage, not the current release. See the [publication report](../../PUBLICATION.md) for the final outcome.
First public release — 2026-11-30.

Auto Crop removes embedded top and bottom black bars during local video playback in IINA on macOS, without stretching or re-encoding.

- Conservative static Auto Crop with multi-point validation.
- Manual Forced Crop with Option+C for cases where you accept cropped picture content.
- A 3% combined top/bottom bar threshold.
- Auto/Manual modes, C toggle and saved Auto decisions.
- Optional diagnostics with bounded logs and menu controls.
- English interface and installation guide.

Requires IINA with plugin support (recently tested on the 1.5.x line) and separately installed FFmpeg/FFprobe.
Forced Crop may cut off expanded scenes. Dynamic Crop and network playback analysis are not included.

Existing testers: the release line uses crops-v7.json. Old stable and beta cache files are preserved but not imported; first openings are analyzed again when upgrading from those cache generations. RC.2/RC.3 v7 decisions are retained.

## Install
Download **AutoCrop-1.5.0.iinaplgz** below and open it with IINA, enable the plugin, then restart IINA. FFmpeg and FFprobe must be installed separately.

[Installation and requirements](https://github.com/roody102/iina-auto-crop/blob/v1.5.0/docs/INSTALLATION.md) · [Usage](https://github.com/roody102/iina-auto-crop/blob/v1.5.0/docs/USAGE.md)

## Verification
Fresh-account installation and native RC.3 to 1.5.0 update passed on the test Mac, including saved decisions, default settings and a second update check. This was not a clean-machine dependency installation test. The SHA-256 checksum is attached separately.
