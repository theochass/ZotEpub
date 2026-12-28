/* SPDX-License-Identifier: AGPL-3.0-or-later */
// What the layout settings are, and the style rules they become in the page
// of an EPUB. Nothing here touches Zotero, so that it can be tested alone.
//
// plugin.js stores the settings, puts the rules of css() in the page of
// each book, and marks in that page what the rules need marked (see
// KEEP_ALIGN, PARAGRAPH_MARK and MONO_MARK). fonts.js says what a typeface
// setting can be. prefs.js repeats the values of ORIGINAL, and strings.js
// has words for every choice named here.
//
// The rules are written against the page as Zotero's reader builds it: the
// names of its classes, of its elements and of its variables are the
// reader's own, not something it promises to keep. They are pointed out in
// marginRules() and textRules(). A rule whose names the reader no longer
// uses simply applies to nothing.
var EpubLayout = {
  // The values Zotero's reader is built with. With exactly these, the plugin
  // adds nothing to the page.
  // side and block: the margins beside the text, and above and below it;
  // gap: the space between two columns; width: the longest a line may be;
  // font: the typeface; leading: the line spacing; then how the text is
  // aligned, how words are cut, how paragraphs are told apart, how a
  // typeface is sized, and the three finishing touches.
  ORIGINAL: Object.freeze({
    side: 40, block: 40, gap: 60, width: 0,
    font: "", leading: 0, align: "book", hyphens: "normal", paragraphs: "book", size: "even",
    headings: "book", figures: "book", rhythm: "book"
  }),

  // [least, most, step]. Margins and the gap are in pixels. The width of a
  // line is in multiples of the text size, so that it follows the zoom; 0
  // leaves the width to Zotero. The line spacing is in hundredths of the
  // text size, because a stored setting is a whole number; 0 leaves it to
  // Zotero.
  LIMITS: Object.freeze({
    side: Object.freeze([0, 400, 10]),
    block: Object.freeze([0, 200, 10]),
    gap: Object.freeze([20, 300, 10]),
    width: Object.freeze([20, 50, 2]),
    leading: Object.freeze([100, 200, 5])
  }),

  // Which of the numbers above can be 0, for "as Zotero has it".
  OPTIONAL: Object.freeze(["width", "leading"]),

  // The settings that are the same for every book: how words are cut, how a
  // typeface is sized, and the three finishing touches. They are chosen
  // once, in Zotero's settings window, and a book that has settings of its
  // own takes these five from the others. All the other settings are those
  // one changes while reading, and a book can have its own of each.
  COMMON: Object.freeze(["hyphens", "size", "headings", "figures", "rhythm"]),

  // What each choice can be. "book" leaves the matter to the book, and to
  // Zotero where the book says nothing. Words not cut at all is not among
  // the ways to cut them: that is a setting of Zotero's own, which plugin.js
  // shows beside these two.
  ALIGNS: Object.freeze(["book", "start", "justify"]),
  HYPHENS: Object.freeze(["normal", "limited"]),
  PARAGRAPHS: Object.freeze(["book", "spaced", "indented"]),
  // How large a typeface chosen is drawn: every one with small letters of
  // the same height, or each as its designer sized it.
  SIZES: Object.freeze(["even", "natural"]),
  // The finishing touches, each as the book has it or as a compositor would
  // set it: the lines of a heading of like length; figures that sit among
  // the small letters; and every space between two blocks a whole number of
  // lines. They follow "The Proportional Web" (O. Wickström), which sets a
  // web page as a book is set.
  HEADINGS: Object.freeze(["book", "balanced"]),
  FIGURES: Object.freeze(["book", "oldstyle"]),
  RHYTHMS: Object.freeze(["book", "lines"]),
  // The value each of them has once it is asked for.
  FINISH: Object.freeze({ headings: "balanced", figures: "oldstyle", rhythm: "lines" }),

  // The height of the small letters that "even" gives every typeface, as a
  // share of the text size. Typefaces differ much in this: at the same text
  // size a Garamond has letters a fifth smaller than Literata. One half is
  // about what Literata, Atkinson Hyperlegible and Georgia have of themselves.
  EVEN_X_HEIGHT: 0.5,

  // Margins at one click. "original" is also how marginRules() knows that
  // the margins are Zotero's, and writes nothing for them.
  PRESETS: Object.freeze({
    original: Object.freeze({ side: 40, block: 40, gap: 60, width: 0 }),
    airy: Object.freeze({ side: 90, block: 60, gap: 90, width: 34 }),
    wide: Object.freeze({ side: 150, block: 80, gap: 120, width: 30 })
  }),

  // The text at one click. "original" is the text as Zotero shows it.
  // "recommended" follows what typographers advise for long reading on a
  // screen: a typeface drawn for it, a line spacing of 1.4, and words cut
  // neither often nor into stubs; it leaves alone how the book separates its
  // paragraphs. "book" sets the text as a printed book is set: justified,
  // with words cut sparingly, paragraphs told apart by an indent and no
  // space, lines a little closer, and the three finishing touches.
  // A preset names only the settings it changes: the others are left as
  // they were, and are not looked at to tell whether the preset is in effect.
  // Chosen for one book alone, a preset sets what a book can have of its
  // own, and leaves the COMMON settings to all books.
  TEXT_PRESETS: Object.freeze({
    original: Object.freeze({
      font: "", leading: 0, align: "book", hyphens: "normal", paragraphs: "book", headings: "book", figures: "book", rhythm: "book"
    }),
    recommended: Object.freeze({ font: "bundled:literata", leading: 140, align: "book", hyphens: "limited" }),
    book: Object.freeze({
      font: "bundled:literata", leading: 135, align: "justify", hyphens: "limited", paragraphs: "indented",
      headings: "balanced", figures: "oldstyle", rhythm: "lines"
    })
  }),

  // What marks, in the page, a paragraph that the book centres or sets to
  // the right: the choice of alignment leaves those alone. And the elements
  // that can carry the mark, which are those the choice applies to. The
  // text of a part of the book as a whole carries it too, when it is the
  // book's rule for the body of the page that centres it.
  KEEP_ALIGN: "data-zel-align",
  ALIGNED: "p, [role=paragraph], li, dd, div, blockquote",

  // Many books do not write their paragraphs as paragraphs, but as plain
  // blocks holding text. The plugin marks those in the page, so that what is
  // chosen for paragraphs, and the cutting of words, reaches them too. These
  // are the blocks that can be such a paragraph, and what they must not hold.
  // The marks are attributes with no value, put in the page and taken away
  // by plugin.js; nothing but the rules below reads them.
  PARAGRAPH_MARK: "data-zel-par",
  PARAGRAPH_LIKE: "div, section, article",
  BLOCKS: "p, div, ul, ol, dl, table, h1, h2, h3, h4, h5, h6, blockquote, section, article, aside, figure, pre, hr, header, footer, nav, form, address",
  // What a book sets in fixed-width type by a class of its own, as it does a
  // dispatch or a listing, is marked too: a typeface chosen leaves it alone,
  // as it does code. These are the elements that can say so.
  MONO_MARK: "data-zel-mono",
  MONO_CANDIDATES: "[class], [style], font[face]",
  // A paragraph that the book sets apart from the one before, by more room
  // above it than the others have, is marked as well: what is chosen for
  // paragraphs leaves it that room. The room counts when it is larger than
  // the usual one by this share of the paragraph's text size.
  BREAK_MARK: "data-zel-break",
  BREAK_ROOM: 0.75,

  // Prose is told from the lines of a poem, of a table of contents or of a
  // title page by its length: among blocks side by side, at least this share
  // must hold at least this many characters.
  PROSE_LENGTH: 160,
  PROSE_SHARE: 0.15,

  // A word is not cut when it has fewer than six letters, nor closer than
  // three letters to either of its ends.
  HYPHEN_LIMIT: "6 3 3",

  // The one rule put inside the layer where the reader draws highlights. It
  // does nothing by itself: the cut it names exists only while the rules of
  // css() are in the page, and the book is read page by page.
  // .annotation-container is the reader's name for what holds the
  // highlights in that layer: under another name, they would no longer be
  // cut at the edge of the page, and could show in a wide margin.
  OVERLAY_CSS: ".annotation-container { clip-path: var(--zel-clip, none); }",

  // Letters and spaces that fit in a line one text size wide, on average, in
  // the reader's default typeface. Measured on French prose; a guide, no more.
  CHARACTERS_PER_UNIT: 2.2,

  // Settings that can be trusted, whatever was stored or typed.
  // raw: settings by name, some of them, all of them, or anything at all.
  // Returns a new object with every setting: a number is brought within its
  // limits and onto its step, a choice that is not among those offered
  // becomes Zotero's, and so does whatever is missing.
  normalize(raw) {
    let source = raw && typeof raw === "object" ? raw : {};
    // A number: Zotero's value when it is no number; 0 when it may be 0 and
    // is not above it; the nearest step within the limits otherwise.
    let number = (key) => {
      let [least, most, step] = this.LIMITS[key];
      let value = Number(source[key]);
      if (!Number.isFinite(value)) return this.ORIGINAL[key];
      if (this.OPTIONAL.includes(key) && value <= 0) return 0;
      return Math.min(most, Math.max(least, Math.round(value / step) * step));
    };
    // One of the choices offered, or Zotero's.
    let one = (key, among) => among.includes(source[key]) ? source[key] : this.ORIGINAL[key];
    return {
      side: number("side"),
      block: number("block"),
      gap: number("gap"),
      width: number("width"),
      font: this.fonts.clean(source.font),
      leading: number("leading"),
      align: one("align", this.ALIGNS),
      hyphens: one("hyphens", this.HYPHENS),
      paragraphs: one("paragraphs", this.PARAGRAPHS),
      size: one("size", this.SIZES),
      headings: one("headings", this.HEADINGS),
      figures: one("figures", this.FIGURES),
      rhythm: one("rhythm", this.RHYTHMS)
    };
  },

  // Whether these settings are Zotero's own, so that nothing is to be added
  // to the page. settings: as normalize() gives them.
  // How typefaces are sized changes nothing while none is chosen.
  isOriginal(settings) {
    return Object.keys(this.ORIGINAL).every(key => key === "size" || settings[key] === this.ORIGINAL[key]);
  },

  // Whether these settings treat as paragraphs the blocks a book uses in
  // their place: those that change how paragraphs look or are cut.
  treatsBlocks(settings) {
    return settings.align !== "book" || settings.paragraphs !== "book" || settings.hyphens === "limited";
  },

  // Whether these settings need the page looked at, section by section: for
  // what the book centres, for the blocks it uses as paragraphs, and for
  // what it sets in fixed-width type.
  needsMarks(settings) {
    return this.treatsBlocks(settings) || !!settings.font;
  },

  // Whether a value of font-family, as the page computes it, asks for
  // fixed-width type: by the generic name, or by a first name known for it.
  // family: a list of names with commas between them, quoted or not.
  fixedWidth(family) {
    let names = String(family || "").split(",").map(name => name.trim().replace(/^["']|["']$/g, "").toLowerCase());
    if (names.includes("monospace")) return true;
    return /\b(courier|mono|monaco|menlo|consolas|typewriter)\b|mono$/.test(names[0] || "");
  },

  // The blocks under a node that are paragraphs in all but name: each holds
  // text and no other block, no line break and no picture, and stands among
  // blocks of running prose. Asks of the nodes only what any page gives.
  // root: the element that holds one section of the book, or nothing.
  // Returns the blocks found, as a list of nodes; nothing is changed in the
  // page.
  paragraphs(root) {
    if (!root) return [];
    // What a block must not hold to be a paragraph, and what it must not be
    // inside of: a paragraph by name, a heading, a list, a table or a figure
    // have their own ways.
    let inside = this.BLOCKS + ", br, img, svg, video, audio, iframe, object, canvas";
    let apart = "p, [role=paragraph], h1, h2, h3, h4, h5, h6, [role=heading], li, dt, dd, table, figure, pre, nav, header, footer, aside";
    // The blocks that could be paragraphs, with their length, gathered by
    // the element they sit in: side by side, they are judged together.
    let groups = new Map();
    for (let node of root.querySelectorAll(this.PARAGRAPH_LIKE)) {
      if (node.querySelector(inside) || node.closest(apart)) continue;
      let length = String(node.textContent || "").trim().length;
      if (!length) continue;
      let group = groups.get(node.parentNode);
      if (!group) groups.set(node.parentNode, group = []);
      group.push({ node, length });
    }
    // A group with enough long blocks is prose, and all its blocks are
    // paragraphs, the short ones too: a line of dialogue among others.
    let found = [];
    for (let group of groups.values()) {
      let long = group.filter(one => one.length >= this.PROSE_LENGTH).length;
      if (long && long >= group.length * this.PROSE_SHARE) found.push(...group.map(one => one.node));
    }
    return found;
  },

  // Which paragraphs the book sets apart from the one before by the room
  // it gives above them: a change of scene, a signature, a new start.
  // rooms: for each paragraph of one part of the book, in their order,
  // { above, size }: the room above it and the size of its text, both in
  // pixels. Returns true or false for each, in the same order. The room is
  // compared with what the paragraphs of that part usually have, which is
  // what half of them have at the most: a book that spaces all its
  // paragraphs sets none apart by that. A paragraph alone has nothing to be
  // compared with, and one that could not be measured is not set apart.
  setApart(rooms) {
    let known = rooms.map(one => one.above).filter(above => Number.isFinite(above)).sort((a, b) => a - b);
    let usual = known.length ? known[Math.floor((known.length - 1) / 2)] : 0;
    return rooms.map(one => Number.isFinite(one.above) && Number.isFinite(one.size) && one.size > 0 && one.above - usual >= this.BREAK_ROOM * one.size);
  },

  // Of some settings, those a book can have of its own: all but the COMMON
  // ones. settings: by name, all of them or a few. Returns a new object.
  own(settings) {
    return Object.fromEntries(Object.entries(settings).filter(([key]) => !this.COMMON.includes(key)));
  },

  // And the others: of some settings, those that every book shares.
  shared(settings) {
    return Object.fromEntries(Object.entries(settings).filter(([key]) => this.COMMON.includes(key)));
  },

  // The settings in effect for a book that has settings of its own: its
  // own, and the COMMON ones of all books.
  // own: what the book has of its own, as own() gives it. all: the settings
  // every book shares, as normalize() gives them. Returns every setting, in
  // the order of normalize(). Whatever the book holds for a COMMON setting
  // is passed over, and what it lacks is taken from the others.
  combine(own, all) {
    return Object.fromEntries(Object.keys(all).map(key => [key, this.COMMON.includes(key) || !(key in own) ? all[key] : own[key]]));
  },

  // The name of the preset whose values these are, if any: among those for
  // the margins, or those given.
  // Only the settings a preset names are compared, less those of skip; the
  // first preset that fits is the one named. Null when none fits. skip is
  // for the text presets: which of them is in use is told by the settings a
  // book can have of its own, without the COMMON ones.
  presetOf(settings, presets = this.PRESETS, skip = []) {
    for (let [name, preset] of Object.entries(presets)) {
      if (Object.keys(preset).every(key => skip.includes(key) || settings[key] === preset[key])) return name;
    }
    return null;
  },

  // The line spacing as it is said: 140 is 1.4 times the size of the text.
  spacing(leading) {
    return leading / 100;
  },

  // About how many characters a line of that width holds, to the nearest
  // five. width: in multiples of the text size, as the setting counts it.
  characters(width) {
    return Math.round(width * this.CHARACTERS_PER_UNIT / 5) * 5;
  },

  // The rules for these settings: empty for Zotero's own values, so that the
  // reader is then left exactly as it is.
  // raw: settings as they come; they are made trustworthy here. Returns the
  // text of a style sheet. Its rules are for the screen only: a page sent
  // to a printer is left to Zotero.
  css(raw) {
    let settings = this.normalize(raw);
    if (this.isOriginal(settings)) return "";
    let rules = [...this.marginRules(settings), ...this.textRules(settings)];
    // The height of a line of the running text, as a length that every part
    // of the book can count in: a page must be told that it is a length.
    let line = settings.rhythm === "lines" ? `@property --zel-line { syntax: "<length>"; inherits: true; initial-value: 24px; }\n` : "";
    return `${line}@media screen {\n${rules.join("\n")}\n}\n`;
  },

  // The margins, the gap and the width of the lines. Nothing when they are
  // Zotero's: a reader who only chose a typeface keeps Zotero's own layout.
  // settings: as normalize() gives them. Returns a list of rules.
  //
  // What these rules take from Zotero's reader, and would lose with it:
  // - on the body of the page, the class flow-mode-paginated or
  //   flow-mode-scrolled for the way the book is read, and fixed-layout for
  //   a book laid out by its publisher, which no rule here touches;
  // - under the body, the element .sections that holds the text, with the
  //   class spread-mode-none for one column or spread-mode-odd for two, and
  //   in it one .section-container for each part of the book, whose text
  //   sits in an element named replaced-body;
  // - on the root, data-page-width for Zotero's own choice of a page width;
  // - the variables --block-margin, the margin above and below the text,
  //   and --media-max-width, the room a picture may take.
  // The lengths 650px and 800px below are Zotero's too: the page widths it
  // calls narrow and normal. Were Zotero to change them, a single column
  // with no line width chosen here would keep the old ones.
  marginRules(settings) {
    if (this.presetOf(settings) === "original") return [];
    // The root is named three times over so that these rules outweigh the
    // reader's own, however precisely the reader names what it styles.
    let paged = ":root:root:root body.flow-mode-paginated:not(.fixed-layout)";
    let scrolled = ":root:root:root body.flow-mode-scrolled:not(.fixed-layout)";
    let rules = [
      // A margin never takes more than a share of the window, so that some
      // text is left in a small one. Whole pixels throughout: the reader
      // turns pages by the width it measures, and a fraction lost at each
      // page would add up.
      `:root {
  --zel-side: round(down, min(${settings.side}px, 25vw), 1px);
  --zel-block: round(down, min(${settings.block}px, 25vh), 1px);
  --zel-gap: round(down, min(${settings.gap}px, 15vw), 1px);${settings.width ? `\n  --zel-max: ${settings.width}rem;` : ""}
}`,
      // The width Zotero's own setting gives a single column.
      `:root[data-page-width=narrow] { --zel-page: 650px; }
:root[data-page-width=normal] { --zel-page: 800px; }
:root[data-page-width=full] { --zel-page: 100000px; }`,
      // Zotero hides the neighbouring pages by keeping the gap between columns
      // wider than the margin. Here either can be the wider one, so the text
      // is cut at the edge of the page instead. For the cut to be the page's
      // and not the window's, the window must have its own.
      //
      // Highlights are drawn on a layer of their own, out of reach of these
      // rules: --zel-clip is the cut that OVERLAY_CSS gives that layer. It
      // starts only where a neighbouring page could show, so that what Zotero
      // draws in the margin beside the text stays.
      `:root:root:has(> body.flow-mode-paginated:not(.fixed-layout)) { overflow: hidden !important; }`,
      `${paged} {
  --block-margin: var(--zel-block) !important;
  --zel-inline: var(--zel-side);
  --zel-between: 9999px;
  --zel-cut: max(0px, var(--zel-inline) - var(--zel-between) + 4px);
  --zel-clip: rect(0px calc(100vw - var(--zel-cut)) 100vh var(--zel-cut));
  margin-inline: var(--zel-inline) !important;
  overflow: clip !important;
}`,
      // A page narrower than the room left by the margins is centred: the
      // margins grow to meet it.
      `${paged}:has(> .sections.spread-mode-none) {
  --zel-inline: round(up, max(var(--zel-side), calc((100vw - var(--zel-max, var(--zel-page, 800px))) / 2)), 1px);
}`,
      `${paged}:has(> .sections.spread-mode-odd) {
  --zel-inline: round(up, max(var(--zel-side), calc((100vw - 2 * var(--zel-max, 100000px) - var(--zel-gap)) / 2)), 1px);
  --zel-between: var(--zel-gap);
}`,
      `${paged} > .sections.spread-mode-none {
  max-width: none;
  max-inline-size: none;
  column-gap: 9999px;
  column-width: calc(100vw - 2 * var(--zel-inline));
  --media-max-width: calc(100vw - 2 * var(--zel-inline));
}`,
      `${paged} > .sections.spread-mode-odd {
  max-width: none;
  max-inline-size: none;
  column-gap: var(--zel-gap);
  column-width: auto;
  column-count: 2;
  --media-max-width: calc((100vw - 2 * var(--zel-inline) - var(--zel-gap)) / 2);
}`,
      // A book that scrolls has no neighbouring pages to hide: only the
      // margins beside the text, and pictures that stay within them.
      `${scrolled} > .sections { margin-inline: var(--zel-side); }`,
      `${scrolled} replaced-body :is(img, svg, audio, video) { max-inline-size: min(100vw - 2 * var(--zel-side), 100%) !important; }`
    ];
    // Read page by page, the longest line is seen to by the margins above.
    // In a book that scrolls, each part of it is given the width instead.
    if (settings.width) {
      rules.push(`${scrolled} > .sections > .section-container { max-inline-size: round(down, var(--zel-max), 1px); }`);
    }
    return rules;
  },

  // The typeface, the line spacing, the alignment, the cutting of words and
  // the paragraphs.
  // settings: as normalize() gives them. Returns a list of rules, empty
  // when the text is as Zotero shows it.
  //
  // What these rules take from Zotero's reader, and would lose with it:
  // - replaced-body, the element the reader puts in place of the body of
  //   each part of the book, and the class fixed-layout on the page's body;
  // - the class hyphenate on the root, there while Zotero lets words be cut;
  // - the variables --content-line-height, which the reader's own rules
  //   read for the line spacing of every element,
  //   --content-line-height-compensation, by which it widens that spacing
  //   for some scripts, and --content-font-family, its own typeface (the
  //   last is named in fonts.js).
  textRules(settings) {
    // The text of a book whose text flows; and the same, named so as to
    // outweigh the rules of the reader and of the book.
    let book = "body:not(.fixed-layout) replaced-body";
    let text = ":root:root:root " + book;
    let headings = ":is(h1, h2, h3, h4, h5, h6, [role=heading])";
    // A paragraph, as the book writes it or as the plugin found it.
    let paragraph = `:is(p, [role=paragraph], [${this.PARAGRAPH_MARK}])`;
    let found = `[${this.PARAGRAPH_MARK}]`;
    let rules = [];
    if (settings.font) {
      // The running text takes the typeface, and so does what inherits it.
      // A heading the book gives a typeface of its own keeps it, and code
      // stays in its fixed-width type.
      let running = ":is(p, [role=paragraph], li, dt, dd, div, section, article, aside, main, blockquote, center, address, td, th, caption, figcaption,"
        + " a, i, em, cite, q, b, strong, small, big, span, font, u, s, ins, del, mark, abbr, dfn, sub, sup, label)";
      let spared = `:not(${headings} *, pre, pre *, code, code *, kbd, samp, tt, math *, [${this.MONO_MARK}], [${this.MONO_MARK}] *)`;
      rules.push(`${text}, ${text} ${running}${spared} { font-family: ${this.fonts.stack(settings.font)} !important; }`);
      // Drawn so that its small letters have the same height whatever the
      // typeface: choosing another does not make the text look smaller or
      // larger. The spacing of the lines, counted from the text size, stays.
      if (settings.size === "even") rules.push(`${text} { font-size-adjust: ${this.EVEN_X_HEIGHT} !important; }`);
    }
    if (settings.leading) {
      // Zotero gives every element the line spacing this names. Its own
      // value depends on the typeface; this one is the plain multiple of the
      // text size that typographers speak of, still widened for the scripts
      // Zotero widens it for.
      rules.push(`${text} { --content-line-height: calc(${this.spacing(settings.leading)} * var(--content-line-height-compensation, 1)) !important; }`);
    }
    if (settings.align !== "book") {
      let value = settings.align === "justify" ? "justify" : "start";
      // What the book centres or sets to the right carries a mark, put
      // there by the plugin, and is left as the book has it. Tables and
      // figures too. The text as a whole takes the alignment as well, for
      // what is not written in a block of its own; unless it carries the
      // mark itself, which says that the book centres the page from its
      // rule for the body: the lines of such a page are spared by their
      // mark, and must not then inherit the alignment chosen.
      let aligned = `:is(${this.ALIGNED}):not([${this.KEEP_ALIGN}], table *, figure *)`;
      rules.push(`${text}:not([${this.KEEP_ALIGN}]), ${text} ${aligned} { text-align: ${value} !important; }`);
      // Justified lines need words that can be cut, or the spaces between
      // them grow: where the reader allows cutting, the book cannot refuse it.
      if (value === "justify") rules.push(`:root:root.hyphenate ${book} ${aligned} { hyphens: auto !important; }`);
    }
    if (settings.hyphens === "limited") {
      // Set on the text as a whole, and handed down to whatever is cut.
      rules.push(`${text} { hyphenate-limit-chars: ${this.HYPHEN_LIMIT} !important; }`);
    }
    if (this.treatsBlocks(settings)) {
      // Zotero lets words be cut in paragraphs written as such. The blocks a
      // book uses in their place get the same, with the same weight: where
      // the reader allows cutting, and unless the book says otherwise.
      rules.push(`:root.hyphenate ${book} ${found} { hyphens: auto; }`);
    }
    if (settings.headings === "balanced") {
      // The lines of a heading are given like lengths, so that no word is
      // left alone on the last one; and no word of a heading is cut.
      rules.push(`${text} ${headings} { text-wrap: balance !important; hyphens: manual !important; }`);
    }
    if (settings.figures === "oldstyle") {
      // Figures with the shapes of small letters, where the typeface has
      // them. In a table they keep one height and one width, to line up.
      rules.push(`${text} { font-variant-numeric: oldstyle-nums !important; }`);
      rules.push(`${text} :is(table, math) { font-variant-numeric: lining-nums tabular-nums !important; }`);
    }
    let lines = settings.rhythm === "lines";
    if (lines) {
      // One line of the running text. Around what stands apart from it, a
      // quotation, a list, a table, a figure, a rule, there is one line; a
      // heading within the text has two before it and one after. A heading
      // that opens its part of the book keeps the room the book gives it.
      rules.push(`${text} { --zel-line: 1lh; }`);
      rules.push(`${text} :is(blockquote, ul, ol, dl, pre, table, figure, hr) { margin-block: var(--zel-line) !important; }`);
      rules.push(`${text} :is(ul, ol, dl) :is(ul, ol, dl) { margin-block: 0 !important; }`);
      rules.push(`${text} ${headings}:not(:first-child) { margin-block: calc(2 * var(--zel-line)) var(--zel-line) !important; }`);
    }
    // Paragraphs are told apart by a space or by an indent, never both: each
    // choice takes away what the other gives, and what the book gave. All
    // but the room above a paragraph that the book sets apart from the one
    // before, which carries a mark: the room below a paragraph and the room
    // above it are therefore set by two rules.
    let joined = `${paragraph}:not([${this.BREAK_MARK}])`;
    if (settings.paragraphs === "spaced") {
      rules.push(`${text} ${paragraph} { margin-block-end: ${lines ? "var(--zel-line)" : "0.75em"} !important; text-indent: 0 !important; }`);
      rules.push(`${text} ${joined} { margin-block-start: 0 !important; }`);
    }
    else if (settings.paragraphs === "indented") {
      rules.push(`${text} ${paragraph} { margin-block-end: 0 !important; text-indent: 1.3em !important; }`);
      rules.push(`${text} ${joined} { margin-block-start: 0 !important; }`);
      // A line the book centres, or sets to the right, would be pushed off
      // its place; and a paragraph set apart by the room above it needs no
      // indent to be told from the one before.
      rules.push(`${text} ${paragraph}:is([${this.KEEP_ALIGN}], [${this.BREAK_MARK}]) { text-indent: 0 !important; }`);
      // No indent either for the paragraph that follows a heading, a rule,
      // a quotation or a figure: nothing there needs telling apart.
      rules.push(`${text} :is(h1, h2, h3, h4, h5, h6, [role=heading], hr, blockquote, figure) + ${paragraph} { text-indent: 0 !important; }`);
      // Nor inside an entry of a list, a cell of a table or a caption: what
      // is written there is no running prose, and an indent would only
      // push its first line out of line with the rest.
      rules.push(`${text} :is(li, td, th, caption, figcaption) ${paragraph} { text-indent: 0 !important; }`);
    }
    return rules;
  }
};

// The typefaces a setting can name. In Zotero, fonts.js was loaded before
// this file and its object is found by its name; under Node, for the tests,
// it is asked for. plugin.js reaches the typefaces through here as well.
EpubLayout.fonts = typeof EpubLayoutFonts !== "undefined" ? EpubLayoutFonts : require("./fonts.js");

// Under Node, for the tests: in Zotero the object is found by its name.
if (typeof module !== "undefined") module.exports = EpubLayout;
