# Reporting problems and contributing
Use the repository's Issues tab after publication. Include plugin, IINA, macOS and FFmpeg versions; source dimensions; Auto or Forced Crop; the on-screen message; and the video timestamp where the picture looked wrong.

Describe expected and observed behavior separately. Attach only a redacted diagnostic log or cache excerpt if needed. Do not attach copyrighted video files or private paths. See [diagnostics](docs/DIAGNOSTICS.md).

For code changes, explain the user-visible behavior and run the automated tests. Preserve conservative Auto decisions and keep manual Forced Crop distinct. Native IINA checks remain necessary for menu lifecycle, key bindings, installation, playback and image correctness.

Development:
```sh
npm test
python3 scripts/build.py
```
Node.js and Python 3 are development tools only; users do not need them to run the plugin.
