#!/usr/bin/env python3
"""Build a local IINA installer from an explicit source whitelist."""
from pathlib import Path
import json, zipfile, hashlib, re, posixpath
root = Path(__file__).resolve().parents[1]
info = json.loads((root / "Info.json").read_text())
version = info["version"]
assert info["entry"] == "main.js"
assert info["identifier"] == "pl.roody102.iina.autocrop-ultrawide"
if "-" not in version:
    assert (root / "LICENSE").is_file(), "Choose and add LICENSE before a stable build"
    assert info.get("ghRepo") and isinstance(info.get("ghVersion"), int), "Configure GitHub updates"
    assert info["author"]["name"] != "Auto Crop contributors", "Confirm public author"
files = [root / name for name in ("main.js", "Info.json", "README.md", "CHANGELOG.md", "CONTRIBUTING.md")]
files += sorted(p for p in (root / "docs").rglob("*") if p.is_file() and p.suffix in (".md", ".svg"))
if (root / "LICENSE").exists(): files.append(root / "LICENSE")
# All local documentation links must resolve inside the shipped package.
packaged = {p.relative_to(root).as_posix() for p in files}
for p in files:
    if p.suffix != ".md": continue
    for target in re.findall(r"\]\(([^)]+)\)", p.read_text()):
        if ":" in target or target.startswith("#"): continue
        resolved = posixpath.normpath(str(p.relative_to(root).parent / target.split("#")[0]))
        assert resolved in packaged, f"Unpackaged link in {p.name}: {target}"
out = root / "dist"
out.mkdir(exist_ok=True)
archive = out / ("AutoCrop-" + version + ".iinaplgz")
with zipfile.ZipFile(archive, "w", zipfile.ZIP_DEFLATED) as z:
    for p in files:
        entry = zipfile.ZipInfo(p.relative_to(root).as_posix(), (2026, 1, 1, 0, 0, 0))
        entry.compress_type = zipfile.ZIP_DEFLATED
        entry.external_attr = 0o100644 << 16
        z.writestr(entry, p.read_bytes())
with zipfile.ZipFile(archive) as z:
    assert z.testzip() is None
    assert "Info.json" in z.namelist() and "main.js" in z.namelist()
digest = hashlib.sha256(archive.read_bytes()).hexdigest()
(archive.with_suffix(archive.suffix + ".sha256")).write_text(digest + "  " + archive.name + "\n")
print(archive)
print("SHA256 " + digest)
