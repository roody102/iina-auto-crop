# Using Auto Crop
## Modes and shortcuts
Auto analyzes a newly opened local video after a short delay, or uses its saved decision. Manual does neither until you choose Toggle Crop or press C. Changing Auto/Manual applies to subsequent file openings; it does not immediately recrop the current video.

C toggles the safe crop workflow. Option+C toggles Forced Crop. Both turn an already-active crop off. Using either manually prevents the delayed Auto start from overriding that choice for the current opening. Reopening the video allows Auto again.

If a shortcut is already assigned by IINA or another customization, use the menu and inspect your key bindings. Auto Crop does not override Shift+C. The Option+C label may appear as ⌥C.

## Forced Crop
Use Forced Crop when you deliberately prefer a larger cinematic picture even though Auto cannot establish a safe crop for the whole video. It reuses a current candidate or searches predefined sample points; it does not analyze the frame at the playhead on demand.

It preserves width and uses equal top/bottom margins. Expanded scenes may lose content. Both modes retain the shape of objects: no stretching or re-encoding. Enlargement can make softness and compression more noticeable.

Forced Crop is session-only. Reopening starts with the normal Auto/Manual behavior. It cannot manufacture a crop for every file, and is not a general-purpose zoom-to-fill command.

## Menu
```text
Auto Crop
    Auto
    Manual
Toggle Crop                     C
Forced Crop                     Option+C
Diagnostics
    Enable Diagnostic Logging
    Reanalyze Current Video
    Show Diagnostics Folder
    Clear Diagnostic Logs…
    Clear Cache for All Videos…
```
A checkmark indicates the selected mode and whether logging is enabled.

Reanalyze Current Video requires logging enabled and no active analysis in that player. It removes that video's saved decision, removes its active crop, and runs the safe Auto analysis. It does not force a crop. Clearing logs/cache requires confirmation; clearing cache does not change the current picture.

## On-screen messages
| Message after “Auto Crop:” | Meaning |
| --- | --- |
| analyzing... | Analysis is running; wait for a result |
| ON | A validated Auto crop was applied |
| OFF | You turned the crop off |
| OFF [variable aspect ratio] | Samples show incompatible picture boundaries; Auto declined |
| OFF [not needed] | All required discovery points supported a full frame without relevant bars |
| OFF [side bars not supported] | Side bars were identified; this plugin only crops top/bottom |
| OFF [analysis inconclusive] | Evidence was insufficient for a safe Auto decision |
| no video | Open a video first |
| local files only | The current resource is not supported as a local file |
| FFmpeg / FFprobe not found | At least one external analysis tool could not be found |
| OFF [analysis failed] | Source parameters could not be read or analysis raised an error |
| forced ON | You manually applied Forced Crop |
| no crop candidate | Forced Crop could not find an acceptable candidate |

The plugin samples the video; it does not prove that every frame is safe. Variable AR includes gradual transitions, not just instant switches. Automatic crop remains fixed during playback.
