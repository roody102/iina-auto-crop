# Historical cache criteria
Cache generations are compatibility boundaries, not plugin version numbers or complete analysis histories.

## v4: 1.1.9 through 1.3.3
Native-resolution cropdetect inspected four seconds near 30% of playback duration:
start=max(0,min(duration*0.30,duration-4)); unknown or <=4-second duration used zero.
Filter: cropdetect=limit=0.094117647:round=2:reset=0. The last crop tuple was used.

FFprobe supplied source dimensions. Geometry required finite values, width/height >=2, nonnegative offsets, full source width, x=0, height within source bounds, and matching numeric/text crop values. Combined height removal was at least 5%, except 1.2.0 removed that condition while retaining the v4 name.

There was no independent multi-point pixel validation and no separate symmetry condition in the geometry check. Cache values directly stored crop geometry and source dimensions, keyed by path, without state/validation wrappers.

## v5: 1.3.4
Same native candidate geometry and 5% threshold. A missing candidate at 30% ended analysis without searching elsewhere.

Validation required a finite FFprobe duration >=10 seconds. Baseline=0.30.
Additional points: [0.03,0.53,0.12,0.83,0.22,0.67,0.41,0.93,0.075,0.75,0.36,0.61].
Offsets: [0,2,5], retrying only after uncertainty.
Samples: 0.5 seconds, fps=4, width=384, proportional even height, grayscale+bbox min_val=24, two decoder threads.

Using miniature coordinates:
- Sufficient width: >=80%.
- Expanded frame: sufficiently wide and y1<top-2 or y2>bottom+2.
- At least two expanded frames: variable; one: conflict.
- Stable: at least two frames and every frame matches.
- Baseline match: both vertical edges within one pixel.
- Other points: inside candidate bounds within one pixel, height at least 50% of candidate.
- Otherwise: uncertain.

All points had to be stable. A nonstable baseline mapped to uncertain. Later nonstable samples returned immediately (the historical fail-fast behavior).
Cache stored validation:1 and state:on with geometry/source dimensions, or state:variable. Other outcomes were not cached.

## v6 and the release line
v6 began with multi-point discovery in 1.3.5, adding no-bars and side-bars states. Later validation/discovery changes did not always rename cache. Pixel decoding used four threads from 1.3.6.

Beta.5 and RC.1 used crops-v6-beta-3pct.json to isolate the new 3% threshold.
RC.2 uses crops-v7.json. The state schema and validation marker remain unchanged; the filename separates the release-line decisions. Earlier files are preserved, ignored and not automatically migrated.

This history was reconstructed from retained source/packages and development records. It does not claim every old cache entry identifies the exact build or criteria that created it.
