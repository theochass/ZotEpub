#!/usr/bin/env python3
"""Build the reproducible ZotEpub XPI with the Python standard library."""
import hashlib
import json
from pathlib import Path
import re
import zipfile

ROOT = Path(__file__).resolve().parents[1]
RUNTIME_FILES = (
    "books.js",
    "bootstrap.js",
    "colours.js",
    "files.js",
    "fonts.js",
    "icons/icon-48.png",
    "icons/icon-96.png",
    "layout.js",
    "manifest.json",
    "plugin.js",
    "prefs.js",
    "strings.js",
)
# The typefaces that come with the plugin, each family with the licence it is
# distributed under. They are the files their authors publish, unchanged.
FONT_FILES = (
    "fonts/README.md",
    "fonts/atkinson-hyperlegible-next/AtkinsonHyperlegibleNext-Italic.woff2",
    "fonts/atkinson-hyperlegible-next/AtkinsonHyperlegibleNext-Roman.woff2",
    "fonts/atkinson-hyperlegible-next/OFL.txt",
    "fonts/bitter/Bitter-Italic.ttf",
    "fonts/bitter/Bitter-Roman.ttf",
    "fonts/bitter/OFL.txt",
    "fonts/crimson-pro/CrimsonPro-Italic.woff2",
    "fonts/crimson-pro/CrimsonPro-Roman.woff2",
    "fonts/crimson-pro/OFL.txt",
    "fonts/eb-garamond/EBGaramond-Italic.woff2",
    "fonts/eb-garamond/EBGaramond-Roman.woff2",
    "fonts/eb-garamond/OFL.txt",
    "fonts/lexend/Lexend-Bold.woff2",
    "fonts/lexend/Lexend-Regular.woff2",
    "fonts/lexend/OFL.txt",
    "fonts/libre-baskerville/LibreBaskerville-Italic.woff2",
    "fonts/libre-baskerville/LibreBaskerville-Roman.woff2",
    "fonts/libre-baskerville/OFL.txt",
    "fonts/luciole/LICENCE.md",
    "fonts/luciole/Luciole-Bold.woff2",
    "fonts/luciole/Luciole-BoldItalic.woff2",
    "fonts/luciole/Luciole-Italic.woff2",
    "fonts/luciole/Luciole-Regular.woff2",
    "fonts/literata/Literata-Italic.woff2",
    "fonts/literata/Literata-Roman.woff2",
    "fonts/literata/OFL.txt",
    "fonts/merriweather/Merriweather-Bold.woff2",
    "fonts/merriweather/Merriweather-BoldItalic.woff2",
    "fonts/merriweather/Merriweather-Italic.woff2",
    "fonts/merriweather/Merriweather-Regular.woff2",
    "fonts/merriweather/OFL.txt",
    "fonts/source-sans-3/LICENSE.md",
    "fonts/source-sans-3/SourceSans3-Italic.woff2",
    "fonts/source-sans-3/SourceSans3-Roman.woff2",
    "fonts/source-serif-4/LICENSE.md",
    "fonts/source-serif-4/SourceSerif4-Italic.woff2",
    "fonts/source-serif-4/SourceSerif4-Roman.woff2",
)
# Font files, as against the licences and notes beside them.
FONT_SUFFIXES = (".woff2", ".ttf")
RELEASES = "https://github.com/theochass/ZotEpub/releases"


def add_file(archive, path, name):
    info = zipfile.ZipInfo(name, (2026, 12, 24, 0, 0, 0))
    # A WOFF2 file is compressed already.
    info.compress_type = zipfile.ZIP_STORED if name.endswith(".woff2") else zipfile.ZIP_DEFLATED
    info.external_attr = 0o644 << 16
    archive.writestr(info, path.read_bytes())


def check_fonts():
    """Every font file fonts.js names is packaged, and nothing else is."""
    # fonts.js gives each family as ["folder", "Name", …, [["File.woff2", …], …]].
    source = (ROOT / "fonts.js").read_text()
    named = set()
    for entry in re.finditer(r'\["([a-z0-9-]+)", "[^"]+", "[a-z]+", "[a-z-]+", \[(.*?)\]\]', source, re.S):
        named |= {f"fonts/{entry.group(1)}/{file}" for file in re.findall(r'\["([^"]+\.(?:woff2|ttf))"', entry.group(2))}
    packaged = {name for name in FONT_FILES if name.endswith(FONT_SUFFIXES)}
    assert named == packaged, f"fonts.js and the package disagree: {sorted(named ^ packaged)}"
    on_disk = {path.relative_to(ROOT).as_posix() for path in (ROOT / "fonts").rglob("*") if path.is_file() and path.name != ".DS_Store"}
    assert on_disk == set(FONT_FILES), f"fonts/ and the package disagree: {sorted(on_disk ^ set(FONT_FILES))}"
    for family in sorted({name.split("/")[1] for name in packaged}):
        assert any(name.startswith(f"fonts/{family}/") and not name.endswith(FONT_SUFFIXES) for name in FONT_FILES), f"No licence packaged for {family}"


def build():
    manifest = json.loads((ROOT / "manifest.json").read_text())
    app = manifest["applications"]["zotero"]
    for key in ("id", "update_url", "strict_min_version", "strict_max_version"):
        assert app.get(key), f"Missing required Zotero manifest field: {key}"
    assert app["update_url"] == f"{RELEASES}/latest/download/updates.json", "Unexpected update URL"
    version = manifest["version"]
    dist = ROOT / "dist"
    dist.mkdir(exist_ok=True)
    target = dist / f"ZotEpub-{version}.xpi"
    with zipfile.ZipFile(target, "w") as archive:
        for name in sorted(RUNTIME_FILES + FONT_FILES):
            add_file(archive, ROOT / name, name)
        add_file(archive, ROOT / "LICENSE", "LICENSE")
    with zipfile.ZipFile(target) as archive:
        assert archive.testzip() is None
        assert set(archive.namelist()) == set(RUNTIME_FILES) | set(FONT_FILES) | {"LICENSE"}
    check_fonts()
    digest = hashlib.sha256(target.read_bytes()).hexdigest()
    (dist / "SHA256SUMS.txt").write_text(f"{digest}  {target.name}\n")
    # What Zotero reads, at the update URL, to learn that a new version exists.
    updates = {"addons": {app["id"]: {"updates": [{
        "version": version,
        "update_link": f"{RELEASES}/download/v{version}/{target.name}",
        "update_hash": f"sha256:{digest}",
        "applications": {"zotero": {
            "strict_min_version": app["strict_min_version"],
            "strict_max_version": app["strict_max_version"],
        }},
    }]}}}
    (dist / "updates.json").write_text(json.dumps(updates, indent=2) + "\n")
    print(f"Built {target.name} ({target.stat().st_size:,} bytes)")


if __name__ == "__main__":
    build()
