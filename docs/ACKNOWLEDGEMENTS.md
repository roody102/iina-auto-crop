# Related projects and acknowledgements
Auto Crop runs through [IINA's plugin API](https://docs.iina.io/), uses IINA/mpv for playback, and invokes separately installed [FFmpeg and FFprobe](https://ffmpeg.org/). These projects are not bundled or relicensed by this package.

The [mpv autocrop.lua script](https://github.com/mpv-player/mpv/blob/master/TOOLS/lua/autocrop.lua) is a related solution discussed during development. It also uses FFmpeg cropdetect. Auto Crop uses external-process, multi-point analysis and persistent decisions through IINA's JavaScript API; the Lua script is not included in this package. This acknowledgement does not imply affiliation or endorsement.
