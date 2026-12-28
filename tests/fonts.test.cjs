// SPDX-License-Identifier: AGPL-3.0-or-later
// fonts.js and the fonts/ folder: the files of the typefaces that come with
// the plugin are whole, licensed, listed with their checksums and packaged;
// names are made safe; and what is offered, and found by a search, is right.
const test = require("node:test");
const assert = require("node:assert/strict");
const crypto = require("node:crypto");
const fs = require("node:fs");
const path = require("node:path");
const Fonts = require("../fonts.js");

const root = path.join(__dirname, "..");
const files = Fonts.BUNDLED.flatMap(entry => entry.files.map(file => file.path));

test("every typeface of the plugin is there, whole, with a licence beside it", () => {
  assert.equal(Fonts.BUNDLED.length, 11);
  assert.equal(new Set(Fonts.BUNDLED.map(entry => entry.id)).size, 11);
  for (let entry of Fonts.BUNDLED) {
    assert.ok(Fonts.KINDS.includes(entry.kind), entry.id);
    assert.match(entry.generic, /^(serif|sans-serif)$/, entry.id);
    // Each has an upright in the regular weight; no style and weight comes twice.
    assert.ok(entry.files.some(file => file.style === "normal" && (file.weight === "400" || / /.test(file.weight))), entry.id);
    assert.equal(new Set(entry.files.map(file => file.style + " " + file.weight)).size, entry.files.length, entry.id);
    for (let file of entry.files) {
      assert.ok(file.path.startsWith(`fonts/${entry.id}/`), file.path);
      let bytes = fs.readFileSync(path.join(root, file.path));
      if (file.path.endsWith(".woff2")) {
        assert.equal(bytes.subarray(0, 4).toString("latin1"), "wOF2", file.path);
        // A WOFF2 file says how long it is: all of it is there.
        assert.equal(bytes.readUInt32BE(8), bytes.length, file.path);
      }
      else assert.equal(bytes.readUInt32BE(0), 0x00010000, file.path);
      assert.match(file.style, /^(normal|italic)$/, file.path);
      assert.match(file.weight, /^\d{3}( \d{3})?$/, file.path);
    }
    let folder = path.dirname(path.join(root, entry.files[0].path));
    let licences = fs.readdirSync(folder).filter(name => /^(OFL\.txt|LICENSE\.md|LICENCE\.md)$/.test(name));
    assert.equal(licences.length, 1, entry.id);
    // One of the licence files is not written in UTF-8: it is kept as published.
    let licence = fs.readFileSync(path.join(folder, licences[0]), "latin1");
    if (entry.id === "luciole") {
      // Not under the Open Font License: its authors are named, with the licence and where it is read.
      let text = fs.readFileSync(path.join(folder, licences[0]), "utf8");
      assert.match(text, /Luciole © Laurent Bourcellier & Jonathan Fabreguettes \(Perez\)/);
      assert.match(text, /Creative Commons Attribution 4\.0 International/);
      assert.match(text, /https:\/\/creativecommons\.org\/licenses\/by\/4\.0\/legalcode/);
      assert.match(text, /sans aucune modification/);
      continue;
    }
    assert.match(licence, /SIL OPEN FONT LICENSE Version 1\.1/, entry.id);
    assert.match(licence, /^Copyright/, entry.id);
  }
});

test("the typefaces of the plugin are sorted by kind, and every kind has some", () => {
  for (let kind of Fonts.KINDS) assert.ok(Fonts.ofKind(kind).length, kind);
  assert.deepEqual(Fonts.KINDS.flatMap(kind => Fonts.ofKind(kind)), Fonts.BUNDLED.map(entry => Fonts.MARK + entry.id));
  assert.deepEqual(Fonts.ofKind("legible"), ["bundled:atkinson-hyperlegible-next", "bundled:luciole", "bundled:lexend"]);
});

test("the files are those listed with their checksums, and the package holds them all", () => {
  let listing = fs.readFileSync(path.join(root, "fonts", "README.md"), "utf8");
  let build = fs.readFileSync(path.join(root, "scripts", "build.py"), "utf8");
  for (let file of files) {
    let digest = crypto.createHash("sha256").update(fs.readFileSync(path.join(root, file))).digest("hex");
    let line = listing.split("\n").find(row => row.includes("`" + file.slice("fonts/".length) + "`"));
    assert.ok(line, file);
    assert.ok(line.includes("`" + digest + "`"), file);
    assert.ok(build.includes(`"${file}"`), file);
  }
  let onDisk = fs.readdirSync(path.join(root, "fonts"), { recursive: true }).map(String)
    .filter(name => /\.(woff2|ttf|otf)$/.test(name)).map(name => "fonts/" + name.split(path.sep).join("/")).sort();
  assert.deepEqual(onDisk, [...files].sort());
});

test("a setting names a typeface of the plugin, one of the computer, or none", () => {
  assert.equal(Fonts.bundled("bundled:literata").name, "Literata");
  assert.equal(Fonts.bundled("bundled:nothing"), null);
  assert.equal(Fonts.bundled("Literata"), null);
  assert.equal(Fonts.label("bundled:source-serif-4"), "Source Serif 4");
  assert.equal(Fonts.label("Charter"), "Charter");
  assert.equal(Fonts.label(""), "");
  for (let entry of Fonts.BUNDLED) assert.equal(Fonts.clean(Fonts.MARK + entry.id), Fonts.MARK + entry.id);
});

test("the page knows a typeface of the plugin by a name of its own", () => {
  for (let entry of Fonts.BUNDLED) {
    let family = Fonts.family(Fonts.MARK + entry.id);
    assert.equal(family, Fonts.ALIAS + entry.name);
    assert.notEqual(family, entry.name);
  }
  assert.equal(Fonts.family("Iowan Old Style"), "Iowan Old Style");
});

test("names are tidied, and those that are not names are refused", () => {
  assert.equal(Fonts.clean("  Iowan   Old\tStyle "), "Iowan Old Style");
  assert.equal(Fonts.clean("Garamond Prémier Pro"), "Garamond Prémier Pro");
  assert.equal(Fonts.clean("Source Serif 4"), "Source Serif 4");
  assert.equal(Fonts.clean("Noto Sans (CJK)"), "Noto Sans (CJK)");
  for (let bad of ["", "   ", 'a"b', "a\\b", "a;b", "a{b", "a}b", "a:b", "a,b", "a/b", "a<b", "x".repeat(81), null, undefined, 4, {}]) {
    assert.equal(Fonts.clean(bad), "", String(bad));
  }
});

test("the value for the page is quoted and ends on a typeface of the same kind", () => {
  // The plugin's copy first, then one the computer may have under the typeface's own name.
  assert.equal(Fonts.stack("bundled:literata"), '"ZotEpub Literata", "Literata", serif');
  assert.equal(Fonts.stack("bundled:atkinson-hyperlegible-next"), '"ZotEpub Atkinson Hyperlegible Next", "Atkinson Hyperlegible Next", sans-serif');
  assert.equal(Fonts.stack("bundled:source-sans-3"), '"ZotEpub Source Sans 3", "Source Sans 3", sans-serif');
  assert.equal(Fonts.stack("charter"), '"charter", serif');
  assert.equal(Fonts.stack("Avenir Next"), '"Avenir Next", sans-serif');
  assert.equal(Fonts.stack("Luciole"), '"Luciole", sans-serif');
  assert.equal(Fonts.stack("Unknown Face"), '"Unknown Face", var(--content-font-family, "Georgia", serif)');
  assert.equal(Fonts.stack(""), "");
  assert.equal(Fonts.stack('a"b'), "");
  for (let entry of Fonts.BUNDLED) assert.equal((Fonts.stack(Fonts.MARK + entry.id).match(/"/g) || []).length, 4);
});

test("whether the computer has a family is told without regard to case", () => {
  assert.equal(Fonts.has(["Arial", "LITERATA"], "Literata"), true);
  assert.equal(Fonts.has(["Literata Book"], "Literata"), false);
  assert.equal(Fonts.has([], "Literata"), false);
  assert.equal(Fonts.has(null, "Literata"), false);
  assert.equal(Fonts.has(["Arial"], ""), false);
});

test("what is offered: the plugin's typefaces, then the best the computer has of each kind", () => {
  let mac = ["Times New Roman", "Verdana", "Georgia", "Palatino", "Athelas", "Iowan Old Style", "Charter", "Baskerville", "Hoefler Text",
    "Helvetica Neue", "Optima", "Avenir Next", "Seravek", "Comic Sans MS", "Literata", "Menlo"];
  let { bundled, computer } = Fonts.offered(mac);
  assert.deepEqual(bundled, Fonts.BUNDLED.map(entry => Fonts.MARK + entry.id));
  assert.deepEqual(computer, ["Charter", "Iowan Old Style", "Athelas", "Palatino", "Georgia", "Baskerville", "Hoefler Text", "Times New Roman",
    "Seravek", "Avenir Next", "Optima", "Verdana", "Helvetica Neue"]);
  // A copy of one of the plugin's typefaces installed on the computer is not offered twice.
  assert.equal(computer.includes("Literata"), false);
  assert.deepEqual(Fonts.offered(["Segoe UI", "Georgia", "Cambria", "Constantia", "Sitka Text", "Palatino Linotype", "Calibri", "Verdana"]).computer,
    ["Sitka Text", "Palatino Linotype", "Georgia", "Constantia", "Cambria", "Segoe UI", "Verdana", "Calibri"]);
  assert.deepEqual(Fonts.offered(["Palatino", "Palatino Linotype", "Charis", "Charis SIL"]).computer, ["Charis", "Palatino"]);
  // Luciole comes with the plugin: the computer's copy is not offered beside it.
  assert.deepEqual(Fonts.offered(["OpenDyslexic", "Luciole", "Andika"]).computer, ["Andika", "OpenDyslexic"]);
  // What a reader installed on purpose comes before what the system brings, and no kind takes all the room.
  let added = Fonts.offered(["Georgia", "Charter", "Vollkorn", "IBM Plex Serif", "Crimson Pro", "Inter", "Avenir", "Avenir Next", "Lexend"]).computer;
  assert.deepEqual(added, ["IBM Plex Serif", "Vollkorn", "Charter", "Georgia", "Inter", "Avenir Next"]);
  assert.equal(Fonts.offered(Fonts.SYSTEM.serif).computer.length, Fonts.OFFERED.serif);
  assert.deepEqual(Fonts.offered([]).computer, []);
  assert.deepEqual(Fonts.offered(null).computer, []);
  // The name is given as the computer writes it.
  assert.deepEqual(Fonts.offered(["GEORGIA"]).computer, ["GEORGIA"]);
});

test("a search finds the plugin's typefaces first, and none of them twice", () => {
  let installed = ["Crimson Text", "Crimson Pro", "Source Code Pro", "Source Serif 4"];
  assert.deepEqual(Fonts.search(installed, "crim"), ["bundled:crimson-pro", "Crimson Text"]);
  assert.deepEqual(Fonts.search(installed, "source"), ["bundled:source-serif-4", "bundled:source-sans-3", "Source Code Pro"]);
  assert.deepEqual(Fonts.search([], "garamond"), ["bundled:eb-garamond"]);
});

test("a search finds installed typefaces by a part of their name, the start first", () => {
  let installed = ["Seravek", "Avenir", "Avenir Next", "Avenir Next Condensed", "Garamond Prémier Pro", 'Odd"Name', "Inter"];
  assert.deepEqual(Fonts.search(installed, "ave"), ["Avenir", "Avenir Next", "Avenir Next Condensed", "Seravek"]);
  assert.deepEqual(Fonts.search(installed, "  NEXT "), ["bundled:atkinson-hyperlegible-next", "Avenir Next", "Avenir Next Condensed"]);
  assert.deepEqual(Fonts.search(installed, "premier"), ["Garamond Prémier Pro"]);
  assert.deepEqual(Fonts.search(installed, "odd"), []);
  assert.deepEqual(Fonts.search(installed, ""), []);
  assert.deepEqual(Fonts.search(installed, "zzz"), []);
  assert.equal(Fonts.search(Array.from({ length: 100 }, (_, index) => "Face " + index), "face").length, 40);
  assert.equal(Fonts.search(installed, "a", 2).length, 2);
});

test("the typefaces worth offering are all names that can be used", () => {
  for (let names of Object.values(Fonts.SYSTEM)) {
    for (let name of names) assert.equal(Fonts.clean(name), name, name);
    assert.equal(new Set(names.map(name => Fonts.fold(name))).size, names.length);
  }
  assert.deepEqual(Object.keys(Fonts.OFFERED).sort(), Object.keys(Fonts.SYSTEM).sort());
});
