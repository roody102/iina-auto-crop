# Diagnostics, privacy, and saved decisions
## Where data lives
In Finder, choose Go → Go to Folder and paste:
```text
~/Library/Application Support/com.colliderli.iina/plugins/.data/pl.roody102.iina.autocrop-ultrawide/
```
The tilde refers to your own account. The plugin identifier is the same for all users.

| File | Purpose |
| --- | --- |
| crops-v7.json | Auto decisions for the 3% release line |
| diagnostics/autocrop-debug.jsonl | Current diagnostic log |
| diagnostics/autocrop-debug.previous.jsonl | Previous log after rotation |

Older crops-v6.json and crops-v6-beta-3pct.json are left untouched and ignored by the release line since RC.2. They are not logs. The Clear Cache command affects only the current cache.

## Enable and collect a log
1. Open a local video.
2. Enable Diagnostics → Enable Diagnostic Logging.
3. Choose Reanalyze Current Video and wait for completion.
4. Choose Show Diagnostics Folder.
5. Review a copy of autocrop-debug.jsonl before attaching it to an issue; include the previous part only if relevant.

A cache hit does not run analysis and does not create a new analysis record. Turning logging on does not automatically reanalyze a video.

Each log file is limited to 1 MiB, with one previous file retained. Records are buffered until analysis completes, is cancelled, or fails; closing the process abruptly can lose the current buffer. Logging off discards the in-flight diagnostic buffer but leaves existing files. Diagnostic write failures do not change the crop decision.

## Contents and privacy
Logs include timestamps, plugin version, full video paths, dimensions, duration, sampled bounds, classifications and crop decisions. They contain no video frames or audio. Cache keys also contain full video paths. Neither file is a complete viewing history.

The plugin performs no network requests or telemetry. It runs FFmpeg/FFprobe locally and writes its own data files. GitHub update checks, once configured, are performed by IINA.

Before sharing, replace usernames, volume names and private filenames consistently in a copy. Preserve numeric bounds, dimensions, timestamps, stages and version so the analysis remains useful. Do not upload movies, credentials or your entire Library folder.

## Cache behavior
Auto stores validated crop, variable-AR, no-bars and side-bars decisions. It does not store uncertain results, errors or Forced Crop.
Keys use the full path, so moving a file can cause a new analysis; replacing content at the same path can reuse stale data. Use Reanalyze Current Video after replacement.

Cache clearing does not recrop the current video and does not delete logs or archived files. Manual mode still requires action on the next opening.
