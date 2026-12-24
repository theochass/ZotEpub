// SPDX-License-Identifier: AGPL-3.0-or-later
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const Layout = require("../layout.js");
const Strings = require("../strings.js");

const root = path.join(__dirname, "..");

test("Zotero's own values produce no rule at all", () => {
  assert.equal(Layout.css(Layout.ORIGINAL), "");
  assert.equal(Layout.css({}), "");
  assert.equal(Layout.css(null), "");
  assert.equal(Layout.isOriginal(Layout.normalize(Layout.ORIGINAL)), true);
});

test("the stored defaults are Zotero's own values", () => {
  let prefs = fs.readFileSync(path.join(root, "prefs.js"), "utf8");
  for (let [key, value] of Object.entries(Layout.ORIGINAL)) {
    let written = typeof value === "string" ? `"${value}"` : String(value);
    assert.ok(prefs.includes(`pref("extensions.zotero.epubLayout.${key}", ${written});`), key);
  }
});

test("values are brought within their limits and onto their steps", () => {
  assert.deepEqual(Layout.normalize({ side: 127, block: -5, gap: 9999, width: 31, paragraphs: "spaced" }),
    { side: 130, block: 0, gap: 300, width: 32, paragraphs: "spaced" });
  assert.deepEqual(Layout.normalize({ side: "150", block: "80", gap: "100", width: "26" }),
    { side: 150, block: 80, gap: 100, width: 26, paragraphs: "book" });
});

test("what cannot be read falls back on Zotero's value", () => {
  assert.deepEqual(Layout.normalize({ side: "wide", block: NaN, gap: undefined, width: null, paragraphs: "upside down" }), { ...Layout.ORIGINAL });
  assert.deepEqual(Layout.normalize("nonsense"), { ...Layout.ORIGINAL });
});

test("a line width of nothing, or less, means no limit; any other is at least the narrowest", () => {
  assert.equal(Layout.normalize({ width: 0 }).width, 0);
  assert.equal(Layout.normalize({ width: -3 }).width, 0);
  assert.equal(Layout.normalize({ width: 3 }).width, Layout.LIMITS.width[0]);
  assert.equal(Layout.normalize({ width: 500 }).width, Layout.LIMITS.width[1]);
});

test("the gap between columns is never nothing", () => {
  assert.ok(Layout.normalize({ gap: 0 }).gap >= 20);
});

test("every preset is a valid set of margins, and is recognised", () => {
  for (let [name, preset] of Object.entries(Layout.PRESETS)) {
    let settings = Layout.normalize({ ...Layout.ORIGINAL, ...preset });
    for (let key of Object.keys(preset)) assert.equal(settings[key], preset[key], `${name}.${key}`);
    assert.equal(Layout.presetOf(settings), name);
    // The paragraphs are no part of a preset.
    assert.equal(Layout.presetOf({ ...settings, paragraphs: "spaced" }), name);
    assert.equal("paragraphs" in preset, false);
  }
  assert.equal(Layout.presetOf(Layout.normalize({ side: 70 })), null);
  assert.deepEqual({ ...Layout.PRESETS.original, paragraphs: "book" }, { ...Layout.ORIGINAL });
});

test("the rules carry the values, in whole pixels", () => {
  let css = Layout.css({ side: 150, block: 80, gap: 100, width: 26 });
  assert.match(css, /--zel-side: round\(down, min\(150px, 25vw\), 1px\);/);
  assert.match(css, /--zel-block: round\(down, min\(80px, 25vh\), 1px\);/);
  assert.match(css, /--zel-gap: round\(down, min\(100px, 15vw\), 1px\);/);
  assert.match(css, /--zel-max: 26rem;/);
  // The margin that centres a narrow page is rounded too: the reader turns pages by what it measures.
  assert.equal((css.match(/--zel-inline: round\(up, /g) || []).length, 2);
});

test("without a line width none is named, so that Zotero's page width applies", () => {
  let css = Layout.css({ side: 150 });
  assert.equal(css.includes("--zel-max:"), false);
  assert.match(css, /var\(--zel-max, var\(--zel-page, 800px\)\)/);
  assert.equal(css.includes(".section-container { max-inline-size"), false);
  assert.match(Layout.css({ side: 150, width: 30 }), /\.section-container \{ max-inline-size: round\(down, var\(--zel-max\), 1px\); \}/);
});

test("the rules are for the screen, and for books whose text flows", () => {
  let css = Layout.css({ side: 150, paragraphs: "indented" });
  assert.ok(css.startsWith("@media screen {"));
  assert.ok(css.trimEnd().endsWith("}"));
  let lines = css.split("\n").filter(line => /^[^ }@].*\{/.test(line) && !line.startsWith(":root {") && !line.startsWith(":root[data-page-width"));
  assert.ok(lines.length >= 8);
  for (let line of lines) assert.match(line, /:not\(\.fixed-layout\)/, line);
});

test("a page read page by page is cut at its edge, a scrolled one is not", () => {
  let css = Layout.css({ side: 150 });
  assert.match(css, /\n:root:root:root body\.flow-mode-paginated:not\(\.fixed-layout\) \{\n(?:  .*\n)*?  overflow: clip !important;\n\}/);
  assert.match(css, /:root:root:has\(> body\.flow-mode-paginated:not\(\.fixed-layout\)\) \{ overflow: hidden !important; \}/);
  for (let rule of css.split("\n").filter(line => line.includes("flow-mode-scrolled"))) {
    assert.equal(/overflow|clip/.test(rule), false, rule);
  }
});

test("the cut of the highlights is named by the page rules and used by the layer rule", () => {
  assert.match(Layout.css({ side: 150 }), /--zel-clip: rect\(/);
  assert.match(Layout.OVERLAY_CSS, /clip-path: var\(--zel-clip, none\)/);
});

test("paragraph rules come only when asked for", () => {
  assert.equal(/text-indent|margin-block: 0/.test(Layout.css({ side: 150 })), false);
  let spaced = Layout.css({ paragraphs: "spaced" });
  assert.match(spaced, /margin-block: 0 0\.75em !important; text-indent: 0 !important;/);
  let indented = Layout.css({ paragraphs: "indented" });
  assert.match(indented, /text-indent: 1\.3em !important;/);
  assert.match(indented, /\+ :is\(p, \[role=paragraph\]\) \{ text-indent: 0 !important; \}/);
});

test("paragraphs alone are enough for rules to be written", () => {
  assert.notEqual(Layout.css({ ...Layout.ORIGINAL, paragraphs: "spaced" }), "");
});

test("the number of characters shown grows with the width", () => {
  let [least, most, step] = Layout.LIMITS.width;
  let previous = 0;
  for (let width = least; width <= most; width += step) {
    let characters = Layout.characters(width);
    assert.ok(characters >= previous && characters % 5 === 0, String(width));
    previous = characters;
  }
  assert.equal(Layout.characters(30), 65);
});

test("both languages have the same words", () => {
  let shape = value => typeof value === "string" ? "text" : Object.fromEntries(Object.entries(value).map(([key, inner]) => [key, shape(inner)]));
  assert.deepEqual(shape(Strings.fr), shape(Strings.en));
  for (let language of ["en", "fr"]) {
    for (let name of Object.keys(Layout.PRESETS)) assert.ok(Strings[language].presets[name] && Strings[language].presetTips[name], name);
    for (let name of Layout.PARAGRAPHS) assert.ok(Strings[language].paragraphChoices[name] && Strings[language].paragraphTips[name], name);
    for (let key of ["side", "block", "gap", "width"]) assert.ok(Strings[language][key], key);
    assert.ok(Strings[language].pixels.includes("{n}") && Strings[language].characters.includes("{n}"));
  }
});

test("the package holds every file the plugin loads", () => {
  let build = fs.readFileSync(path.join(root, "scripts", "build.py"), "utf8");
  let bootstrap = fs.readFileSync(path.join(root, "bootstrap.js"), "utf8");
  let loaded = [...bootstrap.matchAll(/"([a-z]+\.js)"/g)].map(match => match[1]);
  assert.deepEqual(loaded, ["strings.js", "layout.js", "plugin.js"]);
  for (let file of [...loaded, "bootstrap.js", "prefs.js", "manifest.json"]) {
    assert.ok(build.includes(`"${file}"`), file);
    assert.ok(fs.existsSync(path.join(root, file)), file);
  }
  let manifest = JSON.parse(fs.readFileSync(path.join(root, "manifest.json"), "utf8"));
  assert.match(manifest.version, /^\d+\.\d+\.\d+$/);
  assert.equal(manifest.applications.zotero.id, "epub-layout@local.zotero.plugins");
});
