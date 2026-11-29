# How detection works
## Plain-language workflow
1. Check for a local video and an existing decision.
2. Read its size and duration with FFprobe.
3. Inspect small samples at several points for full picture, top/bottom bars, side bars, or uncertainty.
4. If the samples show incompatible picture boundaries, decline automatic cropping.
5. If top/bottom bars are plausible, measure a crop at native resolution with FFmpeg.
6. Check that candidate against the sampled picture boundaries and additional points.
7. Apply only a validated Auto crop. Save confirmed Auto decisions, but not uncertainty.
8. Forced Crop is a separate manual path: it can use a candidate without proving whole-video safety.

No scene names, filenames, release groups or film-specific exceptions influence these decisions. The source file is not edited.

## Current parameters
| Setting | Value |
| --- | --- |
| Discovery fractions | 0.30, 0.03, 0.53, 0.83, 0.12 |
| Validation fractions | 0.03, 0.53, 0.12, 0.83, 0.22, 0.67, 0.41, 0.93, 0.075, 0.75, 0.36, 0.61 |
| Retry offsets | 0, +2, +5 seconds |
| Pixel sample | 0.5 seconds, 4 fps, width 384, proportional even height |
| Pixel filter | grayscale, bbox min_val=24 |
| Native cropdetect | 4 seconds, limit=0.094117647, round=2, reset=0 |
| Minimum top/bottom bars combined | 3% of source height |
| Minimum duration | 10 seconds; otherwise inconclusive |
| Crop geometry | Full source width, x=0, valid bounds |
| Cache validation marker | 1 |

Formal frame recognition needs at least two frames with all boundaries agreeing within one miniature pixel. Letterbox evidence uses full width with one-pixel tolerance and top/bottom symmetry within two miniature pixels. Pillarbox recognition retains its 5% horizontal threshold.

Validation requires at least 80% detected miniature width. Baseline boundaries must match within one pixel; other samples must remain within the candidate and retain at least half its picture height. Two expanded frames mean variable AR; one is a conflict. Unresolved uncertainty prevents Auto approval, even if later points are stable. Discovery samples are reused.

Forced Crop searches short samples, then two-second samples only if no candidate was found. It requires agreeing full-width letterbox evidence, keeps the widest accepted candidate found, and uses native cropdetect only if sufficiently close to the sampled boundaries. Otherwise it can use the sample-derived crop. Equal, even vertical margins keep the result centered. It is never cached.

## Limits
Finite sampling can miss a brief format change. The threshold describes bar size, not confidence. Dark images can resemble bars or obscure their edges. Rotation metadata and non-square-pixel material need separate compatibility testing; current geometry uses width/height. Embedded subtitles inside cropped bars can be lost; separately rendered subtitles depend on player settings.
