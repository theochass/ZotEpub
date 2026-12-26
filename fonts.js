/* SPDX-License-Identifier: AGPL-3.0-or-later */
// The typefaces offered for reading: those that come with the plugin, and
// those worth offering when the computer has them. Nothing here touches
// Zotero, so that it can be tested alone.
//
// The font files themselves are not under the licence of this code: each
// family keeps its own, in its folder under fonts/. That is the SIL Open
// Font License, except for Luciole (Creative Commons Attribution).
var EpubLayoutFonts = {
  // How a setting names a typeface that comes with the plugin.
  MARK: "bundled:",

  // The name the page knows such a typeface by. It differs from the
  // typeface's own name, so that a copy installed on the computer, perhaps
  // in another version, is never taken for it.
  ALIAS: "ZotEpub ",

  // The kinds typefaces are sorted into, in the order they are offered:
  // with serifs, without, and drawn for readers who find ordinary type hard
  // to make out.
  KINDS: Object.freeze(["serif", "sans", "legible"]),

  // The typefaces that come with the plugin, each kind in the order it is
  // offered. A file holds one style: every weight of it where two weights
  // are given, one weight otherwise.
  BUNDLED: Object.freeze([
    ["literata", "Literata", "serif", "serif", [["Literata-Roman.woff2", "normal", "200 900"], ["Literata-Italic.woff2", "italic", "200 900"]]],
    ["source-serif-4", "Source Serif 4", "serif", "serif", [["SourceSerif4-Roman.woff2", "normal", "200 900"], ["SourceSerif4-Italic.woff2", "italic", "200 900"]]],
    ["merriweather", "Merriweather", "serif", "serif", [
      ["Merriweather-Regular.woff2", "normal", "400"], ["Merriweather-Italic.woff2", "italic", "400"],
      ["Merriweather-Bold.woff2", "normal", "700"], ["Merriweather-BoldItalic.woff2", "italic", "700"]]],
    ["libre-baskerville", "Libre Baskerville", "serif", "serif", [["LibreBaskerville-Roman.woff2", "normal", "400 700"], ["LibreBaskerville-Italic.woff2", "italic", "400 700"]]],
    ["crimson-pro", "Crimson Pro", "serif", "serif", [["CrimsonPro-Roman.woff2", "normal", "200 900"], ["CrimsonPro-Italic.woff2", "italic", "200 900"]]],
    ["eb-garamond", "EB Garamond", "serif", "serif", [["EBGaramond-Roman.woff2", "normal", "400 800"], ["EBGaramond-Italic.woff2", "italic", "400 800"]]],
    ["bitter", "Bitter", "serif", "serif", [["Bitter-Roman.ttf", "normal", "100 900"], ["Bitter-Italic.ttf", "italic", "100 900"]]],
    ["source-sans-3", "Source Sans 3", "sans", "sans-serif", [["SourceSans3-Roman.woff2", "normal", "200 900"], ["SourceSans3-Italic.woff2", "italic", "200 900"]]],
    ["atkinson-hyperlegible-next", "Atkinson Hyperlegible Next", "legible", "sans-serif", [
      ["AtkinsonHyperlegibleNext-Roman.woff2", "normal", "200 800"], ["AtkinsonHyperlegibleNext-Italic.woff2", "italic", "200 800"]]],
    ["luciole", "Luciole", "legible", "sans-serif", [
      ["Luciole-Regular.woff2", "normal", "400"], ["Luciole-Italic.woff2", "italic", "400"],
      ["Luciole-Bold.woff2", "normal", "700"], ["Luciole-BoldItalic.woff2", "italic", "700"]]],
    // Lexend has no italic: emphasis is the upright, slanted by the page.
    ["lexend", "Lexend", "legible", "sans-serif", [["Lexend-Regular.woff2", "normal", "400"], ["Lexend-Bold.woff2", "normal", "700"]]]
  ].map(([id, name, kind, generic, files]) => Object.freeze({
    id, name, kind, generic,
    files: Object.freeze(files.map(([file, style, weight]) => Object.freeze({ path: `fonts/${id}/${file}`, style, weight })))
  }))),

  // Typefaces that suit long reading on a screen and that the computer may
  // have. Within a kind, the first ones found are the ones offered: the
  // order is a ranking. Those a reader installs on purpose come first, then
  // those macOS, Windows or the usual Linux systems bring.
  SYSTEM: Object.freeze({
    serif: Object.freeze([
      "Bookerly", "IBM Plex Serif", "Charis", "Charis SIL", "Vollkorn", "Newsreader", "Lora", "Spectral", "Alegreya", "Faustina",
      "PT Serif", "Gentium Book", "Gentium Book Plus", "Gentium Plus", "Libertinus Serif", "Crimson Text", "Cormorant Garamond", "Roboto Serif",
      "Charter", "Iowan Old Style", "Athelas", "New York", "Sitka Text", "Palatino", "Palatino Linotype",
      "Georgia", "Constantia", "Cambria", "Baskerville", "Hoefler Text", "Noto Serif", "DejaVu Serif", "Liberation Serif", "Times New Roman"
    ]),
    sans: Object.freeze([
      "IBM Plex Sans", "Source Sans Pro", "Fira Sans", "Libre Franklin", "Merriweather Sans", "PT Sans", "Inter", "Public Sans", "Lato",
      "Seravek", "Avenir Next", "Avenir", "Segoe UI", "Optima", "Verdana", "Calibri", "Helvetica Neue",
      "Noto Sans", "Cantarell", "Ubuntu", "DejaVu Sans", "Liberation Sans", "Open Sans", "Arial"
    ]),
    legible: Object.freeze(["Atkinson Hyperlegible", "Luciole", "Andika", "OpenDyslexic", "Accessible DfA", "AccessibleDfA", "iA Writer Duospace"])
  }),

  // How many of each kind are offered at most; the others are a search away.
  OFFERED: Object.freeze({ serif: 10, sans: 6, legible: 5 }),

  // The typeface of the plugin that a setting names, if it names one.
  bundled(value) {
    if (typeof value !== "string" || !value.startsWith(this.MARK)) return null;
    let id = value.slice(this.MARK.length);
    return this.BUNDLED.find(entry => entry.id === id) || null;
  },

  // A setting that can be trusted, whatever was stored or typed: a name ends
  // up inside a style rule. Empty for no typeface of our own.
  clean(value) {
    if (typeof value !== "string") return "";
    if (value.startsWith(this.MARK)) return this.bundled(value) ? value : "";
    let name = value.normalize("NFC").replace(/\s+/g, " ").trim();
    // Letters, digits and the few signs found in the names of typefaces.
    if (!name || name.length > 80 || !/^[\p{L}\p{N} ._'()&+-]+$/u.test(name)) return "";
    return name;
  },

  // The name to show for a setting.
  label(value) {
    return this.bundled(value)?.name || this.clean(value);
  },

  // The name the page knows the typeface by.
  family(value) {
    let entry = this.bundled(value);
    return entry ? this.ALIAS + entry.name : this.clean(value);
  },

  // serif or sans-serif when it is known, to stand in for missing characters.
  generic(value) {
    let entry = this.bundled(value);
    if (entry) return entry.generic;
    let name = this.fold(this.clean(value));
    if (!name) return "";
    for (let [kind, names] of Object.entries(this.SYSTEM)) {
      if (names.some(known => this.fold(known) === name)) return kind === "serif" ? "serif" : "sans-serif";
    }
    return "";
  },

  // The value of font-family for a setting; empty when there is none. One
  // of the plugin's typefaces is followed by its own name: should the page
  // not take the plugin's copy, one installed on the computer still serves.
  // A character the typeface lacks is drawn in a typeface of the same kind,
  // or, when the kind is not known, in the one Zotero would have used.
  stack(value) {
    let family = this.family(value);
    if (!family) return "";
    let entry = this.bundled(value);
    let names = entry ? [family, entry.name] : [family];
    // clean() lets through neither quotes nor backslashes: a name can be quoted as it is.
    return names.map(name => '"' + name + '"').join(", ") + ", " + (this.generic(value) || 'var(--content-font-family, "Georgia", serif)');
  },

  // Whether the computer has a family of that name, among those it lists.
  has(installed, name) {
    let wanted = this.fold(name);
    return !!wanted && (installed || []).some(other => this.fold(other) === wanted);
  },

  // Names compared without regard to case or accents.
  fold(text) {
    return String(text ?? "").normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().trim();
  },

  // The plugin's typefaces of one kind, as settings.
  ofKind(kind) {
    return this.BUNDLED.filter(entry => entry.kind === kind).map(entry => this.MARK + entry.id);
  },

  // What to offer from the start, given the families the computer has:
  // the plugin's own, then the best of the computer's, kind by kind.
  offered(installed) {
    let have = new Map();
    for (let name of installed || []) have.set(this.fold(name), name);
    let ours = new Set(this.BUNDLED.map(entry => this.fold(entry.name)));
    let computer = [];
    for (let [kind, names] of Object.entries(this.SYSTEM)) {
      let found = names.map(name => have.get(this.fold(name))).filter(name => name && !ours.has(this.fold(name)));
      // Palatino and Palatino Linotype, Charis and Charis SIL: one is enough.
      let kept = [];
      for (let name of found) {
        if (!kept.some(other => this.fold(name).startsWith(this.fold(other)) || this.fold(other).startsWith(this.fold(name)))) kept.push(name);
      }
      computer.push(...kept.slice(0, this.OFFERED[kind]));
    }
    return {
      bundled: this.BUNDLED.map(entry => this.MARK + entry.id),
      computer: computer.filter(name => this.clean(name) === name)
    };
  },

  // The typefaces whose name holds the text typed, as settings: the
  // plugin's own first, then the installed families, those that start with
  // the text before the others, then by name.
  search(installed, query, limit = 40) {
    let wanted = this.fold(query);
    if (!wanted) return [];
    let ours = this.BUNDLED.filter(entry => this.fold(entry.name).includes(wanted));
    let taken = new Set(ours.map(entry => this.fold(entry.name)));
    let found = [];
    for (let name of installed || []) {
      if (this.clean(name) !== name || taken.has(this.fold(name))) continue;
      let at = this.fold(name).indexOf(wanted);
      if (at >= 0) found.push([at === 0 ? 0 : 1, name]);
    }
    found.sort((a, b) => a[0] - b[0] || a[1].localeCompare(b[1]));
    return [...ours.map(entry => this.MARK + entry.id), ...found.map(pair => pair[1])].slice(0, limit);
  }
};

if (typeof module !== "undefined") module.exports = EpubLayoutFonts;
