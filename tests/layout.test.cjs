// SPDX-License-Identifier: AGPL-3.0-or-later
// layout.js: settings made trustworthy, the presets, the blocks taken for
// paragraphs, and the style rules each setting becomes. Also that the files
// around it agree with it: the stored defaults, the words in both
// languages, the build script and the manifest.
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
  // The sliders of the margins start put away; and nothing is stored any more for tabs the popup no longer has.
  assert.ok(prefs.includes('pref("extensions.zotero.epubLayout.customMargins", false);'));
  assert.equal(/epubLayout\.tab"/.test(prefs), false);
});

test("five settings are the same for every book, and the others can be a book's own", () => {
  assert.deepEqual([...Layout.COMMON].sort(), ["figures", "headings", "hyphens", "rhythm", "size"]);
  for (let key of Layout.COMMON) assert.ok(key in Layout.ORIGINAL, key);
  let settings = Layout.normalize({ side: 90, font: "Charter", leading: 140, align: "justify", paragraphs: "spaced", hyphens: "limited", size: "natural", figures: "oldstyle" });
  // Each setting is of one kind or of the other, and none is lost.
  let own = Layout.own(settings), shared = Layout.shared(settings);
  assert.deepEqual(Object.keys(own), ["side", "block", "gap", "width", "font", "leading", "align", "paragraphs"]);
  assert.deepEqual(Object.keys(shared).sort(), [...Layout.COMMON].sort());
  assert.deepEqual({ ...own, ...shared }, settings);
  // A few settings are sorted the same way.
  assert.deepEqual([Layout.own({ leading: 150, rhythm: "lines" }), Layout.shared({ leading: 150, rhythm: "lines" })], [{ leading: 150 }, { rhythm: "lines" }]);
  // What is in effect for a book with settings of its own: its own, and the five of all books.
  let all = Layout.normalize({ font: "Georgia", leading: 120, hyphens: "normal", size: "even", headings: "balanced" });
  let combined = Layout.combine(own, all);
  assert.deepEqual(combined, { ...settings, hyphens: "normal", size: "even", figures: "book", headings: "balanced" });
  assert.deepEqual(Object.keys(combined), Object.keys(all));
  // Whatever a book holds for one of the five is passed over, and what it lacks is taken from the others.
  assert.deepEqual(Layout.combine({ leading: 160, size: "natural", rhythm: "lines" }, all), { ...all, leading: 160 });
});

test("values are brought within their limits and onto their steps", () => {
  assert.deepEqual(Layout.normalize({ side: 127, block: -5, gap: 9999, width: 31, paragraphs: "spaced" }),
    { ...Layout.ORIGINAL, side: 130, block: 0, gap: 300, width: 32, paragraphs: "spaced" });
  assert.deepEqual(Layout.normalize({ side: "150", block: "80", gap: "100", width: "26" }),
    { ...Layout.ORIGINAL, side: 150, block: 80, gap: 100, width: 26 });
  assert.deepEqual(Layout.normalize({ leading: 137, align: "justify", hyphens: "limited", font: "  Iowan   Old Style " }),
    { ...Layout.ORIGINAL, leading: 135, align: "justify", hyphens: "limited", font: "Iowan Old Style" });
});

test("what cannot be read falls back on Zotero's value", () => {
  assert.deepEqual(Layout.normalize({ side: "wide", block: NaN, gap: undefined, width: null, paragraphs: "upside down" }), { ...Layout.ORIGINAL });
  assert.deepEqual(Layout.normalize({ font: 12, leading: "tall", align: "middle", hyphens: true }), { ...Layout.ORIGINAL });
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
  for (let [key, value] of Object.entries(Layout.PRESETS.original)) assert.equal(Layout.ORIGINAL[key], value, key);
});

test("every text preset is valid, is recognised, and leaves the margins alone", () => {
  let margins = ["side", "block", "gap", "width"];
  for (let [name, preset] of Object.entries(Layout.TEXT_PRESETS)) {
    let settings = Layout.normalize({ ...Layout.ORIGINAL, ...preset });
    for (let key of Object.keys(preset)) assert.equal(settings[key], preset[key], `${name}.${key}`);
    assert.equal(Layout.presetOf(settings, Layout.TEXT_PRESETS), name);
    assert.equal(Layout.presetOf({ ...settings, side: 150, width: 30 }, Layout.TEXT_PRESETS), name);
    assert.equal(Object.keys(preset).some(key => margins.includes(key)), false, name);
  }
  // Zotero's text is the whole of it: every text setting, at Zotero's value.
  let text = Object.keys(Layout.ORIGINAL).filter(key => !margins.includes(key) && key !== "size").sort();
  assert.deepEqual(Object.keys(Layout.TEXT_PRESETS.original).sort(), text);
  assert.deepEqual(Object.keys(Layout.TEXT_PRESETS.book).sort(), text);
  // What is advised keeps to the typeface and the lines: paragraphs and finishing touches stay as they were.
  assert.deepEqual(Object.keys(Layout.TEXT_PRESETS.recommended).sort(), ["align", "font", "hyphens", "leading"]);
  let advisedWith = Layout.normalize({ ...Layout.TEXT_PRESETS.recommended, paragraphs: "spaced", figures: "oldstyle" });
  assert.equal(Layout.presetOf(advisedWith, Layout.TEXT_PRESETS), "recommended");
  // Zotero's text with paragraphs changed is no longer Zotero's text.
  assert.equal(Layout.presetOf(Layout.normalize({ paragraphs: "spaced" }), Layout.TEXT_PRESETS), null);
  for (let [key, value] of Object.entries(Layout.TEXT_PRESETS.original)) assert.equal(Layout.ORIGINAL[key], value, key);
  // A page set as a book is: justified, words cut sparingly, paragraphs indented, every finishing touch.
  let printed = Layout.TEXT_PRESETS.book;
  assert.ok(Layout.fonts.bundled(printed.font));
  assert.ok(printed.leading >= 120 && printed.leading <= 145);
  assert.deepEqual([printed.align, printed.hyphens, printed.paragraphs], ["justify", "limited", "indented"]);
  for (let [key, value] of Object.entries(Layout.FINISH)) assert.equal(printed[key], value, key);
  // What is advised: a typeface that comes with the plugin, and a line spacing typographers would sign.
  let advised = Layout.TEXT_PRESETS.recommended;
  assert.ok(Layout.fonts.bundled(advised.font));
  assert.ok(advised.leading >= 120 && advised.leading <= 150);
  assert.equal(Layout.presetOf(Layout.normalize({ font: "Charter" }), Layout.TEXT_PRESETS), null);
});

test("a text preset is told by the settings a book can have of its own, when the others are set aside", () => {
  let told = settings => Layout.presetOf(Layout.normalize(settings), Layout.TEXT_PRESETS, Layout.COMMON);
  for (let [name, preset] of Object.entries(Layout.TEXT_PRESETS)) {
    // What the preset sets of a book's own settings is enough, whatever the five others are.
    assert.equal(told(Layout.own(preset)), name);
    assert.equal(told({ ...Layout.own(preset), hyphens: "normal", headings: "book", figures: "oldstyle", rhythm: "book", size: "natural" }), name);
    // Each still names something a book can have of its own: none would fit every book.
    assert.ok(Object.keys(Layout.own(preset)).length >= 3, name);
  }
  // Without the five set aside, the preset that sets a page as a book is set needs its finishing touches.
  assert.equal(Layout.presetOf(Layout.normalize(Layout.own(Layout.TEXT_PRESETS.book)), Layout.TEXT_PRESETS), null);
  // The three are told apart by what is left of them.
  assert.equal(told({ ...Layout.own(Layout.TEXT_PRESETS.book), paragraphs: "book" }), null);
  assert.equal(told({ ...Layout.own(Layout.TEXT_PRESETS.recommended), leading: 150 }), null);
  assert.equal(told({ paragraphs: "indented" }), null);
  // The presets of the margins are told as before: nothing is set aside for them.
  assert.equal(Layout.presetOf(Layout.normalize(Layout.PRESETS.wide), Layout.PRESETS, Layout.COMMON), "wide");
});

test("a line spacing of nothing leaves it to Zotero; any other is between 1 and 2", () => {
  assert.equal(Layout.normalize({ leading: 0 }).leading, 0);
  assert.equal(Layout.normalize({ leading: -20 }).leading, 0);
  assert.equal(Layout.normalize({ leading: 40 }).leading, 100);
  assert.equal(Layout.normalize({ leading: 500 }).leading, 200);
  assert.equal(Layout.normalize({ leading: 142 }).leading, 140);
  assert.equal(Layout.spacing(140), 1.4);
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
  let css = Layout.css({ side: 150, paragraphs: "indented", font: "bundled:literata", leading: 140, align: "justify", hyphens: "limited" });
  assert.ok(css.startsWith("@media screen {"));
  assert.ok(css.trimEnd().endsWith("}"));
  let lines = css.split("\n").filter(line => /^[^ }@].*\{/.test(line) && !line.startsWith(":root {") && !line.startsWith(":root[data-page-width"));
  assert.ok(lines.length >= 14);
  for (let line of lines) assert.match(line, /:not\(\.fixed-layout\)/, line);
});

test("margins that are Zotero's bring no layout rule, whatever the text settings", () => {
  for (let text of [{ font: "Charter" }, { leading: 140 }, { align: "start" }, { hyphens: "limited" }, { paragraphs: "spaced" }, Layout.TEXT_PRESETS.recommended]) {
    let css = Layout.css(text);
    assert.notEqual(css, "", JSON.stringify(text));
    assert.equal(/--zel-|overflow|column-|margin-inline|max-width/.test(css), false, JSON.stringify(text));
  }
});

test("and text settings that are Zotero's bring no text rule", () => {
  let css = Layout.css({ side: 150, width: 30 });
  assert.equal(/font-family|--content-line-height|text-align|hyphen/.test(css), false);
});

test("a typeface goes to the running text, not to code nor to headings that have their own", () => {
  let css = Layout.css({ font: "bundled:literata" });
  let rule = css.split("\n").find(line => line.includes("font-family"));
  assert.match(rule, /font-family: "ZotEpub Literata", "Literata", serif !important;/);
  // The text as a whole first: what the book gives no typeface inherits it, headings included.
  assert.ok(rule.startsWith(":root:root:root body:not(.fixed-layout) replaced-body, "));
  assert.match(rule, /:is\(p, \[role=paragraph\], li, /);
  // Text marked up the old way, and blocks that are no paragraphs by name, take it too; a heading never by name.
  let running = rule.match(/replaced-body :is\(([^)]*)\):not\(/)[1].split(", ");
  for (let name of ["div", "section", "font", "span", "sup", "td"]) assert.ok(running.includes(name), name);
  for (let name of ["h1", "h2", "h3", "h4", "h5", "h6", "pre", "code"]) assert.equal(running.includes(name), false, name);
  assert.match(rule, /:not\(:is\(h1, h2, h3, h4, h5, h6, \[role=heading\]\) \*, pre, pre \*, code, code \*, /);
  assert.match(Layout.css({ font: "Charter" }), /font-family: "Charter", serif !important;/);
  assert.match(Layout.css({ font: "Seravek" }), /font-family: "Seravek", sans-serif !important;/);
  // A typeface of unknown kind falls back on the one Zotero would have used.
  assert.match(Layout.css({ font: "Some Typeface" }), /font-family: "Some Typeface", var\(--content-font-family, "Georgia", serif\) !important;/);
});

test("a typeface name that could break out of its rule is not used at all", () => {
  for (let name of ['x"; } body { display: none', "a;b", "a{b}", "back\\slash", "x".repeat(200), "bundled:unknown", "url(x)"]) {
    assert.equal(Layout.normalize({ font: name }).font, name === "url(x)" ? "url(x)" : "", name);
  }
  // A line break in a name is only a space.
  assert.equal(Layout.normalize({ font: "new\nline" }).font, "new line");
  // Brackets are found in real names; inside quotes they are only letters.
  assert.match(Layout.css({ font: "url(x)" }), /font-family: "url\(x\)", /);
  assert.equal(Layout.css({ font: 'x"; } body { display: none' }), "");
});

test("the line spacing is a plain multiple of the text size, widened where Zotero widens it", () => {
  let css = Layout.css({ leading: 140 });
  assert.match(css, /replaced-body \{ --content-line-height: calc\(1\.4 \* var\(--content-line-height-compensation, 1\)\) !important; \}/);
  assert.match(Layout.css({ leading: 125 }), /calc\(1\.25 \* /);
});

test("an alignment is given to the text, less what the book centres, tables and figures", () => {
  for (let [setting, value] of [["start", "start"], ["justify", "justify"]]) {
    let css = Layout.css({ align: setting });
    let rule = css.split("\n").find(line => line.includes("text-align"));
    assert.match(rule, new RegExp(`text-align: ${value} !important;`));
    assert.ok(rule.includes(`:is(${Layout.ALIGNED}):not([${Layout.KEEP_ALIGN}], table *, figure *)`), rule);
    // The text as a whole too, unless it is the book's body rule that centres the page: its lines,
    // which are marked, would otherwise be left with the alignment chosen to inherit.
    assert.ok(rule.startsWith(`:root:root:root body:not(.fixed-layout) replaced-body:not([${Layout.KEEP_ALIGN}]), `), rule);
  }
  assert.equal(Layout.css({ align: "book" }), "");
});

test("justified text may be cut, but only where the reader allows cutting", () => {
  let justified = Layout.css({ align: "justify" });
  let rule = justified.split("\n").find(line => line.includes("hyphens: auto !important"));
  assert.ok(rule.startsWith(":root:root.hyphenate body:not(.fixed-layout) replaced-body "), rule);
  assert.equal(Layout.css({ align: "start" }).includes("hyphens: auto !important"), false);
});

test("the blocks a book uses as paragraphs may be cut as paragraphs are, and no louder", () => {
  for (let settings of [{ align: "start" }, { paragraphs: "spaced" }, { hyphens: "limited" }]) {
    let rule = Layout.css(settings).split("\n").find(line => line.includes("[data-zel-par] { hyphens: auto; }"));
    assert.ok(rule && rule.startsWith(":root.hyphenate body:not(.fixed-layout) replaced-body "), JSON.stringify(settings));
  }
  // Nothing of the kind for settings that leave paragraphs alone.
  assert.equal(Layout.css({ font: "Charter", leading: 140, side: 90 }).includes("data-zel-par"), false);
});

test("the page is looked at only for the settings that need it", () => {
  let needs = settings => Layout.needsMarks(Layout.normalize(settings));
  assert.equal(needs({}), false);
  assert.equal(needs({ leading: 140, side: 150, width: 30 }), false);
  assert.equal(needs({ align: "start" }), true);
  assert.equal(needs({ paragraphs: "indented" }), true);
  assert.equal(needs({ hyphens: "limited" }), true);
  // A typeface, for what the book sets in fixed-width type.
  assert.equal(needs({ font: "bundled:literata" }), true);
  // But a typeface alone does not make paragraphs of the blocks found.
  assert.equal(Layout.treatsBlocks(Layout.normalize({ font: "bundled:literata", leading: 140 })), false);
});

test("fixed-width type is known by its generic name, or by a first name known for it", () => {
  for (let family of ["monospace", '"Courier New", monospace', "Courier, serif", "Menlo", '"DejaVu Sans Mono", sans-serif', "'Source Code Pro Mono'", "Consolas, Arial"]) {
    assert.equal(Layout.fixedWidth(family), true, family);
  }
  for (let family of ["Georgia, serif", '"Times New Roman"', "Arial, Courier", "Monotype Corsiva", "", null, undefined]) {
    assert.equal(Layout.fixedWidth(family), false, String(family));
  }
});

test("what the book sets in fixed-width type by a class is spared, as code is", () => {
  let rule = Layout.css({ font: "Charter" }).split("\n").find(line => line.includes("font-family"));
  assert.match(rule, /math \*, \[data-zel-mono\], \[data-zel-mono\] \*\)/);
});

// A stand-in for a block of the page: its text, its parent, and whether it holds or sits in something.
const block = (text, parent, { holds = false, within = false } = {}) => ({
  textContent: text, parentNode: parent, querySelector: () => (holds ? {} : null), closest: () => (within ? {} : null)
});
const under = nodes => ({ querySelectorAll: () => nodes });

test("blocks of running prose are paragraphs in all but name", () => {
  let chapter = {};
  let prose = [block("x".repeat(300), chapter), block("— Oui.", chapter), block("y".repeat(40), chapter)];
  assert.deepEqual(Layout.paragraphs(under(prose)), prose);
  // One long block among many short ones is still prose, down to the share asked.
  let talk = [block("x".repeat(200), chapter), ...Array.from({ length: 5 }, () => block("— Non.", chapter))];
  assert.equal(Layout.paragraphs(under(talk)).length, 6);
  assert.deepEqual(Layout.paragraphs(null), []);
});

test("but the lines of a poem, empty blocks, and blocks that hold or sit in something else are not", () => {
  let chapter = {}, stanza = {};
  let verse = [block("La mer monte,", stanza), block("la mer descend,", stanza), block("et le phare compte.", stanza)];
  assert.deepEqual(Layout.paragraphs(under(verse)), []);
  let mixed = [block("x".repeat(300), chapter), block("   ", chapter), block("z".repeat(400), chapter, { holds: true }), block("z".repeat(400), chapter, { within: true }), ...verse];
  assert.deepEqual(Layout.paragraphs(under(mixed)), [mixed[0]]);
  // Too few long blocks among short ones: a list, a table of contents.
  let list = [block("x".repeat(200), chapter), ...Array.from({ length: 9 }, (_, index) => block("Chapitre " + index, chapter))];
  assert.deepEqual(Layout.paragraphs(under(list)), []);
});

test("limited hyphenation spares short words and the ends of words", () => {
  assert.match(Layout.css({ hyphens: "limited" }), /replaced-body \{ hyphenate-limit-chars: 6 3 3 !important; \}/);
  assert.equal(Layout.css({ hyphens: "normal" }), "");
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
  assert.equal(/text-indent|margin-block/.test(Layout.css({ side: 150 })), false);
  let spaced = Layout.css({ paragraphs: "spaced" });
  assert.match(spaced, /margin-block-end: 0\.75em !important; text-indent: 0 !important;/);
  let indented = Layout.css({ paragraphs: "indented" });
  assert.match(indented, /margin-block-end: 0 !important; text-indent: 1\.3em !important;/);
  assert.match(indented, /\+ :is\(p, \[role=paragraph\], \[data-zel-par\]\) \{ text-indent: 0 !important; \}/);
  // A line the book centres is not pushed off its place.
  assert.match(indented, /:is\(p, \[role=paragraph\], \[data-zel-par\]\):is\(\[data-zel-align\], \[data-zel-break\]\) \{ text-indent: 0 !important; \}/);
  // The blocks found to be paragraphs are spaced and indented with the others.
  assert.match(spaced, /:is\(p, \[role=paragraph\], \[data-zel-par\]\) \{ margin-block-end: 0\.75em !important;/);
});

test("a paragraph the book sets apart keeps the room above it, and takes no indent", () => {
  for (let choice of ["spaced", "indented"]) {
    let css = Layout.css({ paragraphs: choice });
    // The room above is taken away only where the book did not set the paragraph apart.
    assert.match(css, /replaced-body :is\(p, \[role=paragraph\], \[data-zel-par\]\):not\(\[data-zel-break\]\) \{ margin-block-start: 0 !important; \}/, choice);
    // And no rule takes it from every paragraph.
    assert.equal(/margin-block: /.test(css), false, choice);
  }
  // The room tells it apart: no indent besides.
  assert.match(Layout.css({ paragraphs: "indented" }), /\[data-zel-break\]\) \{ text-indent: 0 !important; \}/);
  assert.equal(Layout.BREAK_MARK, "data-zel-break");
});

test("paragraphs in a list, a table cell or a caption are not indented", () => {
  let indented = Layout.css({ paragraphs: "indented" });
  assert.match(indented, /replaced-body :is\(li, td, th, caption, figcaption\) :is\(p, \[role=paragraph\], \[data-zel-par\]\) \{ text-indent: 0 !important; \}/);
  // After the rule that indents, which it then outweighs.
  assert.ok(indented.indexOf(":is(li, td, th, caption, figcaption)") > indented.indexOf("text-indent: 1.3em"));
  assert.equal(Layout.css({ paragraphs: "spaced" }).includes(":is(li, td"), false);
});

test("the room above a paragraph sets it apart when it is clearly more than the others have", () => {
  let rooms = aboves => aboves.map(above => ({ above, size: 16 }));
  assert.deepEqual(Layout.setApart(rooms([0, 0, 32, 0, 4])), [false, false, true, false, false]);
  // Counted from what the paragraphs usually have, not from nothing.
  assert.deepEqual(Layout.setApart(rooms([16, 16, 16, 40, 16, 24])), [false, false, false, true, false, false]);
  // In the measure of its own text: three quarters of its size, at the least.
  assert.deepEqual(Layout.setApart([{ above: 0, size: 16 }, { above: 0, size: 16 }, { above: 12, size: 16 }, { above: 12, size: 32 }]), [false, false, true, false]);
  // A paragraph alone has nothing to be compared with; what cannot be measured is not set apart.
  assert.deepEqual(Layout.setApart(rooms([48])), [false]);
  assert.deepEqual(Layout.setApart([{ above: NaN, size: 16 }, { above: 0, size: 16 }, { above: 40, size: NaN }]), [false, false, false]);
  assert.deepEqual(Layout.setApart([]), []);
});

test("each finishing touch brings its own rules, and only when asked for", () => {
  assert.deepEqual(Object.keys(Layout.FINISH), ["headings", "figures", "rhythm"]);
  for (let [key, value] of Object.entries(Layout.FINISH)) {
    assert.equal(Layout.ORIGINAL[key], "book", key);
    assert.equal(Layout.normalize({ [key]: value })[key], value, key);
    assert.equal(Layout.normalize({ [key]: "anything" })[key], "book", key);
    assert.notEqual(Layout.css({ [key]: value }), "", key);
  }
  let plain = Layout.css({ side: 150, font: "Georgia", paragraphs: "spaced" });
  assert.equal(/text-wrap|font-variant-numeric|--zel-line|@property/.test(plain), false);
  // Headings: lines of like length, and no word cut.
  let headings = Layout.css({ headings: "balanced" });
  assert.match(headings, /replaced-body :is\(h1, h2, h3, h4, h5, h6, \[role=heading\]\) \{ text-wrap: balance !important; hyphens: manual !important; \}/);
  assert.equal(/font-variant-numeric|--zel-line/.test(headings), false);
  // Figures: among the small letters in the text, lined up in a table.
  let figures = Layout.css({ figures: "oldstyle" });
  assert.match(figures, /replaced-body \{ font-variant-numeric: oldstyle-nums !important; \}/);
  assert.match(figures, /replaced-body :is\(table, math\) \{ font-variant-numeric: lining-nums tabular-nums !important; \}/);
});

test("with the rhythm, every space between blocks is a whole number of lines", () => {
  let css = Layout.css({ rhythm: "lines" });
  // A page must be told that the height of a line is a length, and that outside any other rule.
  assert.match(css, /^@property --zel-line \{ syntax: "<length>"; inherits: true; initial-value: 24px; \}\n@media screen \{/);
  assert.match(css, /replaced-body \{ --zel-line: 1lh; \}/);
  assert.match(css, /:is\(blockquote, ul, ol, dl, pre, table, figure, hr\) \{ margin-block: var\(--zel-line\) !important; \}/);
  // A list within a list is part of it.
  assert.match(css, /:is\(ul, ol, dl\) :is\(ul, ol, dl\) \{ margin-block: 0 !important; \}/);
  // A heading within the text: two lines before, one after. One that opens its part keeps the book's room.
  assert.match(css, /\[role=heading\]\):not\(:first-child\) \{ margin-block: calc\(2 \* var\(--zel-line\)\) var\(--zel-line\) !important; \}/);
  // Spaced paragraphs are then one line apart, and no longer three quarters of a letter.
  let spaced = Layout.css({ rhythm: "lines", paragraphs: "spaced" });
  assert.match(spaced, /\[data-zel-par\]\) \{ margin-block-end: var\(--zel-line\) !important; text-indent: 0 !important; \}/);
  assert.equal(/0\.75em/.test(spaced), false);
  // Without it no rule starts outside the screen rules.
  assert.match(Layout.css({ paragraphs: "spaced" }), /^@media screen \{/);
  // Every rule is for a book whose text flows.
  for (let line of css.split("\n").filter(line => /replaced-body/.test(line))) assert.match(line, /body:not\(\.fixed-layout\)/, line);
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
    for (let name of Object.keys(Layout.TEXT_PRESETS)) assert.ok(Strings[language].textPresets[name] && Strings[language].textPresetTips[name], name);
    for (let name of Layout.ALIGNS) assert.ok(Strings[language].alignChoices[name] && Strings[language].alignTips[name], name);
    for (let name of Object.keys(Layout.FINISH)) assert.ok(Strings[language].finishChoices[name] && Strings[language].finishTips[name], name);
    assert.ok(Strings[language].fixedLayout && Strings[language].fixedMended.one);
    assert.match(Strings[language].fixedMended.many, /\{n\}/);
    for (let name of ["none", ...Layout.HYPHENS]) assert.ok(Strings[language].hyphenChoices[name] && Strings[language].hyphenTips[name], name);
    for (let key of ["side", "block", "gap", "width", "font", "leading", "align", "hyphens", "paragraphs", "size", "scope"]) assert.ok(Strings[language][key], key);
    // The names of the lines of the popup, the button that shows the sliders of the margins, and the way to Zotero's settings.
    for (let key of ["preset", "margins", "custom", "customTip", "coloursLabel", "more", "moreTip", "presetOwn", "finish"]) assert.ok(Strings[language][key], key);
    for (let key of ["noPane", "noLink"]) assert.ok(Strings[language][key].includes("{what}"), key);
    for (let name of Layout.SIZES) assert.ok(Strings[language].sizeChoices[name] && Strings[language].sizeTips[name], name);
    for (let name of ["all", "book"]) assert.ok(Strings[language].scopes[name] && Strings[language].scopeTips[name], name);
    for (let entry of Layout.fonts.BUNDLED) assert.ok(Strings[language].fontNotes[entry.id], entry.id);
    for (let key of ["fontFailed", "fontAbsent", "fontCopy"]) assert.ok(Strings[language][key].includes("{name}"), key);
    assert.ok(Strings[language].pixels.includes("{n}") && Strings[language].characters.includes("{n}"));
  }
});

test("the page of Zotero's settings names words that both languages have, and a control for each setting chosen once", () => {
  let markup = fs.readFileSync(path.join(root, "pane.xhtml"), "utf8").replace(/<!--[\s\S]*?-->/g, "");
  let named = [...markup.matchAll(/data-zel-(?:text|tip)="([^"]+)"/g)].map(match => match[1]);
  assert.ok(named.length >= 20, String(named.length));
  for (let language of ["en", "fr"]) {
    for (let words of named) {
      let found = words.split(".").reduce((inner, key) => inner?.[key], Strings[language]);
      assert.equal(typeof found, "string", `${language}: ${words}`);
      assert.ok(found.length > 2, `${language}: ${words}`);
    }
    // One line of explanation for each setting.
    for (let key of ["intro", "sizeHelp", "hyphensHelp", "repairTitle", "repair", "repairHelp"]) assert.ok(Strings[language].pane[key].length > 10, key);
  }
  // The settings that are the same for every book, and the repair: each has its control, and no other setting has one.
  let settings = [...markup.matchAll(/data-zel-setting="([^"]+)"/g)].map(match => match[1]);
  assert.deepEqual(settings, ["size", "hyphenation", "headings", "figures", "rhythm", "repair"]);
  // The choices offered are those the settings can take.
  let values = [...markup.matchAll(/<radio value="([^"]+)"/g)].map(match => match[1]);
  assert.deepEqual(values, [...Layout.SIZES, "none", ...Layout.HYPHENS]);
  // The page is known by the name its script waits for.
  let script = fs.readFileSync(path.join(root, "pane.js"), "utf8");
  assert.match(markup, /<vbox id="zotepub-pane">/);
  assert.match(script, /event\.target\?\.id === "zotepub-pane"/);
});

test("a typeface chosen is drawn with small letters of one height, unless each is to keep its own size", () => {
  let adjust = settings => Layout.css(settings).split("\n").filter(line => line.includes("font-size-adjust"));
  assert.deepEqual(adjust({ font: "bundled:eb-garamond" }), [":root:root:root body:not(.fixed-layout) replaced-body { font-size-adjust: 0.5 !important; }"]);
  assert.deepEqual(adjust({ font: "Charter", size: "even" }).length, 1);
  assert.deepEqual(adjust({ font: "bundled:eb-garamond", size: "natural" }), []);
  // Nothing of the kind while no typeface is chosen: the book is then as Zotero shows it.
  assert.deepEqual(adjust({ leading: 140, size: "even" }), []);
  assert.equal(Layout.css({ size: "natural" }), "");
  assert.equal(Layout.css({ size: "even" }), "");
  // What cannot be read is the default.
  assert.equal(Layout.normalize({ size: "huge" }).size, "even");
  assert.equal(Layout.normalize({ size: "natural" }).size, "natural");
  assert.ok(Layout.EVEN_X_HEIGHT > 0.4 && Layout.EVEN_X_HEIGHT < 0.6);
});

test("the package holds every file the plugin loads", () => {
  let build = fs.readFileSync(path.join(root, "scripts", "build.py"), "utf8");
  let bootstrap = fs.readFileSync(path.join(root, "bootstrap.js"), "utf8");
  let loaded = [...bootstrap.matchAll(/"([a-z]+\.js)"/g)].map(match => match[1]);
  assert.deepEqual(loaded, ["strings.js", "fonts.js", "layout.js", "books.js", "files.js", "colours.js", "plugin.js"]);
  // And the two that Zotero loads for its settings window, which plugin.js names to it.
  let plugin = fs.readFileSync(path.join(root, "plugin.js"), "utf8");
  let pane = plugin.match(/static PANE = \{ src: "([a-z]+\.xhtml)", script: "([a-z]+\.js)" \};/);
  assert.deepEqual(pane?.slice(1), ["pane.xhtml", "pane.js"]);
  for (let file of [...loaded, ...pane.slice(1), "bootstrap.js", "prefs.js", "manifest.json"]) {
    assert.ok(build.includes(`"${file}"`), file);
    assert.ok(fs.existsSync(path.join(root, file)), file);
  }
  let manifest = JSON.parse(fs.readFileSync(path.join(root, "manifest.json"), "utf8"));
  assert.match(manifest.version, /^\d+\.\d+\.\d+$/);
  assert.equal(manifest.applications.zotero.id, "epub-layout@local.zotero.plugins");
});

test("the plugin has an icon, in the two sizes Zotero asks for", () => {
  let manifest = JSON.parse(fs.readFileSync(path.join(root, "manifest.json"), "utf8"));
  let build = fs.readFileSync(path.join(root, "scripts", "build.py"), "utf8");
  assert.deepEqual(manifest.icons, { 48: "icons/icon-48.png", 96: "icons/icon-96.png" });
  for (let [size, file] of Object.entries(manifest.icons)) {
    assert.ok(build.includes(`"${file}"`), file);
    // A PNG file says its width and height right after its signature.
    let bytes = fs.readFileSync(path.join(root, file));
    assert.equal(bytes.subarray(1, 4).toString("latin1"), "PNG", file);
    assert.deepEqual([bytes.readUInt32BE(16), bytes.readUInt32BE(20)], [Number(size), Number(size)], file);
  }
  // The drawing they are made from, which the README shows.
  let drawing = fs.readFileSync(path.join(root, "icons", "icon.svg"), "utf8");
  assert.match(drawing, /^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg" viewBox="0 0 96 96"/);
  assert.equal(/<script|href=|url\((?!#)/.test(drawing), false, "the drawing stands alone");
});

test("the README says of centred paragraphs what the rules do", () => {
  let readme = fs.readFileSync(path.join(root, "README.md"), "utf8");
  // The rules spare a centred paragraph the indent: the README must not say the contrary.
  assert.match(Layout.css({ paragraphs: "indented" }), /\[data-zel-align\][^{]*\{ text-indent: 0 !important; \}/);
  assert.equal(/centré reçoit lui aussi le retrait/.test(readme), false);
});

test("the build script checks before it writes, and stops with words of its own", () => {
  let build = fs.readFileSync(path.join(root, "scripts", "build.py"), "utf8");
  // No check that Python leaves out when it is asked to run faster.
  assert.equal(/^\s*assert\b/m.test(build), false);
  // Every text is read and written as UTF-8, whatever the computer's own way.
  let texts = build.match(/\b(?:read_text|write_text)\([^\n]*/g);
  assert.ok(texts.length >= 4);
  for (let call of texts) assert.match(call, /encoding="utf-8"/, call);
  // The fonts are checked before the package is opened for writing.
  let body = build.slice(build.indexOf("def build("));
  let checked = body.indexOf("check_fonts()"), written = body.indexOf('zipfile.ZipFile(target, "w")');
  assert.ok(checked > 0 && written > 0 && checked < written);
});
