/* SPDX-License-Identifier: AGPL-3.0-or-later */
// Brings the layout settings to Zotero's reader: their style rules go into
// the page of each open EPUB, and their controls into the reader's own
// appearance popup, for the settings one changes while reading, and into a
// page of Zotero's settings window, for those chosen once (pane.xhtml).
//
// This is the only file that touches Zotero. One object of this class runs
// at a time, made by bootstrap.js, which hands it what the other files
// define: the settings and their rules (layout.js), the typefaces
// (fonts.js), the settings of single books (books.js), the typefaces a book
// declares in its pages (files.js), the pairs of colours (colours.js) and
// the words (strings.js).
//
// How a reader is followed. Zotero tells plugins when the toolbar of a
// reader is drawn. From then on the plugin keeps what it knows of that
// reader in a "state", and brings the reader up to date (sync) whenever a
// setting changes, whenever the reader's own page changes, and a few times
// a second while something is still on its way (watch).
//
// Three kinds of page are spoken of below. The reader's own page (state.win,
// state.doc) holds the toolbar and the popup. Inside it, each view of the
// book, one or two when the view is split, has a page of its own that holds
// the text of the book. The plugin's own code runs outside both, with
// Zotero's rights: a function or an object that it hands to the reader's
// own code must first be made the page's (exportFunction, cloneInto), or
// the page could not use it.
//
// What depends on Zotero. That toolbar event, and the means to add a page to
// the settings window, are what Zotero offers plugins here. Everything else
// is reached by names the reader has for its
// own use, which a version of Zotero may change without a word: the fields
// that start with an underscore, the classes and ids of its pages, a few of
// its preferences. Each is pointed out where it is used, with what becomes
// of the plugin without it.
var EpubLayoutPlugin = class {
  // What starts the name of every stored setting, after the
  // "extensions.zotero." that Zotero adds: see prefs.js.
  static PREF = "epubLayout.";
  // The layout settings, by the name each is stored under: those of
  // ORIGINAL in layout.js.
  static KEYS = ["side", "block", "gap", "width", "font", "leading", "align", "hyphens", "paragraphs", "size", "headings", "figures", "rhythm"];
  // Whether a page is given the typefaces of its book that the reader does not find.
  static REPAIR = "repair";
  // Where the books that have settings of their own are kept.
  static BOOKS = "books";
  // Whether the sliders of the margins are shown in the popup, under their
  // presets.
  static CUSTOM = "customMargins";
  // The plugin's page of Zotero's settings window: its markup, and the few
  // lines that Zotero runs beside it, which hand the page to pane().
  static PANE = { src: "pane.xhtml", script: "pane.js" };
  // The name of the plugin, as the popup and Zotero's settings show it.
  static NAME = "ZotEpub";
  // Zotero's own settings for the theme its reader uses, by day and by night.
  // Each holds the name of a theme. Under other names, a pair of colours
  // chosen here would be written where Zotero does not look, and no swatch
  // would show as the one in use.
  static THEMES = { light: "reader.lightTheme", dark: "reader.darkTheme" };
  // Zotero's own setting for cutting words, shown here beside the others.
  // Under another name, "Off" would cut nothing off, and would never show
  // as the choice in use.
  static HYPHENATE = "reader.ebookHyphenate";
  // What the plugin puts in a page is found again by these names: its rules
  // in the page of a book, and the one rule in the layer of highlights
  // there; its controls in the reader's popup; and the look of the controls
  // in the reader's own page.
  static STYLE_ID = "epub-layout-style";
  static GROUP_ID = "epub-layout-group";
  static UI_STYLE_ID = "epub-layout-ui";
  // On a section of the book that has been looked at: what it centres, and
  // the blocks it uses as paragraphs, are marked.
  static MARKED = "data-zel-marked";
  // How often one of the plugin's typefaces is offered to a page before the
  // page is left without it, and how long the page is given to take a file.
  static FONT_TRIES = 3;
  static FONT_WAIT = 8000;
  // How long a typeface of a book that could not be made waits for its
  // second and last try.
  static MEND_AGAIN = 1500;
  // How many looks one round of watch() takes, 50 milliseconds apart: some
  // twenty seconds, after which what is still not there is no longer
  // waited for.
  static LOOKS = 400;
  // How often the same error may come from a reader before the reader is
  // left alone.
  static ERRORS = 3;
  // The first bytes of the font files a page can be given.
  // In order: "wOF2" and "wOFF", the two packed kinds; then the three ways
  // a file that is not packed starts, 0x00010000, "OTTO" and "true".
  static FONT_SIGNATURES = [0x774F4632, 0x774F4646, 0x00010000, 0x4F54544F, 0x74727565];

  // The look of the controls, in the reader's own colours.
  // The variables (--fill-…, --material-…, --color-accent, --accent-blue,
  // --accent-orange, --width-focus-border, --color-focus-search) are those
  // of Zotero's reader; where the look would suffer much without one, a
  // plain value stands behind it. The controls are laid out on a grid of
  // two columns: the names of the lines on the left, in a column as wide as
  // the longest of them, and what they name on the right. The first and the
  // last rules reach into the reader's own popup, by names the reader has
  // for itself: .group, the part of the popup that ours is, with the line
  // the reader draws above each (::before); .appearance-popup,
  // .reflowable-appearance, .row, #line-height and #use-original-font.
  // Without them the controls work all the same: Zotero's two settings are
  // no longer dimmed, and a tall popup no longer scrolls.
  static UI_CSS = `
#epub-layout-group { display: grid; grid-template-columns: max-content minmax(0, 1fr); align-items: center; gap: 12px 10px; }
#epub-layout-group::before { grid-column: 1 / -1; }
#epub-layout-group .hidden { visibility: hidden; }
#epub-layout-group [hidden] { display: none !important; }
#epub-layout-group .zel-body { display: contents; }
/* A line: its name in the first column, what it names in the second, and under them whatever is as wide as both. */
#epub-layout-group .zel-line { grid-column: 1 / -1; display: grid; grid-template-columns: subgrid; align-items: center; row-gap: 6px; }
#epub-layout-group .zel-line > label { min-width: 0; }
#epub-layout-group .zel-title { font-weight: 600; }
#epub-layout-group .zel-notice { grid-column: 1 / -1; margin: 0; color: var(--fill-secondary); font-size: 12px; line-height: 1.4; }
/* A row of buttons of which one is in use, as the reader's own. Each is as wide as the others where its words allow. */
#epub-layout-group .zel-choice { display: flex; min-width: 0; height: 22px; padding: 1px; border-radius: 6px; background: var(--fill-quinary);
  box-shadow: 0 0 2px 0 rgba(0, 0, 0, .05) inset, 0 0 4px 0 rgba(0, 0, 0, .05) inset; }
#epub-layout-group .zel-choice button { flex: 1 1 0; min-width: max-content; height: 20px; padding: 0 5px; border: .5px solid transparent; border-radius: 6px;
  background: unset; box-shadow: none; color: var(--fill-primary); font: inherit; text-align: center; white-space: nowrap; }
#epub-layout-group .zel-choice button.active { background: var(--material-button, #fff); border-color: var(--fill-senary, rgba(0, 0, 0, .02));
  box-shadow: 0 .5px 2.5px rgba(0, 0, 0, .3), 0 0 0 .5px rgba(0, 0, 0, .05); }
#epub-layout-group .zel-choice button:focus-visible { box-shadow: 0 0 0 var(--width-focus-border) var(--color-focus-search); }
/* The typeface: its button, and under the line what the button opens. */
#epub-layout-group .zel-font-button { display: flex; align-items: center; justify-content: space-between; gap: 6px; width: 100%; min-width: 0; height: 24px; padding: 0 7px;
  border: var(--material-border-quarternary, .5px solid rgba(0, 0, 0, .1)); border-radius: 6px; background: var(--material-button, #fff); box-shadow: none;
  color: var(--fill-primary); font: inherit; text-align: start; }
#epub-layout-group .zel-font-button:focus-visible { box-shadow: 0 0 0 var(--width-focus-border) var(--color-focus-search); }
#epub-layout-group .zel-font-button .name { flex: 1; min-width: 0; font-size: 14px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
#epub-layout-group .zel-font-button .mark { flex: none; color: var(--fill-secondary); font-size: 9px; transition: transform .1s; }
#epub-layout-group .zel-font-button[aria-expanded=true] .mark { transform: rotate(180deg); }
#epub-layout-group .zel-font-note { grid-column: 1 / -1; margin: 0; color: var(--accent-orange, #c4601d); font-size: 11px; line-height: 1.35; }
#epub-layout-group .zel-font-note.info { color: var(--fill-secondary); }
#epub-layout-group .zel-font-panel { grid-column: 1 / -1; display: flex; flex-direction: column; gap: 4px; }
#epub-layout-group .zel-font-list { display: flex; flex-direction: column; max-height: 264px; padding: 2px; overflow-y: auto; border-radius: 6px; background: var(--fill-quinary); }
#epub-layout-group .zel-font-heading { flex: none; padding: 6px 8px 2px; color: var(--fill-secondary); font-size: 11px; }
#epub-layout-group .zel-font-option { flex: none; height: 26px; padding: 0 8px; border: 0; border-radius: 4px; background: none; box-shadow: none;
  color: var(--fill-primary); font-size: 15px; text-align: start; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
#epub-layout-group .zel-font-option.default { font: inherit; }
#epub-layout-group .zel-font-option:hover { background: var(--fill-quinary); }
#epub-layout-group .zel-font-option[aria-selected=true] { background: var(--color-accent, #4072e5); color: #fff; }
#epub-layout-group .zel-font-option:focus-visible { box-shadow: 0 0 0 var(--width-focus-border) var(--color-focus-search) inset; }
/* The sliders: the one of the line spacing on its line, those of the margins each under its name. */
#epub-layout-group .zel-row input[type=range] { width: 100%; min-width: 0; margin: 0; }
#epub-layout-group .zel-row input[type=range]:focus-visible { box-shadow: 0 0 0 var(--width-focus-border) var(--color-focus-search); }
#epub-layout-group .zel-row .value { text-align: end; font-variant-numeric: tabular-nums; -moz-user-select: none; user-select: none; }
#epub-layout-group .zel-row.off label, #epub-layout-group .zel-row.off .value { color: var(--fill-tertiary); }
#epub-layout-group .zel-slide { display: flex; align-items: center; gap: 6px; min-width: 0; }
#epub-layout-group .zel-slide input[type=range] { flex: 1; }
#epub-layout-group .zel-slide .value { flex: none; min-width: 3.3em; }
#epub-layout-group .zel-slide .zel-reset { flex: none; width: 20px; height: 20px; padding: 0; }
/* What is put away under the presets of the margins, and the small button that shows it. Each slider has its name above it, and beside it
   room for its value: the same room for the four, as wide as the longest value, so that the sliders end one under the other. */
#epub-layout-group .zel-more { grid-column: 2; justify-self: start; display: flex; align-items: center; gap: 4px; height: 16px; padding: 0 3px; border-radius: 4px;
  color: var(--fill-secondary); font-size: 12px; }
#epub-layout-group .zel-more:focus-visible { box-shadow: 0 0 0 var(--width-focus-border) var(--color-focus-search); }
#epub-layout-group .zel-more .mark { font-size: 8px; transform: rotate(-90deg); transition: transform .1s; }
[dir=rtl] #epub-layout-group .zel-more .mark { transform: rotate(90deg); }
#epub-layout-group .zel-more[aria-expanded=true] .mark { transform: none; }
#epub-layout-group .zel-rows { grid-column: 1 / -1; display: flex; flex-direction: column; gap: 10px; padding: 9px 10px 10px; border-radius: 6px; background: var(--fill-quinary); }
#epub-layout-group .zel-rows .zel-row { display: grid; grid-template-columns: 1fr 6em; align-items: center; gap: 4px 8px; }
#epub-layout-group .zel-rows .zel-row label { grid-column: span 2; }
/* The pairs of colours, each a small sample of itself. */
#epub-layout-group .zel-swatches { display: flex; gap: 6px; min-width: 0; }
#epub-layout-group .zel-swatch { flex: 1 1 0; min-width: 0; height: 22px; border: 1px solid rgba(128, 128, 128, .35); border-radius: 5px;
  font-family: Georgia, serif; font-size: 12px; line-height: 1; text-align: center; }
#epub-layout-group .zel-swatch.active { outline: 2px solid var(--color-accent, #4072e5); outline-offset: 1px; }
#epub-layout-group .zel-swatch:focus-visible { box-shadow: 0 0 0 var(--width-focus-border) var(--color-focus-search); }
/* The way to Zotero's settings window, at the foot. */
#epub-layout-group .zel-link { grid-column: 1 / -1; justify-self: end; padding: 0 3px; border-radius: 4px; color: var(--accent-blue, var(--color-accent, #4072e5)); font-size: 12px; }
#epub-layout-group .zel-link:hover { text-decoration: underline; }
#epub-layout-group .zel-link:focus-visible { box-shadow: 0 0 0 var(--width-focus-border) var(--color-focus-search); }
/* A setting of Zotero's that one of these replaces is dimmed while it has no effect. */
.appearance-popup:has(#epub-layout-group[data-leading]) .reflowable-appearance .row:has(#line-height),
.appearance-popup:has(#epub-layout-group[data-font]) .reflowable-appearance > :has(#use-original-font) { opacity: .4; }
/* With these rows the popup can be taller than a small window: let it scroll. */
.appearance-popup:has(> #epub-layout-group) { max-height: calc(100% - 48px); box-sizing: border-box; overflow-y: auto; }
.appearance-popup:has(> #epub-layout-group) > * { flex-shrink: 0; }
`;

  // Everything the plugin works with is handed to it: Zotero, and the two
  // objects of the platform it runs on (Components, ChromeUtils); the name
  // the manifest gives the plugin, and the address of its files, ending
  // with a slash; and the objects that the other files define. Nothing is
  // read, and nothing is asked of Zotero, before start().
  constructor({ Zotero, Components, ChromeUtils, pluginID, rootURI, layout, books, files, colours, strings }) {
    this.Zotero = Zotero;
    this.Components = Components;
    this.ChromeUtils = ChromeUtils;
    // The platform's tools for working with the objects of a page.
    this.Cu = Components?.utils;
    this.pluginID = pluginID;
    this.rootURI = rootURI;
    this.layout = layout;
    this.bookStore = books;
    this.bookFiles = files;
    this.colours = colours;
    // Whether books are given back the typefaces the reader does not find.
    this.mending = true;
    this.fonts = layout.fonts;
    // Zotero's language, for the words and for the way numbers are written;
    // the words are English for a language the plugin does not speak.
    this.locale = String(Zotero.locale || "en");
    this.text = strings[this.locale.slice(0, 2).toLowerCase()] || strings.en;
    this.states = new Map();   // the window of a reader -> what is kept about it
    this.files = new Map();    // a file of the plugin -> its bytes, once asked for
    this.families = null;      // the typefaces the computer has, once asked for
    this.familiesAt = 0;       // when they were last asked for
    this.running = false;      // between start() and stop()
    this.saving = false;       // while the plugin itself writes settings
    this.settings = layout.normalize(layout.ORIGINAL);   // what every book shares
    this.books = new Map();    // a book -> the settings it has of its own
    this.composed = new Map(); // settings -> the rules they make, once made
    this.custom = false;       // whether the sliders of the margins are shown
    this.paneID = null;        // Zotero's name for the plugin's page of its settings
    this.panes = new Set();    // the settings pages that are open, each by its outermost element
    this.unsaved = null;       // the reader whose slider gave values not yet stored
    this.pairing = null;       // the pair of colours being put to use, while it is
    this.said = new Set();     // what was said once in the log, for every reader
  }

  // What this Zotero lacks that the plugin is built on.
  // Returns names, for the log; an empty list when nothing is lacking. Only
  // what nothing can be done without is asked for: the event that tells of
  // a reader, the pause that every wait is made of, and the means to hand a
  // function or an object to a page and to know a page that was closed.
  // Without one of them the plugin would run by half, and fail at every
  // step. Everything else is looked for where it is used: what a reader
  // lacks is said for that reader, see tell().
  missing() {
    let lacking = [];
    if (typeof this.Zotero.Reader?.registerEventListener !== "function") lacking.push("Zotero.Reader.registerEventListener");
    if (typeof this.Zotero.Promise?.delay !== "function") lacking.push("Zotero.Promise.delay");
    for (let name of ["exportFunction", "cloneInto", "isDeadWrapper"]) {
      if (typeof this.Cu?.[name] !== "function") lacking.push("Components.utils." + name);
    }
    return lacking;
  }

  // Start: read what is stored, ask to be told of readers and of settings
  // changed elsewhere, and see to the readers that are open already. Called
  // once by bootstrap.js, when Zotero starts the plugin.
  start() {
    let { Zotero } = this;
    this.running = true;
    this.read();
    // Anything but a plain "false" leaves the repair on.
    this.mending = Zotero.Prefs.get(this.constructor.PREF + this.constructor.REPAIR) !== false;
    this.custom = Zotero.Prefs.get(this.constructor.PREF + this.constructor.CUSTOM) === true;
    // The toolbar of a reader is drawn when it opens, and again each time
    // its state changes: the sign that there is something to look at.
    // The event carries the reader. Given the plugin's name, Zotero drops
    // the listener by itself should the plugin go without doing so.
    this.onToolbar = event => {
      this.strange(event?.reader);
      this.attach(event?.reader);
    };
    Zotero.Reader.registerEventListener("renderToolbar", this.onToolbar, this.pluginID);
    // A setting stored anew, by whatever hand. What Zotero gives back for
    // each is kept, to stop listening in stop().
    this.prefObservers = [...this.constructor.KEYS, this.constructor.BOOKS].map(key =>
      Zotero.Prefs.registerObserver(this.constructor.PREF + key, () => this.onPrefChange()));
    // Zotero applies its own setting itself: only the controls have to follow.
    this.prefObservers.push(Zotero.Prefs.registerObserver(this.constructor.HYPHENATE, () => this.running && this.applyAll()));
    // A theme chosen, here or in Zotero's own row: the controls show which.
    for (let name of Object.values(this.constructor.THEMES)) {
      this.prefObservers.push(Zotero.Prefs.registerObserver(name, () => this.running && this.applyAll()));
    }
    // The repair switched on or off, in Zotero's settings or in the
    // configuration editor: the books that are open get their typefaces, or
    // lose them, at once.
    this.prefObservers.push(Zotero.Prefs.registerObserver(this.constructor.PREF + this.constructor.REPAIR, () => {
      this.mending = Zotero.Prefs.get(this.constructor.PREF + this.constructor.REPAIR) !== false;
      if (this.running) this.applyAll();
    }));
    // The sliders of the margins shown or put away elsewhere than here.
    this.prefObservers.push(Zotero.Prefs.registerObserver(this.constructor.PREF + this.constructor.CUSTOM, () => {
      let custom = Zotero.Prefs.get(this.constructor.PREF + this.constructor.CUSTOM) === true;
      if (custom === this.custom) return;
      this.custom = custom;
      if (this.running) this.applyAll();
    }));
    this.register();
    // The readers open already, when the plugin is installed or switched on
    // while Zotero runs. _readers is a list Zotero keeps for itself: without
    // it, such a reader is only seen when its toolbar is next drawn.
    for (let reader of Zotero.Reader._readers || []) this.attach(reader);
  }

  // Stop, and leave nothing behind in the readers that are open: no rule,
  // no mark, no typeface, no control. Called by bootstrap.js when the plugin
  // is switched off, updated or removed. What is stored stays.
  stop() {
    let { Zotero } = this;
    // From here on the rounds of watch() end by themselves, and dress()
    // takes the rules away where it gave them.
    this.running = false;
    Zotero.Reader.unregisterEventListener?.("renderToolbar", this.onToolbar);
    for (let symbol of this.prefObservers || []) Zotero.Prefs.unregisterObserver(symbol);
    this.prefObservers = [];
    // The page of Zotero's settings is taken away by Zotero itself; those
    // that are open are no longer kept up to date.
    this.panes.clear();
    this.paneID = null;
    // Leave every open book as Zotero lays it out: with the plugin no longer
    // running, a page is given no rules.
    for (let state of this.states.values()) {
      // A reader that cannot be tidied must not keep the others from being so.
      try {
        let gone = this.closed(state);
        this.forget(state);
        if (gone) continue;
        // With the plugin stopped, dress() takes the rules away.
        for (let view of this.views(state)) {
          this.dress(state, view);
          this.unmark(view);
        }
        // The plugin's typefaces, in the pages of the book and in the
        // reader's own, where the controls showed their names in them.
        for (let page of state.typefaces.keys()) this.dropTypefaces(page);
        this.unmend(state);
        state.doc?.getElementById(this.constructor.GROUP_ID)?.remove();
        state.doc?.getElementById(this.constructor.UI_STYLE_ID)?.remove();
      }
      catch (error) {
        Zotero.logError(error);
      }
    }
    this.states.clear();
  }

  // ---- Settings ----

  // Read what is stored: the settings every book shares into this.settings,
  // and those that books have of their own into this.books. Whatever cannot
  // be trusted becomes Zotero's own value.
  read() {
    let { Zotero } = this;
    let raw = {};
    for (let key of this.constructor.KEYS) raw[key] = Zotero.Prefs.get(this.constructor.PREF + key);
    this.settings = this.layout.normalize(raw);
    this.books = this.kept(Zotero.Prefs.get(this.constructor.PREF + this.constructor.BOOKS));
  }

  // The books that a stored line holds, each with the settings a book can
  // have of its own, made trustworthy.
  // text: the line, as books.js writes it. A line written by an earlier
  // version holds every setting for each book: those that are now the same
  // for all books (COMMON in layout.js) are left out, and count for nothing.
  kept(text) {
    let { layout } = this;
    return this.bookStore.parse(text, entry => layout.own(layout.normalize(entry)));
  }

  // The rules that settings make: with the typeface chosen, and without it
  // for a page that cannot have it. Made once for each set of values.
  // settings: as layout.normalize() gives them. Returns { css, plain }, two
  // texts of style rules; both are empty for Zotero's own values.
  rules(settings) {
    let key = JSON.stringify(settings);
    let made = this.composed.get(key);
    if (!made) {
      // A slider being dragged asks for many sets of rules that will not be
      // asked for again: past sixty, all are let go.
      if (this.composed.size >= 60) this.composed.clear();
      let css = this.layout.css(settings);
      made = { css, plain: settings.font ? this.layout.css({ ...settings, font: "" }) : css };
      this.composed.set(key, made);
    }
    return made;
  }

  // Zotero tells of each value as it is written: while several are, what is
  // stored is half old and half new, and must not be read back.
  // write: a function that stores what it has to; while it runs,
  // onPrefChange() does nothing. Zotero tells of a value at the very moment
  // it is written, not later: that is what makes this enough.
  storing(write) {
    this.saving = true;
    try {
      write();
    }
    finally {
      this.saving = false;
    }
  }

  // Store the settings every book shares. Only those that differ from what
  // is stored are written.
  save() {
    let { Zotero } = this;
    this.storing(() => {
      for (let key of this.constructor.KEYS) {
        if (Zotero.Prefs.get(this.constructor.PREF + key) !== this.settings[key]) {
          Zotero.Prefs.set(this.constructor.PREF + key, this.settings[key]);
        }
      }
    });
  }

  // Store the settings that books have of their own, as one line of text
  // (see books.js); nothing at all when no book has any.
  // Written only when what is stored reads otherwise. A line of an earlier
  // version, which held more for each book, reads the same: it is left as
  // it is until a book's own settings really change.
  saveBooks() {
    let { Zotero } = this;
    let name = this.constructor.PREF + this.constructor.BOOKS;
    let line = books => books.size ? this.bookStore.serialize(books) : "";
    let text = line(this.books);
    if (line(this.kept(Zotero.Prefs.get(name))) === text) return;
    this.storing(() => Zotero.Prefs.set(name, text));
  }

  // ---- A book's own settings ----

  // What names the book a reader shows; empty when that cannot be told.
  // reader.itemID is the item of the library that the reader shows: the
  // file of the book, as an attachment.
  bookOf(reader) {
    try {
      let item = this.Zotero.Items.get(reader.itemID);
      return item ? this.bookStore.key(item.libraryID, item.key) : "";
    }
    catch (error) {
      return "";
    }
  }

  // The settings a reader's book has of its own, while they are in use.
  // state: what is kept about a reader, or nothing. Returns the book's
  // entry, { settings, on, at }, or null. Its settings are those a book can
  // have of its own, and no others: see settingsOf() for those in effect.
  own(state) {
    let entry = state?.book ? this.books.get(state.book) : null;
    return entry?.on ? entry : null;
  }

  // The settings in effect in a reader: those every book shares, or, for a
  // book that has settings of its own, those, with the few that are the
  // same for every book (COMMON in layout.js) taken from the others.
  settingsOf(state) {
    let own = this.own(state);
    return own ? this.layout.combine(own.settings, this.settings) : this.settings;
  }

  // Whether the controls of a reader change this book alone, or all books.
  // Returns "book" or "all".
  scope(state) {
    return this.own(state) ? "book" : "all";
  }

  // Give a book settings of its own, which start as those it had; or have
  // it follow the others again, its own being kept aside for another time.
  // scope: "book" or "all". Stored at once, and shown in every reader.
  // Nothing is done for a book that cannot be named.
  setScope(state, scope) {
    if (!state?.book || this.scope(state) === scope) return;
    let entry = this.books.get(state.book);
    if (scope === "book") {
      this.books.set(state.book, { settings: entry ? entry.settings : this.layout.own(this.settings), on: true, at: Date.now() });
    }
    else if (entry) this.books.set(state.book, { ...entry, on: false });
    this.saveBooks();
    this.applyAll();
  }

  // New values, shown at once, and kept only when asked. A setting that is
  // the same for every book (COMMON in layout.js) is changed for all of
  // them, wherever it comes from. Any other is changed for all books too,
  // unless it comes from the controls of a book that has settings of its
  // own: then it is changed for that book alone.
  // changes: some settings, by name. state: the reader whose controls gave
  // them, if any. save: false while a slider is still being dragged, so
  // that nothing is stored until it is let go.
  set(changes, { save = true, state = null } = {}) {
    let { layout } = this;
    let own = this.own(state);
    let seen = () => JSON.stringify([this.settings, this.own(state)?.settings]);
    let before = seen();
    this.settings = layout.normalize({ ...this.settings, ...(own ? layout.shared(changes) : changes) });
    if (own) {
      let next = layout.own(layout.normalize({ ...own.settings, ...changes }));
      // A book's settings are dated when they change: the date decides which
      // books are let go once there are too many.
      let moved = JSON.stringify(next) !== JSON.stringify(own.settings);
      this.books.set(state.book, { settings: next, on: true, at: moved ? Date.now() : own.at });
    }
    // Choosing a typeface, even the same again, gives one that failed another chance.
    let revived = "font" in changes && this.revive();
    if (seen() !== before || revived) this.applyAll();
    // A slider that is still held: its reader is remembered, so that the
    // value is stored all the same should the slider never be let go, as
    // when its popup or its reader goes first. See keep().
    if (!save) {
      this.unsaved = state || true;
      return;
    }
    // Either way, only what differs from what is stored is written.
    if (this.unsaved) this.keep();
    else {
      this.save();
      if (own) this.saveBooks();
    }
  }

  // Store whatever a slider left unstored: the settings every book shares
  // and those of single books, since it could be either. Only what differs
  // from what is stored is written.
  keep() {
    this.unsaved = null;
    this.save();
    this.saveBooks();
  }

  // A setting changed elsewhere: the configuration editor, or a sync of settings.
  // Called by Zotero for each stored value that changes. Everything is read
  // again, and the readers are brought up to date only if that made a
  // difference.
  onPrefChange() {
    if (!this.running || this.saving) return;
    let seen = () => JSON.stringify([this.settings, [...this.books]]);
    let before = seen();
    this.read();
    if (seen() !== before) this.applyAll();
  }

  // How words are cut at the end of a line, in every book: not at all, as
  // Zotero does, or more sparingly. The first is Zotero's own setting; the
  // last is ours.
  // Returns "none", "normal" or "limited".
  hyphenation() {
    if (this.Zotero.Prefs.get(this.constructor.HYPHENATE) === false) return "none";
    return this.settings.hyphens;
  }

  // Choose how words are cut, in every book. "none" switches off Zotero's
  // own setting, which stays so when the plugin is gone. The two others
  // switch it on, and are kept among the plugin's settings.
  setHyphenation(value) {
    let { Zotero } = this;
    let allowed = value !== "none";
    if (Zotero.Prefs.get(this.constructor.HYPHENATE) !== allowed) Zotero.Prefs.set(this.constructor.HYPHENATE, allowed);
    if (allowed) this.set({ hyphens: value });
    else this.applyAll();
  }

  // The name of the text preset in effect in a reader, if any; null
  // otherwise. It is told by what the popup shows: the settings a book can
  // have of its own, without those that are the same for every book.
  textPreset(state = null) {
    return this.layout.presetOf(this.settingsOf(state), this.layout.TEXT_PRESETS, this.layout.COMMON);
  }

  // Put a text preset to use, by the name it has in layout.TEXT_PRESETS.
  // For all books, it sets everything it names. From the controls of a book
  // that has settings of its own, it sets those only, and leaves alone what
  // every book shares: the cutting of words and the finishing touches.
  setTextPreset(name, state = null) {
    let preset = this.layout.TEXT_PRESETS[name];
    if (!preset) return;
    if (this.own(state)) {
      this.set(this.layout.own(preset), { state });
      return;
    }
    // A preset that asks for fewer cut words needs words to be cut at all.
    if (preset.hyphens === "limited") this.setHyphenation("limited");
    this.set(preset, { state });
  }

  // Show the sliders of the margins under their presets, or put them away:
  // in the popup of every reader, and remembered for the next time.
  showCustom(on) {
    if (!!on === this.custom) return;
    this.custom = !!on;
    this.Zotero.Prefs.set(this.constructor.PREF + this.constructor.CUSTOM, this.custom);
    this.applyAll();
  }

  // Bring every reader up to date, after a change that may concern them
  // all. A reader that has gone is forgotten on the way; one that is not
  // ready is watched until it is. The pages of Zotero's settings that are
  // open show the same settings, and follow too.
  applyAll() {
    this.showPanes();
    for (let [win, state] of [...this.states]) {
      if (this.closed(state)) {
        this.forget(state);
        continue;
      }
      // A reader left alone after the same error came again and again.
      if (state.left) continue;
      try {
        // A typeface on its way, or marks still to put: the watch sees to them.
        if (!this.sync(state)) this.watch(state);
        this.tell(state);
      }
      catch (error) {
        if (!this.wentAway(state, error)) this.failed(state, error);
      }
    }
  }

  // ---- Readers ----

  // Whether a reader is gone: its tab or its window closed, or its page
  // loaded anew, which makes another reader of it as far as the plugin goes.
  // reader._iframeWindow is the window of the reader's own page, and
  // reader._internalReader the reader itself, as that page made it: both
  // are fields Zotero keeps for itself. Once a window is closed, what the
  // plugin still holds of it is "dead", and says so when asked. Whatever
  // cannot be asked counts as gone.
  closed(state) {
    try {
      let win = state.reader._iframeWindow;
      if (!win || this.Cu.isDeadWrapper(win) || win.closed || win !== state.win) return true;
      // A reader window that is closing still has its frame for a moment, but no longer what was in it.
      let internal = state.reader._internalReader;
      return !!internal && this.Cu.isDeadWrapper(internal);
    }
    catch (error) {
      return true;
    }
  }

  // An error that only says the reader went away while it was being looked at.
  // Touching what belonged to a closed page throws an error whose words
  // hold "dead object": the platform's wording, which this relies on. Such
  // an error is no fault: the reader is forgotten, and true is returned, so
  // that the caller does not log it. Any other error gives false.
  wentAway(state, error) {
    if (!/dead object/.test(String(error))) return false;
    // A page of the reader may be all that went, as when a split view is
    // closed while something was awaited: what was kept of that page goes
    // with it, and the reader is still followed. With no such page to
    // account for the error, it is the reader that went.
    if (this.closed(state) || !this.prune(state)) this.forget(state);
    return true;
  }

  // Let go of what was kept of the pages of a reader that were closed: the
  // typefaces given to them, and what watched their sections. True when
  // there was such a page. A closed page says so when the platform is
  // asked (isDeadWrapper), as a closed reader does.
  prune(state) {
    let any = false;
    for (let kept of [state.typefaces, state.mended, state.sections]) {
      for (let page of [...kept.keys()]) {
        if (!this.Cu.isDeadWrapper(page)) continue;
        if (kept === state.sections) {
          try {
            kept.get(page)?.disconnect();
          }
          catch (error) {}
        }
        kept.delete(page);
        any = true;
      }
    }
    return any;
  }

  // Stop watching a reader. Once its tab is closed, what was kept of it can
  // no longer be touched: that must not keep the other readers from being reached.
  // What watched the reader's page, and the pages of its book, is told to
  // stop, and the state is no longer among those brought up to date. Should
  // the reader still be there, it is taken up afresh when its toolbar is
  // next drawn.
  forget(state) {
    // A slider of this reader that was never let go: its value is stored.
    if (this.unsaved === state) this.keep();
    this.unwatch(state);
    this.states.delete(state.win);
  }

  // Tell what watches a reader's own page, and the pages of its book, to stop.
  unwatch(state) {
    for (let observer of [state.observer, ...state.sections.values()]) {
      try {
        observer?.disconnect();
      }
      catch (error) {}
    }
    state.observer = null;
    state.sections.clear();
  }

  // Whether a reader is still followed, under this state: the plugin runs,
  // the reader was not left alone, and no other state took the place of
  // this one. Whatever comes back from a wait asks this before it touches
  // the reader again.
  alive(state) {
    return this.running && !state.left && this.states.get(state.win) === state;
  }

  // A reader that is not what the plugin takes a reader to be, seen when
  // its toolbar is drawn: the event carries none, or the reader does not
  // say what it shows, or has no page of its own. Nothing can be done for
  // such a reader, and nothing would say why: what is missing is named in
  // the log, each name once for as long as the plugin runs. By the time
  // its toolbar is drawn, a reader of Zotero 10 has all of it.
  strange(reader) {
    let lacking = [];
    if (!reader) lacking.push("event.reader");
    else {
      if (typeof reader._type !== "string") lacking.push("reader._type");
      if (!reader._iframeWindow) lacking.push("reader._iframeWindow");
    }
    lacking = lacking.filter(name => !this.said.has(name));
    if (!lacking.length) return;
    for (let name of lacking) this.said.add(name);
    this.Zotero.logError(new Error(this.text.unsupported.replace("{what}", lacking.join(", "))));
  }

  // Whether to go on without something of the reader's that is not there.
  // name: what it is, as the log will name it. Not at first: it may only
  // be late, and the looks of watch() wait for it. Once a whole round has
  // gone by without it, it is taken to be gone from this version of
  // Zotero: watch() then notes it, and this answers true for it from then
  // on. Either way it is noted as not found by this look.
  without(state, name) {
    state.awaited.add(name);
    return state.absent.has(name);
  }

  // Note that something of the reader's is not there, and will not come.
  lacks(state, name) {
    state.absent.add(name);
  }

  // Say in Zotero's log what a reader was found to lack: each name once for
  // that reader, those found together in one line. Called when a round of
  // watch() ends, and after a change of settings.
  tell(state) {
    let names = [...state.absent].filter(name => !state.told.has(name));
    if (!names.length) return;
    for (let name of names) state.told.add(name);
    this.Zotero.logError(new Error(this.text.lacking.replace("{what}", names.join(", "))));
  }

  // An error from a reader that is not the reader going away. It is
  // logged, but not for ever: a Zotero that is no longer as expected would
  // otherwise fill the log, one line for each change in the reader. Once
  // the same error has come so many times, the reader is left alone: it
  // stays as it is, is no longer looked at nor watched, and one more line
  // says so. It is still known, so that stop() can tidy it; opened again,
  // it is another reader.
  // leave: false for an error met by a part of the work that the rest does
  // not depend on, the typefaces given back to a book: the error is then
  // no longer logged past that count, and the reader is seen to as ever.
  failed(state, error, leave = true) {
    if (state.left) return;
    let text = String(error);
    let count = (state.errors.get(text) || 0) + 1;
    state.errors.set(text, count);
    if (count > this.constructor.ERRORS) return;
    this.Zotero.logError(error);
    if (count < this.constructor.ERRORS || !leave) return;
    state.left = true;
    this.unwatch(state);
    this.Zotero.logError(new Error(this.text.leftAlone.replace("{n}", count)));
  }

  // Take up a reader, if it shows an EPUB: called each time the toolbar of
  // a reader is drawn, which is often, and for the readers found open when
  // the plugin starts. reader: a reader as Zotero keeps it; _type says what
  // it shows ("epub", "pdf" or "snapshot"). What is kept about a reader is
  // made once, under the window of its page; every later call only has it
  // looked at again.
  attach(reader) {
    try {
      if (!this.running || !reader || reader._type !== "epub") return;
      let win = reader._iframeWindow;
      if (!win || this.Cu.isDeadWrapper(win)) return;
      let state = this.states.get(win);
      if (!state) {
        // doc: the reader's own page, once seen. observer: what watches
        // that page. watching: while a round of watch() runs. fontsOpen and
        // query: whether the list of typefaces is open in the popup, and
        // what is typed in its search field.
        // awaited: what the last look did not find of the reader's, by
        // name. absent: what is taken to be gone for good, and told: those
        // of it that the log was told. stuck: what was awaited when a
        // whole round ended in vain, or null. errors: how often each error
        // came. left: whether the reader was left alone for it.
        state = {
          reader, win, doc: null, observer: null, watching: false,
          awaited: new Set(), absent: new Set(), told: new Set(), stuck: null, errors: new Map(), left: false,
          book: this.bookOf(reader),   // what names the book, for the settings it may have of its own
          typefaces: new Map(),   // a page -> which of the plugin's typefaces it has
          mended: new Map(),      // a page -> the typefaces of its book it was given back
          sections: new Map(),    // a page -> what watches its sections come and go
          fontsOpen: false, query: ""
        };
        this.states.set(win, state);
      }
      this.watch(state);
    }
    catch (error) {
      this.Zotero.logError(error);
    }
  }

  // Look again, a few times a second, until every page of the reader is laid
  // out: a page exists a moment after the reader, or the split view, does.
  // Nothing in the reader tells when a page is ready, hence the looking.
  // Only one round runs for a reader at a time: a call that comes meanwhile
  // asks the round for one more look. A round ends when sync() has nothing
  // left to wait for, when the reader is gone, on an error, or after 400
  // looks, some twenty seconds; whatever next changes in the reader starts
  // another. Nothing is returned that a caller waits for.
  //
  // A round that went by in vain is not run again at every change. What it
  // still awaited of the reader's is taken to be gone from this version of
  // Zotero: it is named in the log, and where the plugin can go on without
  // it, it does (see without()). And for as long as the reader awaits the
  // very same things, a change gets one look, not a round.
  async watch(state) {
    if (state.left) return;
    if (state.watching) {
      state.again = true;
      return;
    }
    state.watching = true;
    try {
      for (let tries = 0; tries < this.constructor.LOOKS && this.running; tries++) {
        if (this.closed(state)) {
          this.forget(state);
          return;
        }
        let done = false;
        try {
          done = this.sync(state);
        }
        catch (error) {
          if (!this.wentAway(state, error)) this.failed(state, error);
          return;
        }
        // Whole, or waiting for something else than when the last round
        // gave up: the reader is waited for again as any other.
        if (done || [...state.awaited].join(", ") !== state.stuck) state.stuck = null;
        if ((done || state.stuck !== null) && !state.again) return;
        state.again = false;
        await this.Zotero.Promise.delay(50);
      }
      // A whole round, and the reader is still not whole.
      if (this.running) {
        state.stuck = [...state.awaited].join(", ");
        for (let name of state.awaited) state.absent.add(name);
      }
    }
    finally {
      state.watching = false;
      this.tell(state);
    }
  }

  // The views of a reader's book: one, or two while the view is split.
  // _primaryView and _secondaryView are the reader's own names for them.
  // Under other names no view would be found: no book would get its rules,
  // and nothing would be said of it.
  views(state) {
    let internal = state.reader._internalReader;
    return internal ? [internal._primaryView, internal._secondaryView].filter(Boolean) : [];
  }

  // Bring one reader up to date. True once nothing is left to wait for.
  // Each view is given the typefaces of its book and the rules of the
  // settings, and the popup, when it is open, its controls. Called at every
  // change of a setting and at every look of watch(): whatever is right
  // already must be left untouched, here and in all that this calls.
  sync(state) {
    // What this look does not find of the reader's is noted afresh.
    state.awaited.clear();
    let internal = state.reader._internalReader;
    let doc = state.win.document;
    if (!internal) this.without(state, "reader._internalReader");
    if (!internal || !doc?.body) return false;
    // The first time, and again should the reader's page be another one.
    if (state.doc !== doc) {
      state.observer?.disconnect();
      state.doc = doc;
      // The popup opening, a split view appearing, a choice changing in the
      // popup: all of them change the reader's own page.
      // Elements added or taken away anywhere in it, and classes changed:
      // the reader says most of what it does by a class. The plugin's own
      // controls are in that page too, which is why refresh() writes
      // nothing that is already there.
      state.observer = new state.win.MutationObserver(() => this.watch(state));
      state.observer.observe(doc.body, { childList: true, subtree: true, attributes: true, attributeFilter: ["class"] });
    }
    // With no view yet, there is a book still to wait for.
    let done = !!internal._primaryView;
    if (!done) this.without(state, "reader._internalReader._primaryView");
    for (let view of this.views(state)) {
      this.repair(state, view);
      if (!this.dress(state, view)) done = false;
    }
    this.popup(state);
    return done;
  }

  // The reader's own way of changing the layout without losing the place.
  // It runs in the reader's own window, which must be allowed to call the change.
  // change: a function that alters the page of the view. view._keepPosition
  // notes where the reading is, runs the change, and goes back there;
  // view._handleViewUpdate then has the reader take stock of the page
  // again, for what it shows of the place and draws over the text. Both are
  // the reader's own. Without the first, or before the view has laid out
  // its text (view.flow), the change is made all the same, and the place
  // may move; without the second, what the reader draws over the text may
  // lag until the page next moves.
  //
  // The reader is not trusted to make the change: a later version could
  // take something else than a function to call, or call it later. The
  // change is made once, by the reader or, failing that, here; and a
  // reader that has laid out its text and did not make it is noted as
  // lacking its way of keeping the place.
  keeping(state, view, change) {
    let made = false;
    let once = () => {
      if (made) return;
      made = true;
      change();
    };
    if (view.flow && typeof view._keepPosition === "function") view._keepPosition(this.Cu.exportFunction(once, state.win));
    if (!made) {
      if (view.flow) this.lacks(state, "view._keepPosition");
      once();
    }
    if (view.flow) view._handleViewUpdate?.();
  }

  // Give the page of a view the rules for the current settings, or take them
  // away. False while the page, or something the rules need, is not there yet.
  // Called at every sync(): it changes the page only where the page is not
  // already as it should be. The rules live in one style element, in the
  // head of the page that holds the text of the book; that page is
  // view._iframeDocument, and its window view._iframeWindow, both the
  // reader's own fields. Without them no rule is ever given.
  dress(state, view) {
    let page = view._iframeDocument;
    if (!page?.head || !page.body) {
      this.without(state, "view._iframeDocument");
      return false;
    }
    // A book written vertically, or laid out page by page by its publisher,
    // keeps Zotero's layout: the rules are for text that flows across.
    // The reader says which it is in two fields of its own. Were they
    // renamed, the rules themselves would still spare a page whose body has
    // the class fixed-layout; a book written vertically would get them.
    let settings = this.settingsOf(state);
    let rules = this.rules(settings);
    let css = !this.running || view.flow?._isVertical || view._isFixedLayout ? "" : rules.css;
    let id = this.constructor.STYLE_ID;
    let style = page.getElementById(id);
    // Whether the page must be looked at for what the rules leave alone.
    let marks = !!css && this.layout.needsMarks(settings);
    // A typeface of the plugin's must be in the page before the rules that
    // name it, or the text would be laid out twice. A page that cannot have
    // it gets the other rules, and keeps the typeface it had.
    let entry = css ? this.fonts.bundled(settings.font) : null;
    if (entry) {
      if (!this.typeface(state, page, view._iframeWindow, entry)) return false;
      if (!this.usable(state, page, entry)) css = rules.plain;
    }
    let keeping = change => this.keeping(state, view, change);
    // Only when the rules in the page are not those wanted: the text is
    // then laid out anew, and the reader brought back to its place.
    if ((style ? style.textContent : "") !== css) {
      keeping(() => {
        if (!css) {
          style?.remove();
          return;
        }
        // Before the rules are there, so that the text is laid out once.
        if (marks) this.mark(state, view);
        if (!style) {
          style = page.createElement("style");
          style.id = id;
          page.head.append(style);
        }
        style.textContent = css;
      });
    }
    let done = true;
    // The rules were right already, but a section may have come since they
    // were given: it is marked now, and the reader told that the page moved.
    if (marks) {
      let found = this.mark(state, view);
      // No sections yet: the book is still being put in its page. Or, a
      // whole round later, the reader no longer keeps them where they are
      // looked for: the rules then do without the marks.
      if (found === null) done = this.without(state, ".sections");
      else if (found && view.flow) view._handleViewUpdate?.();
    }
    // Highlights are drawn in a closed-off part of the page, which takes a rule of its own.
    // The reader keeps that part under an element it names
    // annotation-overlay. While there are rules to give and it is not
    // found, the page is said not to be ready, and is looked at again, for
    // one round: under another name it would never be found, the rules
    // would hold all the same, and highlights would not be cut at the edge
    // of the page.
    let layer = page.getElementById("annotation-overlay")?.shadowRoot;
    let cut = layer?.getElementById(id);
    if (!css) {
      cut?.remove();
      return true;
    }
    if (!layer) return this.without(state, "#annotation-overlay") ? done : false;
    if (!cut) {
      cut = page.createElement("style");
      cut.id = id;
      cut.textContent = this.layout.OVERLAY_CSS;
      layer.append(cut);
    }
    return done;
  }

  // Mark what the book centres or sets to the right, so that the alignment
  // chosen leaves it alone, and the blocks the book uses as paragraphs, so
  // that what is chosen for paragraphs reaches them. The reader keeps in the
  // page only the sections being read: each is looked at once, when it comes
  // in. The plugin's own rules are set aside meanwhile, since it is the
  // book's own layout that is looked at. True when a section was looked at,
  // null when there is none yet.
  // False when every section in the page was looked at before. The marks
  // are the four attributes of layout.js, read by its rules alone, and
  // MARKED on a section that needs no second look. The fourth is for the
  // paragraphs that the book sets apart by the room above them, which what
  // is chosen for paragraphs then leaves them.
  //
  // This leans on how the reader builds the page of a book: an element
  // .sections under the body, in it one .section-container for each part
  // of the book, and in each the text under an element named
  // replaced-body. It also takes a section to be whole, its text and its
  // style in place, by the time it is put under .sections: one that came
  // empty would be marked as looked at, and never looked at again.
  // Sections that hold something, in a page where nothing is named
  // replaced-body, are noted as a reader that lacks it: no rule for the
  // text then reaches the book.
  mark(state, view) {
    let page = view._iframeDocument;
    let { KEEP_ALIGN, ALIGNED, PARAGRAPH_MARK, MONO_MARK, MONO_CANDIDATES, BREAK_MARK } = this.layout;
    let { MARKED, STYLE_ID } = this.constructor;
    let sections = page.body.querySelector(":scope > .sections");
    if (!sections) return null;
    let pageWindow = page.defaultView;
    // Once for each page: be told when the reader brings a section in.
    // What is handed to the page, a function to call and what to watch for,
    // is first made the page's own.
    if (!state.sections.has(page)) {
      let arrived = () => {
        try {
          if (this.alive(state) && this.layout.needsMarks(this.settingsOf(state)) && this.mark(state, view) && view.flow) view._handleViewUpdate?.();
        }
        catch (error) {
          if (!/dead object/.test(String(error))) this.failed(state, error);
        }
      };
      let observer = new pageWindow.MutationObserver(this.Cu.exportFunction(arrived, pageWindow));
      observer.observe(sections, this.Cu.cloneInto({ childList: true }, pageWindow));
      state.sections.set(page, observer);
    }
    let fresh = [...sections.querySelectorAll(`:scope > .section-container:not([${MARKED}])`)];
    if (!fresh.length) return false;
    if (!sections.querySelector("replaced-body") && fresh.some(section => section.firstElementChild)) this.lacks(state, "replaced-body");
    // With the plugin's rules switched off for the time of the look, the
    // page answers with what the book and Zotero alone make of each element.
    let style = page.getElementById(STYLE_ID);
    if (style) style.disabled = true;
    try {
      // Whether the book centres an element, or sets it to the far side:
      // the right in a text read from left to right, the left in one read
      // from right to left.
      let kept = node => {
        let computed = pageWindow.getComputedStyle(node);
        let align = computed.textAlign;
        let away = computed.direction === "rtl" ? /left|end/ : /right|end/;
        return /center/.test(align) || away.test(align);
      };
      for (let section of fresh) {
        // The text of the section as a whole first. A book can centre a
        // page from its rule for the body, which the reader carries over
        // to replaced-body: the lines of such a page are centred only by
        // what they inherit, and would lose it to an alignment given to
        // the text as a whole.
        let whole = section.querySelector("replaced-body");
        if (whole && kept(whole)) whole.setAttribute(KEEP_ALIGN, "");
        for (let node of section.querySelectorAll(`replaced-body :is(${ALIGNED})`)) {
          if (kept(node)) node.setAttribute(KEEP_ALIGN, "");
        }
        // The blocks the book uses as paragraphs.
        for (let node of this.layout.paragraphs(whole)) node.setAttribute(PARAGRAPH_MARK, "");
        // The paragraphs the book sets apart from the one before, by the
        // room it gives above them: layout.js tells which from the room
        // each has, in the measure of its own text. Both are lengths the
        // page has worked out already for all but a room given as a share
        // of the page.
        let paragraphs = [...section.querySelectorAll(`replaced-body :is(p, [role=paragraph], [${PARAGRAPH_MARK}])`)];
        let rooms = paragraphs.map(node => {
          let computed = pageWindow.getComputedStyle(node);
          return { above: parseFloat(computed.marginBlockStart), size: parseFloat(computed.fontSize) };
        });
        this.layout.setApart(rooms).forEach((apart, index) => {
          if (apart) paragraphs[index].setAttribute(BREAK_MARK, "");
        });
        // What the book sets in fixed-width type; code is spared by its name
        // already. Only where that type begins: a book set in it throughout
        // takes the typeface chosen like any other.
        let fixed = node => this.layout.fixedWidth(pageWindow.getComputedStyle(node).fontFamily);
        for (let node of section.querySelectorAll(`replaced-body :is(${MONO_CANDIDATES})`)) {
          if (node.closest(`pre, code, kbd, samp, tt, [${MONO_MARK}]`)) continue;
          if (fixed(node) && !fixed(node.parentElement)) node.setAttribute(MONO_MARK, "");
        }
        section.setAttribute(MARKED, "");
      }
    }
    finally {
      if (style) style.disabled = false;
    }
    return true;
  }

  // Take the marks away, also from the sections that are out of the page.
  // The reader keeps every section of the book, in the page or not, in
  // view._sectionRenderers, each with its element as container: its own
  // names again. Without them the marks stay where they are, which changes
  // nothing to see, since only the plugin's rules read them.
  unmark(view) {
    let { KEEP_ALIGN, PARAGRAPH_MARK, MONO_MARK, BREAK_MARK } = this.layout;
    let { MARKED } = this.constructor;
    let sections = [...(view._sectionRenderers || [])].map(renderer => renderer?.container).filter(Boolean);
    for (let section of sections) {
      for (let name of [KEEP_ALIGN, PARAGRAPH_MARK, MONO_MARK, BREAK_MARK]) {
        for (let node of section.querySelectorAll(`[${name}]`)) node.removeAttribute(name);
      }
      section.removeAttribute(MARKED);
    }
  }

  // ---- Colours ----

  // Zotero's setting for the theme a reader shows now: the one for the
  // night when the reader is in its dark colours, by its own choice or the
  // computer's, and the one for the day otherwise.
  // Returns the name of one of the two settings of THEMES. The reader's own
  // choice of light or dark is read from _state.colorScheme, a field it
  // keeps for itself: were it gone, only the computer's choice would be
  // seen, and for a reader set against it the pair would go to the theme
  // that is not shown.
  themePref(state) {
    let { light, dark } = this.constructor.THEMES;
    let forced = state.reader._internalReader?._state?.colorScheme;
    if (forced === "dark" || forced === "light") return forced === "dark" ? dark : light;
    return state.win.matchMedia?.("(prefers-color-scheme: dark)").matches ? dark : light;
  }

  // The pair of colours a reader shows, if it is one of those offered here:
  // its name in colours.js, or null.
  pairOf(state) {
    return this.colours.named(String(this.Zotero.Prefs.get(this.themePref(state)) || ""));
  }

  // Put a pair of colours to use: it joins the themes of Zotero's reader,
  // unless it is among them already, and is chosen as a click in Zotero's
  // own row of themes chooses one. Zotero then shows it in every reader.
  // state: the reader whose swatch was clicked; name: the pair, as
  // colours.js names it. Two things of Zotero's are written, neither of
  // them the plugin's: the list of themes added to the reader, which Zotero
  // keeps among what it syncs with the account (Zotero.SyncedSettings), and
  // the setting that names the theme in use. Zotero itself tells its
  // readers of both. The words of the theme are those of the language
  // Zotero runs in at that moment, and stay so.
  //
  // One pair at a time. Zotero knows a list of themes only a moment after
  // it was written: two pairs clicked one after the other would both add
  // to the list as it was before either, and the second would write over
  // the first. Each therefore waits for the one before, ended well or not.
  // Returns a promise that ends when this pair is in use, and fails with
  // what went wrong.
  setPair(state, name) {
    let turn = (this.pairing || Promise.resolve()).then(() => this.putPair(state, name));
    this.pairing = turn.catch(() => {});
    return turn;
  }

  // What setPair() does once its turn has come.
  async putPair(state, name) {
    let { Zotero, colours } = this;
    let pair = colours.PAIRS.find(one => one.name === name);
    // The turn may have been waited for: the plugin may have stopped, or
    // the reader closed.
    if (!pair || !this.running || this.closed(state)) return;
    // The themes are kept with the user's own library.
    let library = Zotero.Libraries.userLibraryID;
    let stored = Zotero.SyncedSettings.get(library, colours.SETTING);
    // The user's own themes, kept in a form this version does not know: a
    // later Zotero could bring one. Writing a list in its place would lose
    // them, on every computer of the account. Nothing is written, no theme
    // is chosen, and the log says why, once.
    if (!colours.readable(stored)) {
      if (!this.said.has(colours.SETTING)) {
        this.said.add(colours.SETTING);
        Zotero.logError(new Error(this.text.themesUnknown));
      }
      return;
    }
    let next = colours.added(stored, colours.theme(pair, this.text.colours[name]));
    // The reader must know the theme before it is told to use it.
    if (next) await Zotero.SyncedSettings.set(library, colours.SETTING, next);
    // That took a moment: the plugin may have stopped, or the reader closed.
    if (!this.running || this.closed(state)) return;
    Zotero.Prefs.set(this.themePref(state), colours.id(name));
    this.applyAll();
  }

  // ---- The typefaces of a book ----

  // What the reader holds of the book shown in a view, by where each file
  // is in the book: see files.js. Null until the reader has it all.
  // view.book is the book as the library that the reader reads EPUBs with
  // holds it. Of that library this takes: resources.urls, the files of the
  // book, and resources.replacementUrls, the address each was given for the
  // page, in the same order; where a file is from the root of the book,
  // from resources.absoluteUrls where there is such a list and from
  // path.resolve() otherwise; spine.spineItems, the pages of the book in
  // their order; and path.directory, the folder of the book's own list of
  // files. Should any of it go by another name, nothing is found and no
  // typeface is given back: the book is shown as Zotero alone shows it.
  held(view) {
    let book = view.book;
    let resources = book?.resources;
    if (!resources?.urls?.length || !resources.replacementUrls?.length) return null;
    let paths = [], addresses = [];
    for (let i = 0; i < resources.urls.length; i++) {
      let path = resources.absoluteUrls?.[i] ?? book.path?.resolve?.(resources.urls[i]);
      if (typeof path !== "string") continue;
      paths.push(path);
      addresses.push(resources.replacementUrls[i]);
    }
    // The folders an address written in a page can be read from: that of
    // each page, and last that of the book's list of files.
    let pages = [...(book.spine?.spineItems || [])].map(item => String(item?.url || ""));
    pages.push(String(book.path?.directory || "/"));
    let index = this.bookFiles.index(paths, addresses, pages);
    return index.files.size ? index : null;
  }

  // Give the page of a view the typefaces that its book declares in its
  // own pages, and that the reader does not find (see files.js): each gets
  // a twin, made from the file the reader holds. Looked at again each time
  // the page is, since the style sheets of a book come in as the reader
  // draws its sections.
  // Called at every sync(), for every kind of book: this is the one thing
  // the plugin does for a book laid out by its publisher. Nothing is
  // returned; the typefaces come a moment later, from mend(). With the
  // repair switched off, or the plugin stopped, what was given is taken back.
  repair(state, view) {
    try {
      let page = view._iframeDocument;
      if (!page?.fonts || !view._iframeWindow) return;
      let known = state.mended.get(page);
      if (!this.running || !this.mending) {
        if (known) this.unmend(state, page);
        return;
      }
      // What is known of a page. seen: the style sheets that were read.
      // asked: when the reader was last asked what it holds of the book, to
      // no avail. index: what it holds. faces: a rule that declares a
      // typeface, by what it says -> the twin given to the page, or null
      // while there is none. waiting: whether the end of the reader's
      // drawing of the book is awaited. whole: whether that end was seen.
      if (!known) state.mended.set(page, known = { seen: new Set(), asked: "", index: null, faces: new Map(), waiting: false, whole: false });
      // Until the reader has drawn the whole book more sheets can come, also
      // after the watch has stopped: look once more when it is done.
      // initialized and initializedPromise are the view's own way of saying
      // that it is; without them there is only no such second look. By
      // then the reader may have been forgotten, or left alone.
      if (!view.initialized && !known.waiting && view.initializedPromise) {
        known.waiting = true;
        Promise.resolve(view.initializedPromise).then(() => this.alive(state) && this.watch(state), () => {});
      }
      // Once the whole book is drawn, every sheet is read one more time: a
      // sheet that another brings in may have come since it was passed over.
      if (view.initialized && !known.whole) {
        known.whole = true;
        known.seen.clear();
      }
      // The sheets of the page: those handed to it ready-made, and those
      // written in it or linked from it. Each is read once, and remembered:
      // one that takes the place of another is new, though their number is
      // the same. They are held for as long as the page is known here,
      // which keeps each the same object from one look to the next.
      let sheets = [...page.adoptedStyleSheets, ...page.styleSheets];
      let fresh = sheets.filter(sheet => !known.seen.has(sheet));
      if (!fresh.length) return;
      if (!known.index) {
        // A reader that holds nothing yet, or nothing that can be handed to
        // a page, is asked again only when something has changed: a sheet
        // has come, or the book is drawn to its end.
        let asked = sheets.length + (view.initialized ? " whole" : "");
        if (known.asked === asked) return;
        known.asked = asked;
        known.index = this.held(view);
        if (!known.index) return;
      }
      // The rules that declare a typeface whose file the page will not
      // find, each once: also those inside a rule that holds others.
      let wanted = [];
      let look = rules => {
        for (let rule of rules) {
          // 5: a rule that declares a typeface.
          if (rule.type === 5) {
            let face = this.bookFiles.face(name => rule.style.getPropertyValue(name), known.index);
            if (face && !known.faces.has(face.key)) {
              known.faces.set(face.key, null);
              wanted.push(face);
            }
          }
          else if (rule.cssRules?.length) look(rule.cssRules);
          // A rule that brings in another sheet: the rules of that sheet are
          // read as its own. One that has not come yet, or that cannot be
          // read, is passed over.
          else if (rule.styleSheet) {
            try {
              look(rule.styleSheet.cssRules);
            }
            catch (error) {}
          }
        }
      };
      for (let sheet of fresh) {
        try {
          look(sheet.cssRules);
          known.seen.add(sheet);
        }
        catch (error) {
          // A sheet that cannot be read: it is still on its way, and is
          // looked at again the next time.
        }
      }
      if (wanted.length) this.mend(state, view, known, wanted);
    }
    catch (error) {
      // The rules and the controls do not depend on this: the reader is
      // not left alone for it.
      if (!this.wentAway(state, error)) this.failed(state, error, false);
    }
  }

  // Make the typefaces wanted, and put them in the page together once they
  // can be drawn with: the text is then laid out anew only once.
  // known: what repair() keeps of the page. wanted: what files.js made of
  // the rules, each { key, family, source, descriptors }. A twin has the
  // name and the styles its rule declares, and the reader's own address for
  // the file: the page then draws with it the text that asked for the
  // typeface of the rule. One that cannot be made is asked for once more,
  // a little later, since its file may only have been slow to come; then
  // no more in that page. last: whether this is that second try.
  async mend(state, view, known, wanted, last = false) {
    let page = view._iframeDocument;
    let pageWindow = view._iframeWindow;
    let { Cu } = this;
    // All of them at once, each given a few seconds to load.
    let made = await Promise.all(wanted.map(async item => {
      try {
        let face = new pageWindow.FontFace(item.family, item.source, Cu.cloneInto(item.descriptors, pageWindow));
        await this.within(face.load(), this.constructor.FONT_WAIT);
        return face;
      }
      catch (error) {
        // A file that is no typeface, or one the book has scrambled: the text keeps what it had.
        return null;
      }
    }));
    try {
      // Meanwhile the plugin may have stopped, the repair been switched
      // off, the reader closed, forgotten or left alone, or the page been
      // tidied and taken up again.
      let current = () => this.alive(state) && this.mending && !this.closed(state) && state.mended.get(page) === known;
      if (!current()) return;
      let failed = wanted.filter((item, index) => !made[index]);
      if (failed.length && !last) {
        this.Zotero.Promise.delay(this.constructor.MEND_AGAIN).then(() => {
          if (current()) this.mend(state, view, known, failed, true);
        });
      }
      if (!made.some(Boolean)) return;
      let add = () => {
        wanted.forEach((item, i) => {
          if (!made[i]) return;
          page.fonts.add(made[i]);
          known.faces.set(item.key, made[i]);
        });
      };
      // A page laid out by its publisher has nothing that could move.
      if (view._isFixedLayout || !view.initialized) add();
      else this.keeping(state, view, add);
      // The controls say what the book was given back.
      this.watch(state);
    }
    catch (error) {
      if (!this.wentAway(state, error)) this.failed(state, error, false);
    }
  }

  // Take back the typefaces given to a page, or to every page of a reader.
  // What was known of the page is let go with them: were the repair
  // switched on again, the page would be looked at from the start.
  unmend(state, page = null) {
    for (let [one, known] of [...state.mended]) {
      if (page && one !== page) continue;
      state.mended.delete(one);
      try {
        let take = () => {
          for (let face of known.faces.values()) {
            if (face) one.fonts.delete(face);
          }
        };
        // While the plugin runs, a book whose text flows keeps its place.
        let view = this.running ? this.views(state).find(other => other._iframeDocument === one) : null;
        if (view && !view._isFixedLayout && view.initialized) this.keeping(state, view, take);
        else take();
      }
      catch (error) {
        if (!/dead object/.test(String(error))) this.Zotero.logError(error);
      }
    }
  }

  // How many typefaces the book of a reader was given back.
  // Both halves of a split view show the same book and get the same: the
  // number is that of the page that got the most, not their sum.
  mended(state) {
    let most = 0;
    for (let known of state.mended.values()) {
      let count = 0;
      for (let face of known.faces.values()) if (face) count++;
      most = Math.max(most, count);
    }
    return most;
  }

  // ---- Typefaces ----

  // Whether these bytes are a whole font file: what it starts with, and,
  // where the file says how long it is, that all of it is there.
  // bytes: an ArrayBuffer, or nothing. A file read by half would otherwise
  // go to every page, and fail there without saying why.
  wholeFont(bytes) {
    if (!bytes || !(bytes.byteLength >= 48)) return false;
    let view = new DataView(bytes);
    let signature = view.getUint32(0);
    if (!this.constructor.FONT_SIGNATURES.includes(signature)) return false;
    // The two packed kinds write their whole length after their eighth
    // byte; the others do not say it.
    let packed = signature === 0x774F4632 || signature === 0x774F4646;
    return !packed || view.getUint32(8) === bytes.byteLength;
  }

  // The bytes of a font file of the plugin, read once. A reading that
  // failed is not kept: the file is asked for again the next time.
  // path: where the file is among the plugin's files, as fonts.js gives it.
  // Returns a promise of an ArrayBuffer, the same one to all who ask.
  fileBytes(path) {
    if (!this.files.has(path)) {
      let reading = this.readFile(path);
      this.files.set(path, reading);
      reading.catch(() => {
        if (this.files.get(path) === reading) this.files.delete(path);
      });
    }
    return this.files.get(path);
  }

  // Two ways to the same file: as Zotero serves it, then straight from the
  // package on the disk, which owes nothing to what Zotero remembers of it.
  // Returns an ArrayBuffer that is a whole font file; throws, with what
  // each way answered, when neither gave one.
  async readFile(path) {
    let problems = [];
    for (let [name, way] of [["served", () => this.readServed(path)], ["package", () => this.readPackaged(path)]]) {
      try {
        let bytes = await way();
        if (this.wholeFont(bytes)) return bytes;
        problems.push(`${name}: not a whole font file (${bytes?.byteLength} bytes)`);
      }
      catch (error) {
        problems.push(`${name}: ${error}`);
      }
    }
    throw new Error(`ZotEpub: cannot read ${path} (${problems.join("; ")})`);
  }

  // The file as Zotero serves it, at the address the plugin's files have.
  // Returns a promise of an ArrayBuffer. NetUtil is a module of the
  // platform Zotero is built on, not of Zotero: were it gone, this way
  // fails and the other one is taken.
  readServed(path) {
    let { NetUtil } = this.ChromeUtils.importESModule("resource://gre/modules/NetUtil.sys.mjs");
    return new Promise((resolve, reject) => {
      NetUtil.asyncFetch({ uri: this.rootURI + path, loadUsingSystemPrincipal: true }, (stream, status) => {
        try {
          if (!this.Components.isSuccessCode(status)) throw new Error(`status ${status}`);
          resolve(NetUtil.readInputStream(stream, stream.available()));
        }
        catch (error) {
          reject(error);
        }
      });
    });
  }

  // The file read from the disk: out of the plugin's package when it is
  // installed as one, whose address then starts with "jar:", or from its
  // folder. Returns an ArrayBuffer. Everything here is asked of the
  // platform Zotero is built on, by the names it gives its services.
  async readPackaged(path) {
    let { classes, interfaces } = this.Components;
    let io = classes["@mozilla.org/network/io-service;1"].getService(interfaces.nsIIOService);
    let uri = io.newURI(this.rootURI + path);
    // Exactly so many bytes of a stream, which is closed afterwards,
    // whether it could be read or not.
    let take = (stream, size) => {
      let binary = classes["@mozilla.org/binaryinputstream;1"].createInstance(interfaces.nsIBinaryInputStream);
      binary.setInputStream(stream);
      try {
        let bytes = new ArrayBuffer(size);
        let read = binary.readArrayBuffer(size, bytes);
        if (read !== size) throw new Error(`${read} bytes read of ${size}`);
        return bytes;
      }
      finally {
        binary.close();
      }
    };
    if (uri.schemeIs("jar")) {
      // The plugin as installed: one file, opened here anew.
      let jar = uri.QueryInterface(interfaces.nsIJARURI);
      let file = jar.JARFile.QueryInterface(interfaces.nsIFileURL).file;
      let name = decodeURIComponent(jar.JAREntry);
      let zip = classes["@mozilla.org/libjar/zip-reader;1"].createInstance(interfaces.nsIZipReader);
      zip.open(file);
      try {
        return take(zip.getInputStream(name), zip.getEntry(name).realSize);
      }
      finally {
        zip.close();
      }
    }
    // The plugin run from a folder, as while it is being worked on.
    let file = uri.QueryInterface(interfaces.nsIFileURL).file;
    let stream = classes["@mozilla.org/network/file-input-stream;1"].createInstance(interfaces.nsIFileInputStream);
    // 0x01: opened for reading only.
    stream.init(file, 0x01, 0, 0);
    return take(stream, file.fileSize);
  }

  // What is known of one of the plugin's typefaces in a page.
  // page: the page of a view, or the reader's own. entry: the typeface, as
  // fonts.js lists it. Returns { status, tries, reason }, made the first
  // time it is asked for. status is "idle" before the typeface is offered,
  // "loading" while it is on its way, then "loaded" or "failed". tries
  // counts how often it was offered; reason keeps what went wrong.
  record(state, page, entry) {
    let known = state.typefaces.get(page);
    if (!known) state.typefaces.set(page, known = new Map());
    let record = known.get(entry.id);
    if (!record) known.set(entry.id, record = { status: "idle", tries: 0, reason: "" });
    return record;
  }

  // Whether a page can be given its rules now: false while one of the
  // plugin's typefaces is on its way to it for the first time. A typeface
  // the page did not take is offered again a little later, and whenever a
  // typeface is chosen; the page is not kept waiting for that.
  // page, win: the page to give the typeface to, and its window. Called at
  // every sync(): the typeface is sent for when it is "idle", and at any
  // other time this only answers. What comes of the sending is written in
  // the record, and the reader is looked at again.
  typeface(state, page, win, entry) {
    let record = this.record(state, page, entry);
    if (record.status === "loaded" || record.status === "failed") return true;
    if (record.status === "loading") return record.tries > 1;
    record.status = "loading";
    record.tries++;
    let first = record.tries === 1;
    // Whether the reader is still followed, under the state it had then.
    let alive = () => this.alive(state);
    this.addTypeface(page, win, entry, alive).then(async added => {
      // The plugin stopped, or the reader was let go of, while the files
      // were made ready: the page was given nothing, and the typeface is
      // as if it had never been sent for.
      if (!added) {
        record.status = "idle";
        return;
      }
      // Loaded is not yet drawn: the page is asked what it really draws
      // with, and asked again a moment later before it is not believed.
      let family = this.fonts.ALIAS + entry.name;
      if (this.drawn(page, family) === false) {
        await this.Zotero.Promise.delay(300);
        if (this.drawn(page, family) === false) throw new Error(`ZotEpub: ${entry.name} was loaded, but the page does not draw with it`);
      }
      record.status = "loaded";
      record.reason = "";
    }).catch(error => {
      record.status = "failed";
      record.reason = String(error?.message || error);
      // The page was closed meanwhile: there is nothing to tidy, or to say.
      if (/dead object/.test(String(error))) return;
      // What reached the page of the typeface is taken out again, the
      // failure is written in Zotero's log, and, unless this was the last
      // try, the typeface is offered once more after a pause that grows
      // with each try.
      this.dropTypefaces(page, entry);
      this.Zotero.logError(error);
      if (record.tries < this.constructor.FONT_TRIES) {
        this.Zotero.Promise.delay(1500 * record.tries).then(() => {
          if (record.status !== "failed" || !alive()) return;
          record.status = "idle";
          this.watch(state);
        });
      }
    }).then(() => {
      // Loaded or not, the page now gets the rules that fit, and the
      // controls say what happened.
      if (alive()) this.watch(state);
    });
    return !first;
  }

  // Whether the rules given to a page may name the typeface: the page has
  // the plugin's copy, or the computer has one of its own, which the rules
  // name next.
  usable(state, page, entry) {
    return this.record(state, page, entry).status === "loaded" || this.fonts.has(this.installed(), entry.name);
  }

  // Typefaces that failed are offered again. True when there was any.
  // In every page of every reader, with a clean count of tries: the next
  // sync() sends for them.
  revive() {
    let any = false;
    for (let state of this.states.values()) {
      for (let known of state.typefaces.values()) {
        for (let record of known.values()) {
          if (record.status !== "failed") continue;
          record.status = "idle";
          record.tries = 0;
          any = true;
        }
      }
    }
    return any;
  }

  // Give a page every file of one of the plugin's typefaces, under the name
  // the rules know it by. page, win: the page and its window. The files
  // are made ready one after the other and put in the page together, so
  // that the text is not laid out once for each. Throws when a file cannot
  // be read, or when the page does not take one: nothing is then put in.
  // wanted: asked once the files are ready, which takes a moment, whether
  // the page is still to have them; a page tidied by stop() meanwhile
  // would otherwise keep them for good. Returns whether they were put in.
  async addTypeface(page, win, entry, wanted = () => this.running) {
    // In quotes: a name with a figure in it, like "Source Serif 4", is not taken otherwise.
    let family = '"' + this.fonts.ALIAS + entry.name + '"';
    let faces = [];
    for (let file of entry.files) {
      let bytes = await this.fileBytes(file.path);
      faces.push(await this.loadFace(win, family, bytes, { style: file.style, weight: file.weight }));
    }
    if (!wanted()) return false;
    for (let face of faces) page.fonts.add(face);
    return true;
  }

  // One face for a page. The page can only use what belongs to it: it gets
  // a copy of the bytes, or, should it not take them, the same bytes as a
  // file of its own to fetch.
  // win: the window of the page. family: the name, in quotes. bytes: the
  // font file. descriptors: its style and its weight or weights. Returns
  // the face, ready to draw with but not yet in the page; throws, with what
  // the page said of each way, when it took neither. this.ways is set by
  // the runtime checks alone, to try one way without the other.
  async loadFace(win, family, bytes, descriptors) {
    let { Cu } = this;
    let problems = [];
    for (let way of this.ways || ["bytes", "file"]) {
      let url = null;
      try {
        let source;
        if (way === "bytes") source = Cu.cloneInto(bytes, win);
        else {
          // An address of the page's own for the bytes, good until it is
          // taken back below. The type is a label only, the same whatever
          // the file is.
          let blob = new win.Blob(Cu.cloneInto([bytes], win), Cu.cloneInto({ type: "font/woff2" }, win));
          url = win.URL.createObjectURL(blob);
          source = `url("${url}")`;
        }
        let face = new win.FontFace(family, source, Cu.cloneInto(descriptors, win));
        await this.within(face.load(), this.constructor.FONT_WAIT);
        return face;
      }
      catch (error) {
        // The page was closed meanwhile: the other way would fare no better.
        if (/dead object/.test(String(error))) throw error;
        problems.push(`${way}: ${error?.message || error}`);
      }
      finally {
        if (url) win.URL.revokeObjectURL(url);
      }
    }
    throw new Error(`ZotEpub: the page did not take ${family} (${problems.join("; ")})`);
  }

  // A promise that does not wait for ever.
  // It ends as the promise given does, or fails once so many milliseconds
  // have gone by without an answer.
  within(promise, milliseconds) {
    let late = this.Zotero.Promise.delay(milliseconds).then(() => {
      throw new Error(`no answer after ${milliseconds} ms`);
    });
    return Promise.race([promise, late]);
  }

  // Whether a page really draws with a family, asked of what lays the text
  // out: a word is put in the page for a moment, out of sight, and the
  // typeface used for it is looked up. Null when that cannot be told.
  // family: the name the page knows the typeface by, without quotes.
  // Returns true, false or null. A page that is not shown has nothing laid
  // out, and cannot tell: that is no failure.
  drawn(page, family) {
    let probe = null;
    try {
      // The platform's own means of looking into a page, which only a
      // window of Zotero itself has: it is borrowed from the main one.
      // Without it, or with no main window open, nothing can be told.
      let inspector = this.Zotero.getMainWindow()?.InspectorUtils;
      if (!inspector || !page.body) return null;
      probe = page.createElement("span");
      probe.setAttribute("aria-hidden", "true");
      probe.style.cssText = `position: fixed; left: 0; top: 0; opacity: 0; pointer-events: none; white-space: nowrap; font: 16px "${family}", monospace;`;
      probe.textContent = "Hamburgefonstiv";
      page.body.append(probe);
      let range = page.createRange();
      range.selectNodeContents(probe);
      // The faces the word is drawn with, each by the name the page asked
      // for it under: fixed-width type, named second, shows when the
      // typeface is not there.
      let used = [...inspector.getUsedFontFaces(range, 4)].map(face => String(face.CSSFamilyName || ""));
      if (!used.length) return null;
      return used.some(name => this.fonts.fold(name) === this.fonts.fold(family));
    }
    catch (error) {
      return null;
    }
    finally {
      try {
        probe?.remove();
      }
      catch (error) {}
    }
  }

  // Take the plugin's typefaces out of a page: all of them, or one.
  // They are known by the start of their name, which no other typeface of
  // a page has (see ALIAS in fonts.js): those a book was given back stay.
  dropTypefaces(page, entry = null) {
    let wanted = entry ? this.fonts.ALIAS + entry.name : null;
    try {
      for (let face of [...page.fonts]) {
        let family = String(face.family).replace(/["']/g, "");
        if (wanted ? family === wanted : family.startsWith(this.fonts.ALIAS)) page.fonts.delete(face);
      }
    }
    catch (error) {
      if (!/dead object/.test(String(error))) this.Zotero.logError(error);
    }
  }

  // The typefaces the computer has. Asked again now and then: one can be
  // installed while Zotero runs.
  // Returns the names of the families, as the platform lists them; the
  // list is kept for a minute. Should the platform refuse, the last list
  // serves, or an empty one.
  installed() {
    let now = Date.now();
    if (!this.families || now - this.familiesAt > 60000) {
      this.familiesAt = now;
      try {
        let { classes, interfaces } = this.Components;
        this.families = classes["@mozilla.org/gfx/fontenumerator;1"].createInstance(interfaces.nsIFontEnumerator).EnumerateAllFonts();
      }
      catch (error) {
        this.Zotero.logError(error);
        this.families = this.families || [];
      }
    }
    return this.families;
  }

  // What to tell the reader about the typeface chosen: that the book cannot
  // be shown in it, or that it is shown in the computer's copy of it and
  // not the plugin's. Null when all is well.
  // Returns { text, warning, reason }: the words to show, whether they
  // tell of a book not shown as asked, and what the page said went wrong,
  // for whoever points at the words.
  fontStatus(state) {
    let { fonts, text } = this;
    let font = this.settingsOf(state).font;
    if (!font) return null;
    let entry = fonts.bundled(font);
    if (!entry) {
      if (fonts.has(this.installed(), fonts.family(font))) return null;
      return { text: text.fontAbsent.replace("{name}", fonts.label(font)), warning: true, reason: "" };
    }
    let reason = this.fontReason(state);
    if (!reason) return null;
    if (fonts.has(this.installed(), entry.name)) return { text: text.fontCopy.replace("{name}", entry.name), warning: false, reason };
    return { text: text.fontFailed.replace("{name}", entry.name), warning: true, reason };
  }

  // The same, when the book is not shown in the typeface at all: empty otherwise.
  // Not used by the plugin itself: it is there for Zotero's console and
  // for the runtime checks.
  fontProblem(state) {
    let status = this.fontStatus(state);
    return status?.warning ? status.text : "";
  }

  // Why the plugin's typeface in use is not in a page of this reader, as
  // the page itself said it: empty when it is there.
  fontReason(state) {
    let entry = this.fonts.bundled(this.settingsOf(state).font);
    if (!entry) return "";
    for (let view of this.views(state)) {
      let record = state.typefaces.get(view._iframeDocument)?.get(entry.id);
      if (record && record.status !== "loaded" && record.reason) return record.reason;
    }
    return "";
  }

  // ---- Controls ----

  // The mode the reader is in decides which settings have an effect.
  // Returns { paged, columns }: whether the book is read page by page, and
  // whether in two columns. Read from the view last used (_lastView, in a
  // split view) or the first one, through flowMode and spreadMode, where 1
  // stands for two columns: all of it the reader's own. Were it to change,
  // the sliders for the top and bottom margins and for the gap would show
  // as having no effect, and could not be moved.
  mode(state) {
    let internal = state.reader._internalReader;
    let view = internal?._lastView || internal?._primaryView;
    let paged = view?.flowMode === "paginated";
    return { paged, columns: paged && view?.spreadMode === 1 };
  }

  // The line spacing the open book has, in hundredths of its text size:
  // where the slider stands while Zotero decides.
  // Brought onto the steps of the slider and within its limits. Null when
  // it cannot be measured: no page yet, or a spacing that is no number.
  measured(state) {
    try {
      let internal = state.reader._internalReader;
      let page = (internal?._lastView || internal?._primaryView)?._iframeDocument;
      // The text as a whole: a paragraph could be in italics, whose spacing Zotero sets a little apart.
      let node = page?.querySelector("replaced-body");
      if (!node) return null;
      let computed = page.defaultView.getComputedStyle(node);
      let ratio = parseFloat(computed.lineHeight) / parseFloat(computed.fontSize);
      if (!Number.isFinite(ratio)) return null;
      let [least, most, step] = this.layout.LIMITS.leading;
      return Math.min(most, Math.max(least, Math.round(ratio * 100 / step) * step));
    }
    catch (error) {
      return null;
    }
  }

  // Put the controls in the reader's appearance popup while it is open, and
  // show the current settings in them. Called at every sync().
  // The popup is the reader's own, found by the class it gives it; it is
  // made anew each time it opens, and so are the controls. Under another
  // class the popup would not be found: the settings would still hold, and
  // those of the popup could only be changed in Zotero's configuration editor.
  popup(state) {
    let doc = state.doc;
    let popup = doc.querySelector(".appearance-popup");
    let group = doc.getElementById(this.constructor.GROUP_ID);
    // The popup is closed, or is another one than the controls were made
    // for: a slider of theirs that was still held will never be let go, and
    // the value it was left at is stored now.
    if (this.unsaved === state && (!popup || group?.parentNode !== popup)) this.keep();
    if (!popup) return;
    // No controls yet in this popup, or controls left over from another one.
    if (!group || group.parentNode !== popup) {
      group?.remove();
      // The look of the controls is given to the reader's page once, and
      // stays there until the plugin stops.
      if (!doc.getElementById(this.constructor.UI_STYLE_ID)) {
        let style = doc.createElement("style");
        style.id = this.constructor.UI_STYLE_ID;
        style.textContent = this.constructor.UI_CSS;
        doc.head.append(style);
      }
      state.fontsOpen = false;
      state.query = "";
      group = this.build(state, popup);
      // After the reader's own text settings, before the split view and the themes.
      // .reflowable-appearance is the reader's name for those settings; a
      // book laid out by its publisher has none, and the controls then go
      // to the end of the popup, as they would under another name.
      let anchor = popup.querySelector(".reflowable-appearance")?.closest(".appearance-popup > *");
      if (anchor) anchor.after(group);
      else popup.append(group);
    }
    this.refresh(state, group);
  }

  // Make the controls: the name of the plugin with the choice between all
  // books and this one, a notice, a line for each setting that is changed
  // while reading, and the way to the others. Returns the element that
  // holds them all, not yet in the page.
  // state: the reader they are for. popup: the reader's popup, looked at
  // for what to imitate. Nothing here shows a value: refresh() does. Every
  // control says what it changes by an attribute (data-setting, data-value,
  // data-pair), and a few listeners on the whole read it there. They go
  // with the element when the popup closes.
  build(state, popup) {
    let doc = state.doc;
    let text = this.text;
    let { LIMITS, OPTIONAL, PRESETS, TEXT_PRESETS, ALIGNS, PARAGRAPHS } = this.layout;
    // An element, with its class and its words if any.
    let make = (name, className, content) => {
      let node = doc.createElement(name);
      if (className) node.className = className;
      if (content !== undefined) node.textContent = content;
      return node;
    };
    // The reader moves the focus itself among its controls. The Tab key
    // goes from one stop to the next: a stop is what carries the reader's
    // mark, data-tabstop. The arrow keys go through what a stop holds: the
    // elements of it that carry a tabindex. Both are copied from one of the
    // reader's own sliders, whatever they are at the time, and both or
    // neither: in a popup that has no slider, or should the reader mark
    // its controls otherwise, ours are reached with the Tab key alone.
    let model = popup.querySelector("input[type=range]");
    let marks = model?.hasAttribute("data-tabstop") && model.hasAttribute("tabindex")
      ? { stop: model.getAttribute("data-tabstop"), item: model.getAttribute("tabindex") } : null;
    // A stop of the Tab key. The reader's mark is kept beside it, and given
    // by refresh() for as long as the stop can be reached: the reader goes
    // to whatever carries its mark, shown or not.
    let stop = node => {
      if (marks) node.dataset.zelStop = marks.stop;
      return node;
    };
    // What the focus can be on: a stop by itself, or one of those it holds.
    let item = node => {
      if (marks) node.setAttribute("tabindex", marks.item);
      return node;
    };
    // A control that is a stop by itself.
    let focusable = node => stop(item(node));
    // A row of buttons of which one is in use: one stop, as the reader's
    // own rows are. entries: each a value and the words for it. tips: more
    // words for some values, shown when a button is pointed at.
    let buttons = (setting, label, entries, tips = {}) => {
      let row = stop(make("div", "zel-choice"));
      row.dataset.setting = setting;
      row.setAttribute("role", "group");
      row.setAttribute("aria-label", label);
      for (let [value, name] of entries) {
        let button = item(make("button", "", name));
        button.type = "button";
        button.dataset.value = value;
        if (tips[value]) button.title = tips[value];
        row.append(button);
      }
      return row;
    };
    // A line of the controls: a name on the left, and beside it what it names.
    let line = (label, ...named) => {
      let row = make("div", "zel-line");
      row.append(make("label", "", label), ...named);
      return row;
    };
    // Such a line for a row of buttons.
    let choice = (label, setting, entries, tips) => line(label, buttons(setting, label, entries, tips));
    // A slider for one of the numbers of layout.js, between its limits:
    // its name, the slider, and room for its value, to be put in a row
    // that carries the name of the setting.
    let slider = (key, tip) => {
      let [least, most, step] = LIMITS[key];
      let input = focusable(make("input"));
      input.type = "range";
      input.id = "epub-layout-" + key;
      input.min = least;
      // One step past the widest line stands for no limit.
      input.max = key === "width" ? most + step : most;
      input.step = step;
      let label = make("label", "", text[key]);
      label.htmlFor = input.id;
      if (tip) label.title = tip;
      return { label, input, value: make("span", "value") };
    };
    // A small mark that turns to say open or closed. It is a drawing, not
    // a word to be read out.
    let turning = () => {
      let mark = make("span", "mark", "▼");
      mark.setAttribute("aria-hidden", "true");
      return mark;
    };

    // "group" is the class the reader gives each part of its popup: ours
    // takes it, to be set apart from the others as they are from one another.
    let group = make("div", "group");
    group.id = this.constructor.GROUP_ID;
    // The name of the plugin, and whether what follows is for this book alone.
    let scope = buttons("scope", text.scope, ["all", "book"].map(name => [name, text.scopes[name]]), text.scopeTips);
    scope.classList.add("zel-scope");
    let head = make("div", "zel-line zel-head");
    head.append(make("span", "zel-title", this.constructor.NAME), scope);
    group.append(head);
    // Said in place of the controls, for a book they cannot change.
    let notice = make("p", "zel-notice");
    notice.setAttribute("role", "note");
    notice.hidden = true;
    group.append(notice);
    // The lines, which that notice takes the place of.
    let body = make("div", "zel-body");
    group.append(body);

    // ---- The text ----
    body.append(choice(text.preset, "textPreset", Object.keys(TEXT_PRESETS).map(name => [name, text.textPresets[name]]), text.textPresetTips));

    // The typeface: a button with the name of the one in use, which opens,
    // under its line, a search field above a list of names.
    let fontButton = focusable(make("button", "zel-font-button"));
    fontButton.type = "button";
    fontButton.id = "epub-layout-font";
    fontButton.setAttribute("aria-expanded", "false");
    fontButton.setAttribute("aria-controls", "epub-layout-fonts");
    fontButton.append(make("span", "name"), turning());
    let fontLabel = make("label", "", text.font);
    fontLabel.htmlFor = fontButton.id;
    let fontPanel = make("div", "zel-font-panel");
    fontPanel.hidden = true;
    let search = focusable(make("input", "zel-font-search"));
    search.type = "text";
    search.id = "epub-layout-font-search";
    search.placeholder = text.fontSearch;
    search.setAttribute("aria-label", text.fontSearch);
    search.spellcheck = false;
    // The reader moves among the names with the arrow keys, as within any of its stops.
    let list = stop(make("div", "zel-font-list"));
    list.id = "epub-layout-fonts";
    list.setAttribute("role", "listbox");
    list.setAttribute("aria-label", text.font);
    fontPanel.append(search, list);
    // Said when the book cannot be shown in the typeface chosen.
    let fontNote = make("p", "zel-font-note");
    fontNote.setAttribute("role", "status");
    fontNote.hidden = true;
    let fontLine = make("div", "zel-line zel-font");
    fontLine.append(fontLabel, fontButton, fontNote, fontPanel);
    body.append(fontLine);

    // The line spacing: a slider, its value, and the way back to Zotero's.
    let leading = slider("leading", text.leadingTip);
    // Zotero's own button for going back to its value, when the popup has one.
    // It is copied as it stands at that moment, for its drawing, and found
    // by the classes the reader gives it; failing that, a plain arrow
    // serves. Its words, and whether it shows, are then ours.
    let reset = popup.querySelector(".reflowable-appearance .row button.toolbar-button")?.cloneNode(true);
    if (reset) reset.removeAttribute("data-tabstop");
    else reset = make("button", "toolbar-button", "↺");
    focusable(reset);
    reset.type = "button";
    reset.classList.add("zel-reset", "hidden");
    reset.setAttribute("aria-label", text.leadingReset);
    reset.title = text.leadingReset;
    let slide = make("div", "zel-slide");
    slide.append(leading.input, leading.value, reset);
    let leadingLine = make("div", "zel-line zel-row");
    leadingLine.dataset.setting = "leading";
    leadingLine.append(leading.label, slide);
    body.append(leadingLine);

    body.append(choice(text.align, "align", ALIGNS.map(name => [name, text.alignChoices[name]]), text.alignTips));
    body.append(choice(text.paragraphs, "paragraphs", PARAGRAPHS.map(name => [name, text.paragraphChoices[name]]), text.paragraphTips));

    // ---- The margins ----
    // Three presets, and, put away until asked for, a slider for each of
    // the four numbers a preset sets.
    let margins = choice(text.margins, "preset", Object.keys(PRESETS).map(name => [name, text.presets[name]]), text.presetTips);
    let more = focusable(make("button", "zel-more"));
    more.type = "button";
    more.title = text.customTip;
    more.setAttribute("aria-expanded", "false");
    more.setAttribute("aria-controls", "epub-layout-margins");
    more.append(turning(), make("span", "", text.custom));
    let rows = make("div", "zel-rows");
    rows.id = "epub-layout-margins";
    rows.hidden = true;
    for (let key of ["side", "block", "gap", "width"]) {
      let parts = slider(key, key === "width" ? text.widthTip : "");
      let row = make("div", "zel-row");
      row.dataset.setting = key;
      row.append(parts.label, parts.input, parts.value);
      rows.append(row);
    }
    margins.append(more, rows);
    body.append(margins);

    // ---- The colours ----
    // One stop, as a row of buttons is. Each pair is shown in its own
    // colours; its name, where it comes from and how far apart its colours
    // are show when it is pointed at, and its name is what is read out.
    let swatches = stop(make("div", "zel-swatches"));
    swatches.setAttribute("role", "group");
    swatches.setAttribute("aria-label", text.coloursLabel);
    for (let pair of this.colours.PAIRS) {
      let swatch = item(make("button", "zel-swatch", "Aa"));
      swatch.type = "button";
      swatch.dataset.pair = pair.name;
      swatch.style.backgroundColor = pair.background;
      swatch.style.color = pair.foreground;
      let contrast = this.colours.contrast(pair.background, pair.foreground).toLocaleString(this.locale, { maximumFractionDigits: 1 });
      swatch.setAttribute("aria-label", text.colours[pair.name]);
      swatch.title = text.colours[pair.name] + " — " + text.colourTips[pair.name] + " " + text.colourContrast.replace("{n}", contrast);
      swatches.append(swatch);
    }
    let tints = line(text.coloursLabel, swatches);
    // What a click does, and for what: said when the name is pointed at.
    tints.firstChild.title = text.coloursNote;
    body.append(tints);

    // The way to the settings that are chosen once, in Zotero's settings window.
    let link = focusable(make("button", "zel-link", text.more));
    link.type = "button";
    link.title = text.moreTip;
    group.append(link);

    this.fillFonts(state, group);

    // The setting a slider stands for, with the value it is at.
    let fromInput = input => {
      let key = input.closest(".zel-row").dataset.setting;
      let value = Number(input.value);
      if (key === "width" && value > LIMITS.width[1]) value = 0;
      return { [key]: value };
    };
    // While a slider moves, the book follows; the value is kept when it is let go.
    group.addEventListener("input", event => {
      if (event.target.type === "range") this.set(fromInput(event.target), { save: false, state });
      // Something typed in the search field: the list is made again.
      else if (event.target === search) {
        state.query = search.value;
        this.fillFonts(state, group);
        this.refresh(state, group);
      }
    });
    group.addEventListener("change", event => {
      if (event.target.type === "range") this.set(fromInput(event.target), { state });
    });
    group.addEventListener("keydown", event => {
      // From the search field: down into the names, or straight to the first one found.
      if (event.target !== search) return;
      let first = list.querySelector(".zel-font-option");
      if (event.key === "ArrowDown" && first) {
        event.preventDefault();
        first.focus();
      }
      else if (event.key === "Enter" && first && state.query.trim()) {
        event.preventDefault();
        this.set({ font: first.dataset.value }, { state });
      }
    });
    // A click, on whatever it fell: a swatch, a button of a row, the button
    // that opens the list of typefaces, a name in that list, the arrow that
    // gives the line spacing back to Zotero, the button that shows the
    // sliders of the margins, or the way to Zotero's settings.
    group.addEventListener("click", event => {
      let target = event.target;
      let swatch = target.closest?.(".zel-swatch");
      if (swatch) {
        // Storing a theme takes a moment: what goes wrong then is logged here.
        this.setPair(state, swatch.dataset.pair).catch(error => this.Zotero.logError(error));
        return;
      }
      let button = target.closest?.(".zel-choice button");
      if (button) {
        let setting = button.parentNode.dataset.setting;
        let value = button.dataset.value;
        if (setting === "scope") this.setScope(state, value);
        else if (setting === "preset") this.set(PRESETS[value], { state });
        else if (setting === "textPreset") this.setTextPreset(value, state);
        else this.set({ [setting]: value }, { state });
        return;
      }
      if (target.closest?.(".zel-font-button")) {
        state.fontsOpen = !state.fontsOpen;
        this.refresh(state, group);
        if (state.fontsOpen) list.querySelector("[aria-selected=true]")?.scrollIntoView({ block: "nearest" });
        return;
      }
      let option = target.closest?.(".zel-font-option");
      if (option) {
        this.set({ font: option.dataset.value }, { state });
        return;
      }
      let back = target.closest?.(".zel-reset");
      if (back) {
        let key = back.closest(".zel-row").dataset.setting;
        if (OPTIONAL.includes(key)) this.set({ [key]: 0 }, { state });
        return;
      }
      if (target.closest?.(".zel-more")) {
        this.showCustom(!this.custom);
        return;
      }
      if (target.closest?.(".zel-link")) this.openSettings();
    });
    return group;
  }

  // The names offered: the plugin's typefaces and the best of the
  // computer's, or, once something is typed, what the computer has by that name.
  // group: the controls, as build() made them. The list is emptied and
  // filled anew: when the controls are made, and at each letter typed in
  // the search field. Which name is the one in use is shown by refresh().
  fillFonts(state, group) {
    let doc = state.doc;
    let { text, fonts } = this;
    let list = group.querySelector(".zel-font-list");
    let nodes = [];
    // A line that names what follows, and a line to choose: a typeface, as
    // a setting, or "" for none of our own.
    let heading = label => {
      let node = doc.createElement("div");
      node.className = "zel-font-heading";
      node.textContent = label;
      nodes.push(node);
    };
    let option = (value, label) => {
      let node = doc.createElement("button");
      node.type = "button";
      node.className = "zel-font-option" + (value ? "" : " default");
      node.setAttribute("role", "option");
      node.setAttribute("tabindex", "-1");
      node.dataset.value = value;
      node.textContent = label || fonts.label(value);
      // Each name is written in its own typeface; one of the plugin's says what it is for.
      if (value) node.style.fontFamily = fonts.stack(value);
      let tip = value ? text.fontNotes[fonts.bundled(value)?.id] : text.fontDefaultTip;
      if (tip) node.title = tip;
      nodes.push(node);
    };
    let query = state.query.trim();
    if (query) {
      let found = fonts.search(this.installed(), query);
      heading(found.length ? text.fontFound : text.fontNone);
      for (let value of found) option(value);
    }
    else {
      option("", text.fontDefault);
      let { computer } = fonts.offered(this.installed());
      for (let kind of fonts.KINDS) {
        let ours = fonts.ofKind(kind);
        if (ours.length) heading(text.fontKinds[kind]);
        for (let value of ours) option(value);
      }
      // A typeface chosen by searching is still shown once the search is over.
      let current = this.settingsOf(state).font;
      if (current && !fonts.bundled(current) && !computer.some(name => fonts.fold(name) === fonts.fold(current))) computer.unshift(current);
      if (computer.length) heading(text.fontComputer);
      for (let name of computer) option(name);
    }
    list.replaceChildren(...nodes);
  }

  // The names of the plugin's typefaces are written in them: the reader's
  // own page needs the one in use for the button, and all of them once the
  // list is open.
  // They are given to the reader's own page as they are to the page of a
  // book, and kept account of in the same way; nothing waits for them, a
  // name is drawn in another typeface until its own has come.
  previews(state) {
    let { fonts } = this;
    let current = fonts.bundled(this.settingsOf(state).font);
    for (let entry of state.fontsOpen ? fonts.BUNDLED : [current]) {
      if (entry) this.typeface(state, state.doc, state.win, entry);
    }
  }

  // Show the current settings in the controls. Nothing is written that is
  // already there, so that watching the page does not feed itself.
  // Called at every sync() while the popup is open, and after a click that
  // only changes what the controls show. The controls are in the reader's
  // own page, which the plugin watches: a class or a word written again,
  // though unchanged, would be taken for a change, and bring this back.
  refresh(state, group) {
    let { text, layout, fonts } = this;
    let settings = this.settingsOf(state);
    let { paged, columns } = this.mode(state);
    // Three ways to write only what differs: a property of an element, an
    // attribute (null takes it away), and a class.
    let write = (node, property, value) => {
      if (node[property] !== value) node[property] = value;
    };
    let attribute = (node, name, value) => {
      if (value === null) {
        if (node.hasAttribute(name)) node.removeAttribute(name);
      }
      else if (node.getAttribute(name) !== value) node.setAttribute(name, value);
    };
    let toggle = (node, name, on) => {
      if (node.classList.contains(name) !== on) node.classList.toggle(name, on);
    };
    // A book laid out page by page by its publisher keeps that layout: the
    // controls give way to a few words saying so, and what was done for it.
    let fixed = this.views(state).some(view => view._isFixedLayout);
    let notice = group.querySelector(".zel-notice");
    let said = "";
    if (fixed) {
      let count = this.mended(state);
      said = text.fixedLayout;
      if (count) said += " " + (count === 1 ? text.fixedMended.one : text.fixedMended.many.replace("{n}", count));
    }
    write(notice, "textContent", said);
    write(notice, "hidden", !fixed);
    write(group.querySelector(".zel-body"), "hidden", fixed);
    // A book that cannot be named has no settings of its own to offer.
    write(group.querySelector(".zel-scope"), "hidden", fixed || !state.book);
    // The sliders of the margins, shown or put away.
    attribute(group.querySelector(".zel-more"), "aria-expanded", String(this.custom));
    write(group.querySelector(".zel-rows"), "hidden", !this.custom);
    // The way to Zotero's settings window, when there is one.
    write(group.querySelector(".zel-link"), "hidden", !this.reachable());

    // The sliders: where each stands, what is written beside it, and
    // whether it has an effect in the way the book is read now.
    for (let row of group.querySelectorAll(".zel-row")) {
      let key = row.dataset.setting;
      let input = row.querySelector("input");
      let limit = layout.LIMITS[key];
      let position = settings[key];
      let shown = text.pixels.replace("{n}", settings[key]);
      let off = key === "block" ? !paged : key === "gap" ? !columns : false;
      // No limit to the lines is one step past the widest, and says "Auto".
      if (key === "width") {
        if (!settings.width) position = limit[1] + limit[2];
        shown = settings.width ? text.characters.replace("{n}", layout.characters(settings.width)) : text.auto;
      }
      else if (key === "leading") {
        // While Zotero decides, the slider stands where the book's spacing is.
        if (!settings.leading) position = (fixed ? null : this.measured(state)) ?? Number(input.value);
        shown = settings.leading
          ? layout.spacing(settings.leading).toLocaleString(this.locale, { minimumFractionDigits: 2, maximumFractionDigits: 2 })
          : text.leadingZotero;
        toggle(row.querySelector(".zel-reset"), "hidden", !settings.leading);
      }
      // A slider being dragged is not pulled back by the value it just gave.
      if (state.doc.activeElement !== input || Number(input.value) !== position) write(input, "value", String(position));
      write(row.querySelector(".value"), "textContent", shown);
      write(input, "disabled", off);
      write(input, "title", off ? (key === "gap" ? text.onlyColumns : text.onlyPaged) : "");
      toggle(row, "off", off);
    }

    // The rows of buttons: which value of each is the one in use.
    let own = !!this.own(state);
    let active = {
      scope: this.scope(state),
      preset: layout.presetOf(settings),
      textPreset: this.textPreset(state),
      align: settings.align,
      paragraphs: settings.paragraphs
    };
    for (let button of group.querySelectorAll(".zel-choice button")) {
      let setting = button.parentNode.dataset.setting;
      let on = active[setting] === button.dataset.value;
      toggle(button, "active", on);
      attribute(button, "aria-pressed", String(on));
      // From the controls of a book that has settings of its own, a text
      // preset leaves alone what every book shares: its words say so.
      if (setting === "textPreset") write(button, "title", text.textPresetTips[button.dataset.value] + (own ? " " + text.presetOwn : ""));
    }
    // The swatch of the pair that is the reader's theme now, if it is one.
    let pair = this.pairOf(state);
    for (let swatch of group.querySelectorAll(".zel-swatch")) {
      let on = swatch.dataset.pair === pair;
      toggle(swatch, "active", on);
      attribute(swatch, "aria-pressed", String(on));
    }

    // The typeface: its name on the button, and its line in the list.
    let fontButton = group.querySelector(".zel-font-button");
    let name = fontButton.querySelector(".name");
    let label = settings.font ? fonts.label(settings.font) : text.fontDefault;
    write(name, "textContent", label);
    // The whole name, for one too long for the button.
    write(fontButton, "title", label);
    // The name is written in the typeface it names. What was last asked for
    // is kept beside it: the page gives the value back written its own
    // way, and comparing with that would never find it the same.
    let family = settings.font ? fonts.stack(settings.font) : "";
    if (name.dataset.family !== family) {
      name.dataset.family = family;
      name.style.fontFamily = family;
    }
    this.previews(state);
    // What there is to say of the typeface, under its name.
    let status = this.fontStatus(state);
    let note = group.querySelector(".zel-font-note");
    write(note, "textContent", status ? status.text : "");
    write(note, "title", status ? status.reason : "");
    toggle(note, "info", !!status && !status.warning);
    write(note, "hidden", !status);
    attribute(fontButton, "aria-expanded", String(state.fontsOpen));
    write(group.querySelector(".zel-font-panel"), "hidden", !state.fontsOpen);
    for (let option of group.querySelectorAll(".zel-font-option")) {
      let on = fonts.fold(option.dataset.value) === fonts.fold(settings.font);
      attribute(option, "aria-selected", String(on));
    }
    // Which of Zotero's own settings are replaced for now.
    // The look of the controls dims them in Zotero's part of the popup.
    attribute(group, "data-font", settings.font ? "" : null);
    attribute(group, "data-leading", settings.leading ? "" : null);

    // What cannot be reached is taken out of the reader's round of the
    // controls: a stop that is put away, inside something that is, or
    // switched off loses the reader's mark until it can be used again.
    // The Tab key would otherwise stay on the control before it for good.
    for (let node of group.querySelectorAll("[data-zel-stop]")) {
      let reached = !node.disabled && !node.classList.contains("hidden") && !node.closest("[hidden]");
      attribute(node, "data-tabstop", reached ? node.dataset.zelStop : null);
    }
  }

  // ---- The page of Zotero's settings ----

  // Add the plugin's page to Zotero's settings window: the settings that
  // are chosen once, for every book. Called once, by start().
  // Zotero.PreferencePanes is how Zotero lets a plugin add such a page; it
  // takes the page away by itself when the plugin stops, and answers a
  // moment later with the name it gave the page, which is needed to open
  // the window on it. Zotero.Utilities.Internal.openPreferences is its own
  // way of opening that window, which the link at the foot of the popup
  // uses. Without the first there is no page: those settings can then only
  // be changed in the configuration editor. Without the second the page is
  // there, and the popup has no link to it. Either is said once in the log.
  register() {
    let { Zotero, text } = this;
    let { src, script } = this.constructor.PANE;
    if (typeof Zotero.PreferencePanes?.register !== "function") {
      Zotero.logError(new Error(text.noPane.replace("{what}", "Zotero.PreferencePanes.register")));
      return;
    }
    if (typeof Zotero.Utilities?.Internal?.openPreferences !== "function") {
      Zotero.logError(new Error(text.noLink.replace("{what}", "Zotero.Utilities.Internal.openPreferences")));
    }
    // With no picture named, Zotero shows the plugin's icon beside the name.
    Promise.resolve()
      .then(() => Zotero.PreferencePanes.register({
        pluginID: this.pluginID, src: this.rootURI + src, label: this.constructor.NAME, scripts: [this.rootURI + script]
      }))
      .then(id => {
        // The plugin may have stopped meanwhile: Zotero then took the page away.
        if (!this.running || !id) return;
        this.paneID = id;
        // The link to the page shows in the popups that are open already.
        this.applyAll();
      })
      .catch(error => Zotero.logError(error));
  }

  // Whether Zotero's settings window can be opened on the plugin's page.
  reachable() {
    return !!this.paneID && typeof this.Zotero.Utilities?.Internal?.openPreferences === "function";
  }

  // Open Zotero's settings window on the plugin's page, or bring it to the
  // front when it is open already. True when Zotero was asked to.
  openSettings() {
    if (!this.reachable()) return false;
    this.Zotero.Utilities.Internal.openPreferences(this.paneID);
    return true;
  }

  // Fill in the plugin's page of Zotero's settings window, and tie its
  // controls to the settings. Called by pane.js each time Zotero has put
  // the page in a settings window, with root, the outermost element of
  // pane.xhtml.
  // The page says by attributes what goes where. data-zel-text names the
  // words of an element, as a path into strings.js ("pane.intro"), and
  // data-zel-tip those shown when it is pointed at. data-zel-setting, on a
  // group of radio buttons or on a check box, names what it changes. The
  // controls are of Zotero's own kind (XUL): a check box and a radio button
  // take their words as a label, and all say that they were used by an
  // event named "command".
  pane(root) {
    if (!this.running || !root || this.panes.has(root)) return;
    let words = path => String(path).split(".").reduce((found, key) => found?.[key], this.text);
    // In a paragraph, French keeps a quotation mark with the word it holds,
    // and a colon or a semicolon with the word before it: the space between
    // them becomes one at which no line is broken. The words of strings.js
    // have plain spaces, which is all that a label or a tooltip needs.
    let tied = said => said.replace(/« /g, "«\u00a0").replace(/ ([»:;?!])/g, "\u00a0$1");
    for (let node of root.querySelectorAll("[data-zel-text]")) {
      let said = words(node.getAttribute("data-zel-text"));
      if (typeof said !== "string") continue;
      if (["checkbox", "radio"].includes(node.localName)) node.setAttribute("label", said);
      else node.textContent = tied(said);
    }
    for (let node of root.querySelectorAll("[data-zel-tip]")) {
      let said = words(node.getAttribute("data-zel-tip"));
      if (typeof said === "string") node.setAttribute("tooltiptext", said);
    }
    // One listener for all the controls: the event of a radio button goes
    // up to its group, which is what names the setting.
    root.addEventListener("command", event => this.fromPane(event.target?.closest?.("[data-zel-setting]")));
    // When its window closes, or is loaded anew, Zotero sends each page an
    // event named "unload": from then on the page is no longer kept up to
    // date. It is the page's own event that is waited for; the window's
    // would come after Zotero has let go of what the page was made with.
    root.addEventListener("unload", () => this.panes.delete(root), { once: true });
    this.panes.add(root);
    this.showPane(root);
  }

  // A control of the settings page was used: the setting it stands for is
  // changed for every book, stored, and shown at once in the open books.
  // control: a group of radio buttons or a check box, as pane() describes them.
  fromPane(control) {
    if (!this.running || !control) return;
    let { FINISH } = this.layout;
    let setting = control.getAttribute("data-zel-setting");
    if (setting === "size") this.set({ size: control.value });
    else if (setting === "hyphenation") this.setHyphenation(control.value);
    // A finishing touch is on or off.
    else if (Object.hasOwn(FINISH, setting)) this.set({ [setting]: control.checked ? FINISH[setting] : "book" });
    // The repair has no place among the layout settings: start() listens
    // for it, and sees to the open books.
    else if (setting === this.constructor.REPAIR) this.Zotero.Prefs.set(this.constructor.PREF + setting, !!control.checked);
  }

  // Show the current settings in a settings page. Nothing is written that
  // is already there.
  showPane(root) {
    let { FINISH } = this.layout;
    for (let control of root.querySelectorAll("[data-zel-setting]")) {
      let setting = control.getAttribute("data-zel-setting");
      let value = setting === "size" ? this.settings.size : setting === "hyphenation" ? this.hyphenation() : null;
      if (value !== null) {
        if (control.value !== value) control.value = value;
        continue;
      }
      let on = Object.hasOwn(FINISH, setting) ? this.settings[setting] === FINISH[setting] : setting === this.constructor.REPAIR ? this.mending : null;
      if (on !== null && control.checked !== on) control.checked = on;
    }
  }

  // Bring the settings pages that are open up to date: called with every
  // change, from wherever it comes. A page whose window has gone without
  // a word is forgotten.
  showPanes() {
    for (let root of [...this.panes]) {
      try {
        if (this.Cu.isDeadWrapper(root)) this.panes.delete(root);
        else this.showPane(root);
      }
      catch (error) {
        this.panes.delete(root);
        if (!/dead object/.test(String(error))) this.Zotero.logError(error);
      }
    }
  }
};

// Under Node, for the tests, which hand the class stand-ins for Zotero and
// for its reader: in Zotero the class is found by its name.
if (typeof module !== "undefined") module.exports = EpubLayoutPlugin;
