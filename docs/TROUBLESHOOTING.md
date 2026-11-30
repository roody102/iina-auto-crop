# Troubleshooting
## FFmpeg / FFprobe not found
Install both tools using the [installation guide](INSTALLATION.md), then restart IINA. The plugin checks /opt/homebrew/bin and /usr/local/bin before asking IINA to locate each tool by name. Terminal may use different environment settings. Check the actual executable locations; do not copy arbitrary binaries or change system permissions to silence the message.

## Auto declines a movie that appears to have bars
Dark scenes, transitions, asymmetric boundaries, insufficient samples, or short/unknown duration can prevent a safe decision. “Analysis inconclusive” is a refusal to crop, not necessarily a decoder failure.
Enable logging and reanalyze if you want to report it. If you accept possible loss of real image content, use Forced Crop after analysis finishes.

## Forced Crop has no effect
Wait for analysis to finish. If the menu works but Option+C does not, inspect shortcut conflicts. “No crop candidate” means the search did not find suitable wide-picture evidence. Already-cropped material does not need further bar removal. Forced Crop is not a fixed ultrawide preset.

## The picture still does not fill the display
Cropping bars does not change the content's aspect ratio. Different screen shapes may still leave unused space. The plugin preserves width and does not stretch the picture.

## Variable AR or an IMAX transition
Auto refuses when sampled boundaries conflict. Forced Crop is a static manual choice and may cut off expanded scenes, including gradual transitions. Dynamic Crop is not included.

## Cropping seems wrong
Press C to turn it off. Note the video timestamp and whether Auto or Forced Crop was active. Enable diagnostics and reproduce if practical. A report should distinguish a wrong crop from an inconclusive refusal.

## No new log entries
Logging is off by default. A saved decision does not generate a fresh analysis. Enable logging, choose Reanalyze Current Video, and wait for the result. Use Show Diagnostics Folder; older standalone Test Logger files are unrelated.

## Analysis failed
Check that the local file is readable, the tools run, and FFmpeg supports its codec. Source-size failures and execution errors share the failure OSD. Read the diagnostic error and IINA console before assuming it is a format-detection issue.

## Restart, disable, or return to an earlier version
Restart IINA after installing a replacement package. To recover, disable the plugin in IINA's plugin settings and restart. Keep a known-good installer. Old cache generations are not deleted or imported by version 1.5.0.
