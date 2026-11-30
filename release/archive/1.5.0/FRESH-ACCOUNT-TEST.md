# Fresh-user-account test — 2026-11-30

> Historical record from the preparation of 1.5.0. Status statements and pending steps describe that stage, not the current release. See the [publication report](../../PUBLICATION.md) for the final outcome.
User report: all requested steps passed.

Installed package: 1.5.0-rc.3, ghVersion 1.
Test material: Yellowstone S05E01, known 1080p reference case.
- Plugin installation and enablement succeeded; correct version visible.
- IINA restart succeeded.
- First analysis applied Auto crop with expected on-screen result.
- C disabled and re-enabled crop.
- Reopening the same file reused the saved decision without analysis.
- Default mode Auto; diagnostic logging off.

Environment inspected afterward: IINA 1.5.2, macOS 27.2.1, Apple Silicon, external FFmpeg and FFprobe 8.1.2.
This used a separate account, not an empty computer. Existing IINA and external dependencies were shared. Installing dependencies from scratch was not tested.
Follow-up native GitHub update RC.3 → 1.5.0 passed: correct installed version after restart, saved Yellowstone decision reused, Auto/logging defaults preserved and no repeat update offered.
Older-cache byte-for-byte preservation was not established by this user test; source/automated checks cover isolated cache paths.
