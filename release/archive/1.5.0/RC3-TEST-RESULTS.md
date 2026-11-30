# RC.3 verification — 2026-11-29

> Historical record from the preparation of 1.5.0. Status statements and pending steps describe that stage, not the current release. See the [publication report](../../PUBLICATION.md) for the final outcome.

- PASS: automatic regression suites (686 + 343 differential scenarios and Forced Crop/diagnostics/manual precedence cases).
- PASS: runtime main.js identical to packaged RC.2 except version strings.
- PASS: Info.json differs from RC.2 only in version, ghRepo and ghVersion.
- PASS: installer integrity, exact source/metadata match and MIT inclusion.
- PASS: update fields have the expected repository and integer counter 1.
- Confirmed: unauthenticated raw GitHub Info.json endpoint returns HTTP 404 while repository is private.
- Native RC.2 user tests: Yellowstone Auto crop and cache reuse; The Dark Knight IMAX Forced Crop on/off passed.
- Pending: native RC.3 installation and real GitHub upgrade from counter 1 to a higher counter, including data/preference preservation.
- No visibility change or release publication performed.

RC.3 installer SHA256: f04362a201d6e2ddd1639f4575e7f5fc5243b984ac9bab9d70c34e5b54ea845e
