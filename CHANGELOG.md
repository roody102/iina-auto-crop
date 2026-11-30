# Changelog
Versions below 1.5.0 were private development/test releases. Dates are omitted where not established.

## 1.5.0 — prepared first public release
Not published. GitHub counter 2 prepares an update from RC.3 (counter 1).
- RC.3 fresh-account smoke test passed on 2026-11-30; existing dependencies were shared.
- Corrected package documentation links and compatibility claims.
- Crop behavior unchanged from RC.3; only version strings and stale comments changed in main.js.
- Native GitHub update remains pending public availability.

## 1.5.0-rc.3
- Configure GitHub updates for roody102/iina-auto-crop with ghVersion 1.
- Keep detection, cache, menus and shortcuts unchanged from RC.2.
- Remote update test remains pending while the repository is private.

## 1.5.0-rc.2
- English documentation, build tooling and GitHub preparation files.
- Release-line cache crops-v7.json; no import or deletion of v6/beta caches.
- No changes to detection, Forced Crop geometry, threshold, sampling, UI or shortcuts relative to RC.1.

## 1.5.0-rc.1
English menu and dialogs; Toggle Crop and Forced Crop naming; Auto Crop display name. Behavior unchanged from beta.5.

## 1.5.0-beta.5
Integrated 1.4.5 manual precedence with Forced Crop. Reduced minimum combined vertical bars from 5% to 3%. Isolated beta cache. Auto validation remained conservative.

## 1.5.0-beta.4
Manual candidate search continued through variable AR, with optional longer samples, native refinement when compatible and centered full-width fallback.

## 1.5.0-beta.3
Moved Forced Crop to Option+C without overriding Shift+C.

## 1.5.0-beta.2
Attempted a direct Shift+C handler; superseded because it interfered with IINA bindings.

## 1.5.0-beta
Introduced session-only manual Forced Crop without writing its result to Auto cache.

## 1.4.5
Manual C prevents delayed Auto from overriding a choice during the current file opening.

## 1.4.4
Updated OSD and display name. Removed duplicate geometry checks without changing decisions.

## 1.4.3
Optional diagnostic logging, per-video reanalysis, folder opening and log/cache clearing. Logs moved into diagnostics with 1 MiB UTF-8 rotation limits.

## 1.4.2
Partial agreeing letterbox evidence combined with a confirmed full frame can establish variable AR; never authorizes Auto crop.

## 1.4.1
Persistent buffered diagnostic logs added without detection changes.

## 1.4.0
Console discovery diagnostics added.

## 1.3.10
Uncertain validation samples no longer stop all subsequent sampling immediately. Remaining uncertainty still prevents approval; conflict can still return early.

## 1.3.9 / 1.3.8 / 1.3.7
Menu lifecycle fixes followed introduction of persistent Auto/Manual modes. Earlier broken menu builds are historical, not recommended.

## 1.3.6
Reused baseline samples and increased pixel-analysis decoding threads from two to four.

## 1.3.5
Multi-point format discovery and cache v6, including no-bars and side-bars decisions.

## 1.3.4
Independent multi-point candidate validation and cache v5.

## 1.3.3
Removed automatic pause/resume; improved analysis OSD and stale-file protection.

## 1.3.2 / 1.3.1 / 1.3.0
Manual toggle and OSD refinements. 1.3.0 duplicated existing width checks rather than adding a new safety rule.

## 1.2.1 / 1.2.0
Restored the 5% threshold and automatic ON message after 1.2.0 had removed the threshold as well as changing OSD. Both used v4; a cache filename alone does not identify all criteria.

## 1.1.9 / 1.1.8 / 1.1.7
Introduced the 5% threshold with v4; full-width geometry and source dimensions with v3; normalized cropdetect threshold for bit depth with v2.

## Earlier reconstructed history
1.1.6 delayed ON; 1.1.5 removed intermediate analyzing OSD; 1.1.4 simplified ON; 1.1.3 removed legacy fitheight filter; 1.1.2 used file-loaded with a delay; 1.1.0 added automatic analysis/cache; 1.0.1 shortened native analysis to four seconds.
The specific 1.1.1 change and initial prototype version are not established.

See [cache history](docs/CACHE-HISTORY.md) for v4/v5 parameters.
