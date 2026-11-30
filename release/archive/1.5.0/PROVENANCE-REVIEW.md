# Source and attribution review — 2026-11-30

> Historical record from the preparation of 1.5.0. Status statements and pending steps describe that stage, not the current release. See the [publication report](../../PUBLICATION.md) for the final outcome.
Scope: current main.js, archived 1.4.5 test fixture, project working notes for 1.1.7, and upstream mpv TOOLS/lua/autocrop.lua (blob b8db1dc62b08216282dfb5e3c23fd1be424e99cb).

The package contains this project's JavaScript and documentation; no FFmpeg, mpv or IINA binaries, libraries, copied Lua file or external JS dependencies are shipped.
The inspected implementations share the purpose of cropping bars and standard filter parameters, but use different processing paths and code. No literal copied implementation was identified in this review. This is a scoped source comparison, not a reconstruction of every historical authoring step.
Related projects are acknowledged in docs/ACKNOWLEDGEMENTS.md. MIT and roody102 were explicitly selected by the owner. Existing third-party projects retain their own licenses.
