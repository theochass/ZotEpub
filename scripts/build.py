#!/usr/bin/env python3
"""Build the reproducible ZotEpub XPI with the Python standard library.

    python3 scripts/build.py

Writes three files in dist/: the package Zotero installs (an XPI, which is a
zip archive), its checksum, and updates.json, which Zotero reads to learn
that a new version exists. The same sources always give the same bytes, so
that a published package can be checked against the sources.

Nothing is found by looking around: every file that goes into the package is
named below, and the build fails when the lists, fonts.js and the fonts/
folder disagree. The unit tests read this file as text for those lists too.
The runtime checks (tests/runtime/run.py) run this script before anything
else, to install what was just built.
"""
import hashlib
import json
from pathlib import Path
import re
import zipfile

# The folder of the plugin: the one above scripts/.
ROOT = Path(__file__).resolve().parents[1]
# What Zotero runs, reads or shows: the code that bootstrap.js loads and
# bootstrap.js itself, the page of Zotero's settings and the few lines Zotero
# runs beside it (pane.xhtml, pane.js), the stored defaults, the manifest and
# the icons it names. The licence of the code is added in build().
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
    "pane.js",
    "pane.xhtml",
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
# Where the versions are published. The manifest must send Zotero there for
# updates.json, and updates.json sends it there for the package itself.
RELEASES = "https://github.com/theochass/ZotEpub/releases"


def stop(message):
    """End the build with what is wrong, and with a status that says it failed.

    Used for every check, rather than Python's own assert: asked to run
    faster (python -O), Python leaves those out, and a package would be
    written without having been checked.
    """
    raise SystemExit(f"build.py: {message}")


def add_file(archive, path, name):
    """Add one file to the package, in a way that never varies.

    path is where the file is on the disk, name what it is called in the
    package. Every file is given the same fixed time and the same rights,
    whatever the disk says of them: that is what makes two builds alike.
    """
    info = zipfile.ZipInfo(name, (2026, 12, 24, 0, 0, 0))
    # A WOFF2 file is compressed already.
    info.compress_type = zipfile.ZIP_STORED if name.endswith(".woff2") else zipfile.ZIP_DEFLATED
    # An ordinary file, which its owner may change and anyone may read.
    info.external_attr = 0o644 << 16
    archive.writestr(info, path.read_bytes())


def check_fonts():
    """Every font file fonts.js names is packaged, and nothing else is.

    Three things must agree: the files fonts.js names, the list above, and
    what the fonts/ folder holds; and every family must come with a licence.
    Stops the build with what differs.
    """
    # fonts.js gives each family as ["folder", "Name", …, [["File.woff2", …], …]].
    # It is read as text, with a pattern for that shape: a family written
    # otherwise in fonts.js would not be seen here.
    source = (ROOT / "fonts.js").read_text(encoding="utf-8")
    named = set()
    for entry in re.finditer(r'\["([a-z0-9-]+)", "[^"]+", "[a-z]+", "[a-z-]+", \[(.*?)\]\]', source, re.S):
        named |= {f"fonts/{entry.group(1)}/{file}" for file in re.findall(r'\["([^"]+\.(?:woff2|ttf))"', entry.group(2))}
    packaged = {name for name in FONT_FILES if name.endswith(FONT_SUFFIXES)}
    if named != packaged:
        stop(f"fonts.js and the package disagree: {sorted(named ^ packaged)}")
    # Everything under fonts/, licences and notes included, less the file
    # that the macOS Finder leaves in the folders it shows.
    on_disk = {path.relative_to(ROOT).as_posix() for path in (ROOT / "fonts").rglob("*") if path.is_file() and path.name != ".DS_Store"}
    if on_disk != set(FONT_FILES):
        stop(f"fonts/ and the package disagree: {sorted(on_disk ^ set(FONT_FILES))}")
    # A family's folder must hold something that is not a font file: its licence.
    for family in sorted({name.split("/")[1] for name in packaged}):
        if not any(name.startswith(f"fonts/{family}/") and not name.endswith(FONT_SUFFIXES) for name in FONT_FILES):
            stop(f"No licence packaged for {family}")


def build():
    """Write the package, its checksum and updates.json in dist/.

    The version is read from the manifest, and names the package. The
    manifest must say what Zotero needs to update the plugin by itself, and
    the fonts are checked, before anything is written; the package is then
    read back and compared with the lists. Texts are read and written as
    UTF-8, whatever the computer's own way.
    """
    manifest = json.loads((ROOT / "manifest.json").read_text(encoding="utf-8"))
    # What Zotero asks of a plugin's manifest: its name, where to look for
    # updates, and the versions of Zotero it runs in.
    app = manifest["applications"]["zotero"]
    for key in ("id", "update_url", "strict_min_version", "strict_max_version"):
        if not app.get(key):
            stop(f"Missing required Zotero manifest field: {key}")
    if app["update_url"] != f"{RELEASES}/latest/download/updates.json":
        stop("Unexpected update URL")
    # Before the package is written: one that failed this check afterwards
    # would lie in dist/ beside a checksum and an updates.json of another.
    check_fonts()
    version = manifest["version"]
    dist = ROOT / "dist"
    dist.mkdir(exist_ok=True)
    target = dist / f"ZotEpub-{version}.xpi"
    # In the order of their names, which is part of what makes two builds alike.
    with zipfile.ZipFile(target, "w") as archive:
        for name in sorted(RUNTIME_FILES + FONT_FILES):
            add_file(archive, ROOT / name, name)
        add_file(archive, ROOT / "LICENSE", "LICENSE")
    # Read back: every file whole, and no file but those named.
    with zipfile.ZipFile(target) as archive:
        damaged = archive.testzip()
        if damaged is not None:
            stop(f"{target.name} cannot be read back whole: {damaged}")
        if set(archive.namelist()) != set(RUNTIME_FILES) | set(FONT_FILES) | {"LICENSE"}:
            stop(f"{target.name} does not hold the files it should")
    # The checksum, in the form that the usual tools for checking one read.
    digest = hashlib.sha256(target.read_bytes()).hexdigest()
    (dist / "SHA256SUMS.txt").write_text(f"{digest}  {target.name}\n", encoding="utf-8")
    # What Zotero reads, at the update URL, to learn that a new version exists.
    # It names the plugin, the version, where its package is under the tag
    # of that version, the checksum Zotero holds the download to, and the
    # versions of Zotero it is for.
    updates = {"addons": {app["id"]: {"updates": [{
        "version": version,
        "update_link": f"{RELEASES}/download/v{version}/{target.name}",
        "update_hash": f"sha256:{digest}",
        "applications": {"zotero": {
            "strict_min_version": app["strict_min_version"],
            "strict_max_version": app["strict_max_version"],
        }},
    }]}}}
    (dist / "updates.json").write_text(json.dumps(updates, indent=2) + "\n", encoding="utf-8")
    print(f"Built {target.name} ({target.stat().st_size:,} bytes)")


if __name__ == "__main__":
    build()
