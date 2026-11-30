# Auto Crop 1.5.0
Draft release notes — publish only after the release checklist is complete.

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
