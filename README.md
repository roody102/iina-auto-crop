# IINA Auto Crop
Remove embedded black bars during local video playback on macOS — built for ultrawide displays.

Auto Crop detects top and bottom black bars, checks samples across a video, and applies a static crop without stretching or re-encoding the file. If the evidence is inconclusive, it leaves the video uncropped.

**Version 1.5.0** · [Download the plugin](https://github.com/roody102/iina-auto-crop/releases/latest) · [Installation guide](docs/INSTALLATION.md)

![Schematic before and after cropping](docs/assets/crop-comparison.svg)

## Before you install
You need **IINA with plugin support**, **FFmpeg and FFprobe installed separately**, and a local video file. The plugin package does not include these tools. Homebrew is the recommended installation route; its own macOS/hardware requirements also apply.

Use a current IINA release. Recent testing used the IINA 1.5.x line; older-version compatibility has not been fully verified.

Start with the [installation guide](docs/INSTALLATION.md). No account, API key, or separate test logger is required to run Auto Crop.

## Controls
| Action | Shortcut | What happens |
| --- | --- | --- |
| Toggle Crop | C | Turns an active crop off; otherwise runs the safe Auto workflow or reuses its cached decision |
| Forced Crop | Option+C | Turns an active crop off; otherwise finds or reuses a cinematic crop, including when Auto declines |
| Auto / Manual | Menu | Auto analyzes on opening; Manual waits for your action |

**Forced Crop can cut off real picture content, especially in expanded IMAX scenes.** It keeps the full width, centers the vertical crop, and remains fixed for the video. It does not follow aspect-ratio transitions or crop to your monitor's exact shape. It may decline if no suitable wide frame is found.

Wait until analysis finishes before using Forced Crop. C and Option+C do not interrupt a running analysis.

See [usage and on-screen messages](docs/USAGE.md).

## What to expect
- Auto mode by default; diagnostic logging off by default.
- Each file analyzed independently; no title or release-name rules.
- A static crop, not continuous zooming.
- A minimum combined top/bottom bar height of 3%, followed by safety validation for Auto.
- Confirmed Auto decisions remembered; inconclusive results and Forced Crop not cached.
- Playback is not automatically paused during analysis.
- Works on other display shapes too, but cannot guarantee a screen-filling image. A 16:9 display may still show bars around a cinematic image.
- Already-cropped video usually needs no further crop. Dark samples may still produce an inconclusive result.
- Local files only: this plugin does not crop Netflix, browser video, or network streams.

## If you are coming from VLC
A movie may have black bars encoded inside its video frame. On an ultrawide screen, that can leave unused space on all sides. Auto Crop is an **IINA plugin for macOS**, not a VLC extension. Install IINA and the required tools, then open the same local video in IINA.

## Help and project details
- [Troubleshooting](docs/TROUBLESHOOTING.md)
- [Diagnostics, privacy, and cache](docs/DIAGNOSTICS.md)
- [How detection works](docs/HOW-IT-WORKS.md)
- [Changelog](CHANGELOG.md) and [historical cache criteria](docs/CACHE-HISTORY.md)
- [Report a problem](CONTRIBUTING.md)
- [Related projects and acknowledgements](docs/ACKNOWLEDGEMENTS.md)

IINA, mpv, and FFmpeg are separate projects. This package contains JavaScript and documentation, not their binaries. The plugin uses their playback, filter, and process interfaces; it is not an official IINA plugin.

## License
MIT — Copyright (c) 2026 roody102. See [LICENSE](LICENSE).
