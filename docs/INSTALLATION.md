# Installation
## 1. Install IINA
Get IINA from [iina.io](https://iina.io/). Use a current IINA release **with plugin support**. The IINA version is separate from the Auto Crop version.

Environment inspected on 2026-11-30: IINA 1.5.2, macOS 27.2.1, Apple Silicon, FFmpeg/FFprobe 8.1.2. RC.3 passed a fresh-user-account smoke test on this Mac; dependencies were already installed. Earlier RC checks used IINA 1.5.1. This is not a full compatibility matrix or a clean-machine dependency installation test; no exact minimum IINA/macOS version is claimed.

## 2. Install FFmpeg and FFprobe
IINA's ability to play a movie does not mean the external tools are installed. Auto Crop requires both executable programs.

Recommended route:
1. If Homebrew is not installed, follow the instructions at [brew.sh](https://brew.sh/). Complete its displayed “Next steps” so Terminal can find brew.
2. Open Terminal and run:
   ```sh
   brew install ffmpeg
   ```
   The [Homebrew FFmpeg package](https://formulae.brew.sh/formula/ffmpeg) includes FFprobe.
3. Check both:
   ```sh
   ffmpeg -version
   ffprobe -version
   ```
4. Quit and reopen IINA after installation.

Homebrew is a suggested installer, not a runtime dependency of the plugin. Check Homebrew's current platform support before installing. For another installation method, start from [FFmpeg's download page](https://ffmpeg.org/download.html); upstream provides source and links to compiled builds.

Auto Crop searches /opt/homebrew/bin, then /usr/local/bin, then asks IINA to locate each tool by name. Both programs must be executable, compatible with your Mac, and reachable there. A command working in Terminal does not prove that an application launched from Finder can find it. See [troubleshooting](TROUBLESHOOTING.md).

## 3. Install the plugin
Open the supplied **AutoCrop-1.5.0.iinaplgz** with IINA. Review the requested permissions, confirm installation, and check that Auto Crop is enabled in IINA's plugin settings. Restart IINA.

If Finder does not associate the package with IINA, use Open With → IINA. IINA also supports installing plugins from a GitHub repository once the project is published. See the [official plugin distribution guide](https://docs.iina.io/pages/creating-plugins.html).

This package replaces earlier versions with the same plugin identifier. Do not install a second development copy alongside it.

## 4. Try a local video
Open a local movie with visible embedded top/bottom black bars. Auto is selected by default. Wait for “Auto Crop: analyzing...” to finish. A validated result shows “Auto Crop: ON”; a refusal includes a reason.

Press C to turn a crop off and C again to use the safe Auto workflow. An inconclusive result is not a missing dependency error. See [the message guide](USAGE.md).

Diagnostic logging is optional and off by default. Enable it only when needed.

## Upgrading from the beta
Since RC.2, the release line uses **crops-v7.json** for Auto decisions. It leaves crops-v6.json and crops-v6-beta-3pct.json in place but does not import them. Upgrading from an older cache generation causes a fresh analysis as you open each video. Updating from RC.2 or RC.3 preserves the existing v7 cache. Preferences and diagnostic log locations stay the same. Forced Crop is never carried over as a saved decision.

## Updates and removal
RC.3 and 1.5.0 include GitHub update metadata. While the repository is private, install supplied packages manually: IINA does not inherit your browser or ChatGPT GitHub login. After public availability, IINA can check for a greater update counter and offer an update. This does not mean silent installation. RC.2 and earlier packages without update metadata need one manual replacement first.

To stop using Auto Crop, turn off an active crop, disable or remove the plugin in IINA's plugin settings, and restart IINA. Data retention after removal depends on IINA; the [data guide](DIAGNOSTICS.md) lists the plugin's own files if you want to inspect them. Do not delete IINA's entire plugins or settings directory.
