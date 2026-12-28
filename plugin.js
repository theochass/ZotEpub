/* SPDX-License-Identifier: AGPL-3.0-or-later */
// Brings the layout settings to Zotero's reader: their style rules go into
// the page of each open EPUB, and their controls into the reader's own
// appearance popup.
var EpubLayoutPlugin = class {
  static PREF = "epubLayout.";
  static KEYS = ["side", "block", "gap", "width", "font", "leading", "align", "hyphens", "paragraphs", "size", "headings", "figures", "rhythm"];
  // Whether a page is given the typefaces of its book that the reader does not find.
  static REPAIR = "repair";
  // Where the books that have settings of their own are kept.
  static BOOKS = "books";
  static TABS = ["text", "margins", "colours"];
  // Zotero's own settings for the theme its reader uses, by day and by night.
  static THEMES = { light: "reader.lightTheme", dark: "reader.darkTheme" };
  // Zotero's own setting for cutting words, shown here beside the others.
  static HYPHENATE = "reader.ebookHyphenate";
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
  // The first bytes of the font files a page can be given.
  static FONT_SIGNATURES = [0x774F4632, 0x774F4646, 0x00010000, 0x4F54544F, 0x74727565];

  // The look of the controls, in the reader's own colours.
  static UI_CSS = `
#epub-layout-group .hidden { visibility: hidden; }
#epub-layout-group [hidden] { display: none !important; }
#epub-layout-group .zel-notice { margin: 0; color: var(--fill-secondary); font-size: 12px; line-height: 1.4; }
#epub-layout-group .zel-toggles { gap: 4px; padding: 0; background: none; box-shadow: none; }
#epub-layout-group .zel-toggles button { background: var(--fill-quinary); border-color: transparent; }
#epub-layout-group .zel-swatches { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 6px; }
#epub-layout-group .zel-swatch { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 3px; min-width: 0; height: 50px; padding: 4px;
  border: 1px solid rgba(128, 128, 128, .35); border-radius: 6px; box-shadow: none; font: inherit; }
#epub-layout-group .zel-swatch .sample { font-family: Georgia, serif; font-size: 17px; line-height: 1; }
#epub-layout-group .zel-swatch .name { max-width: 100%; font-size: 10.5px; line-height: 1.2; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
#epub-layout-group .zel-swatch.active { outline: 2px solid var(--color-accent, #4072e5); outline-offset: 1px; }
#epub-layout-group .zel-swatch:focus-visible { box-shadow: 0 0 0 var(--width-focus-border) var(--color-focus-search); }
#epub-layout-group .zel-hint { margin: 0; color: var(--fill-secondary); font-size: 11px; line-height: 1.35; }
#epub-layout-group .zel-panel { display: flex; flex-direction: column; gap: 12px; }
#epub-layout-group .zel-panel[hidden] { display: none; }
#epub-layout-group .zel-rows { display: flex; flex-direction: column; gap: 12px; }
#epub-layout-group .zel-row { display: grid; grid-template-columns: 1fr minmax(5.2em, max-content); align-items: center; gap: 4px 8px; }
#epub-layout-group .zel-row label { grid-column: span 2; }
#epub-layout-group .zel-row.resettable { grid-template-columns: 1fr minmax(3.2em, max-content) max-content; }
#epub-layout-group .zel-row.resettable label { grid-column: span 3; }
#epub-layout-group .zel-row .zel-reset { width: 20px; height: 20px; padding: 0; }
#epub-layout-group .zel-row input[type=range] { width: 100%; margin: 0; }
#epub-layout-group .zel-row input[type=range]:focus-visible { box-shadow: 0 0 0 var(--width-focus-border) var(--color-focus-search); }
#epub-layout-group .zel-row .value { text-align: end; font-variant-numeric: tabular-nums; -moz-user-select: none; user-select: none; }
#epub-layout-group .zel-row.off label, #epub-layout-group .zel-row.off .value { color: var(--fill-tertiary); }
#epub-layout-group .zel-pick { display: flex; flex-direction: column; gap: 4px; }
#epub-layout-group .zel-choice { display: flex; height: 22px; padding: 1px; border-radius: 6px; background: var(--fill-quinary);
  box-shadow: 0 0 2px 0 rgba(0, 0, 0, .05) inset, 0 0 4px 0 rgba(0, 0, 0, .05) inset; }
#epub-layout-group .zel-choice button { flex: 1; min-width: 0; height: 20px; padding: 0 4px; border: .5px solid transparent; border-radius: 6px;
  background: unset; box-shadow: none; color: var(--fill-primary); font: inherit; text-align: center; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
#epub-layout-group .zel-choice button.active { background: var(--material-button, #fff); border-color: var(--fill-senary, rgba(0, 0, 0, .02));
  box-shadow: 0 .5px 2.5px rgba(0, 0, 0, .3), 0 0 0 .5px rgba(0, 0, 0, .05); }
#epub-layout-group .zel-choice button:focus-visible { box-shadow: 0 0 0 var(--width-focus-border) var(--color-focus-search); }
#epub-layout-group .zel-tabs button { font-weight: 600; }
#epub-layout-group .zel-font-button { display: flex; align-items: center; justify-content: space-between; gap: 8px; width: 100%; height: 28px; padding: 0 8px;
  border: var(--material-border-quarternary, .5px solid rgba(0, 0, 0, .1)); border-radius: 6px; background: var(--material-button, #fff); box-shadow: none;
  color: var(--fill-primary); font: inherit; text-align: start; }
#epub-layout-group .zel-font-button:focus-visible { box-shadow: 0 0 0 var(--width-focus-border) var(--color-focus-search); }
#epub-layout-group .zel-font-button .name { flex: 1; min-width: 0; font-size: 15px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
#epub-layout-group .zel-font-button .mark { flex: none; color: var(--fill-secondary); font-size: 10px; transition: transform .1s; }
#epub-layout-group .zel-font-button[aria-expanded=true] .mark { transform: rotate(180deg); }
#epub-layout-group .zel-font-note { margin: 0; color: var(--accent-orange, #c4601d); font-size: 11px; line-height: 1.35; }
#epub-layout-group .zel-font-note.info { color: var(--fill-secondary); }
#epub-layout-group .zel-font-note[hidden] { display: none; }
#epub-layout-group .zel-pick.off label, #epub-layout-group .zel-pick.off .zel-choice { opacity: .45; }
#epub-layout-group .zel-pick[hidden] { display: none; }
#epub-layout-group .zel-font-panel { display: flex; flex-direction: column; gap: 4px; }
#epub-layout-group .zel-font-panel[hidden] { display: none; }
#epub-layout-group .zel-font-list { display: flex; flex-direction: column; max-height: 264px; padding: 2px; overflow-y: auto; border-radius: 6px; background: var(--fill-quinary); }
#epub-layout-group .zel-font-heading { flex: none; padding: 6px 8px 2px; color: var(--fill-secondary); font-size: 11px; }
#epub-layout-group .zel-font-option { flex: none; height: 26px; padding: 0 8px; border: 0; border-radius: 4px; background: none; box-shadow: none;
  color: var(--fill-primary); font-size: 15px; text-align: start; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
#epub-layout-group .zel-font-option.default { font: inherit; }
#epub-layout-group .zel-font-option:hover { background: var(--fill-quinary); }
#epub-layout-group .zel-font-option[aria-selected=true] { background: var(--color-accent, #4072e5); color: #fff; }
#epub-layout-group .zel-font-option:focus-visible { box-shadow: 0 0 0 var(--width-focus-border) var(--color-focus-search) inset; }
/* A setting of Zotero's that one of these replaces is dimmed while it has no effect. */
.appearance-popup:has(#epub-layout-group[data-leading]) .reflowable-appearance .row:has(#line-height),
.appearance-popup:has(#epub-layout-group[data-font]) .reflowable-appearance > :has(#use-original-font) { opacity: .4; }
/* With these rows the popup can be taller than a small window: let it scroll. */
.appearance-popup:has(> #epub-layout-group) { max-height: calc(100% - 48px); box-sizing: border-box; overflow-y: auto; }
.appearance-popup:has(> #epub-layout-group) > * { flex-shrink: 0; }
`;

  constructor({ Zotero, Components, ChromeUtils, pluginID, rootURI, layout, books, files, colours, strings }) {
    this.Zotero = Zotero;
    this.Components = Components;
    this.ChromeUtils = ChromeUtils;
    this.Cu = Components?.utils;
    this.pluginID = pluginID;
    this.rootURI = rootURI;
    this.layout = layout;
    this.bookStore = books;
    this.bookFiles = files;
    this.colours = colours;
    this.mending = true;
    this.fonts = layout.fonts;
    this.locale = String(Zotero.locale || "en");
    this.text = strings[this.locale.slice(0, 2).toLowerCase()] || strings.en;
    this.states = new Map();   // the window of a reader -> what is kept about it
    this.files = new Map();    // a file of the plugin -> its bytes, once asked for
    this.families = null;      // the typefaces the computer has, once asked for
    this.familiesAt = 0;
    this.running = false;
    this.saving = false;
    this.settings = layout.normalize(layout.ORIGINAL);   // what every book shares
    this.books = new Map();    // a book -> the settings it has of its own
    this.composed = new Map(); // settings -> the rules they make, once made
    this.tab = this.constructor.TABS[0];
  }

  // What this Zotero lacks that the plugin is built on.
  missing() {
    let lacking = [];
    if (typeof this.Zotero.Reader?.registerEventListener !== "function") lacking.push("Zotero.Reader.registerEventListener");
    if (typeof this.Cu?.exportFunction !== "function") lacking.push("Components.utils.exportFunction");
    return lacking;
  }

  start() {
    let { Zotero } = this;
    this.running = true;
    this.read();
    this.mending = Zotero.Prefs.get(this.constructor.PREF + this.constructor.REPAIR) !== false;
    let tab = Zotero.Prefs.get(this.constructor.PREF + "tab");
    if (this.constructor.TABS.includes(tab)) this.tab = tab;
    // The toolbar of a reader is drawn when it opens, and again each time
    // its state changes: the sign that there is something to look at.
    this.onToolbar = event => this.attach(event.reader);
    Zotero.Reader.registerEventListener("renderToolbar", this.onToolbar, this.pluginID);
    this.prefObservers = [...this.constructor.KEYS, this.constructor.BOOKS].map(key =>
      Zotero.Prefs.registerObserver(this.constructor.PREF + key, () => this.onPrefChange()));
    // Zotero applies its own setting itself: only the controls have to follow.
    this.prefObservers.push(Zotero.Prefs.registerObserver(this.constructor.HYPHENATE, () => this.running && this.applyAll()));
    // A theme chosen, here or in Zotero's own row: the controls show which.
    for (let name of Object.values(this.constructor.THEMES)) {
      this.prefObservers.push(Zotero.Prefs.registerObserver(name, () => this.running && this.applyAll()));
    }
    this.prefObservers.push(Zotero.Prefs.registerObserver(this.constructor.PREF + this.constructor.REPAIR, () => {
      this.mending = Zotero.Prefs.get(this.constructor.PREF + this.constructor.REPAIR) !== false;
      if (this.running) this.applyAll();
    }));
    for (let reader of Zotero.Reader._readers || []) this.attach(reader);
  }

  stop() {
    let { Zotero } = this;
    this.running = false;
    Zotero.Reader.unregisterEventListener?.("renderToolbar", this.onToolbar);
    for (let symbol of this.prefObservers || []) Zotero.Prefs.unregisterObserver(symbol);
    this.prefObservers = [];
    // Leave every open book as Zotero lays it out: with the plugin no longer
    // running, a page is given no rules.
    for (let state of this.states.values()) {
      try {
        let gone = this.closed(state);
        this.forget(state);
        if (gone) continue;
        for (let view of this.views(state)) {
          this.dress(state, view);
          this.unmark(view);
        }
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

  read() {
    let { Zotero, layout } = this;
    let raw = {};
    for (let key of this.constructor.KEYS) raw[key] = Zotero.Prefs.get(this.constructor.PREF + key);
    this.settings = layout.normalize(raw);
    this.books = this.bookStore.parse(Zotero.Prefs.get(this.constructor.PREF + this.constructor.BOOKS), entry => layout.normalize(entry));
  }

  // The rules that settings make: with the typeface chosen, and without it
  // for a page that cannot have it. Made once for each set of values.
  rules(settings) {
    let key = JSON.stringify(settings);
    let made = this.composed.get(key);
    if (!made) {
      if (this.composed.size >= 60) this.composed.clear();
      let css = this.layout.css(settings);
      made = { css, plain: settings.font ? this.layout.css({ ...settings, font: "" }) : css };
      this.composed.set(key, made);
    }
    return made;
  }

  // Zotero tells of each value as it is written: while several are, what is
  // stored is half old and half new, and must not be read back.
  storing(write) {
    this.saving = true;
    try {
      write();
    }
    finally {
      this.saving = false;
    }
  }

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

  saveBooks() {
    let { Zotero } = this;
    let name = this.constructor.PREF + this.constructor.BOOKS;
    let text = this.books.size ? this.bookStore.serialize(this.books) : "";
    this.storing(() => {
      if (Zotero.Prefs.get(name) !== text) Zotero.Prefs.set(name, text);
    });
  }

  // ---- A book's own settings ----

  // What names the book a reader shows; empty when that cannot be told.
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
  own(state) {
    let entry = state?.book ? this.books.get(state.book) : null;
    return entry?.on ? entry : null;
  }

  // The settings in effect in a reader: its book's own, or those every book shares.
  settingsOf(state) {
    return this.own(state)?.settings || this.settings;
  }

  // Whether the controls of a reader change this book alone, or all books.
  scope(state) {
    return this.own(state) ? "book" : "all";
  }

  // Give a book settings of its own, which start as those it had; or have
  // it follow the others again, its own being kept aside for another time.
  setScope(state, scope) {
    if (!state?.book || this.scope(state) === scope) return;
    let entry = this.books.get(state.book);
    if (scope === "book") {
      this.books.set(state.book, { settings: entry ? entry.settings : { ...this.settings }, on: true, at: Date.now() });
    }
    else if (entry) this.books.set(state.book, { ...entry, on: false });
    this.saveBooks();
    this.applyAll();
  }

  // New values, shown at once: in every open book, or, from the controls of
  // a book that has settings of its own, in that book. Kept only when asked.
  set(changes, { save = true, state = null } = {}) {
    let own = this.own(state);
    let current = own ? own.settings : this.settings;
    let next = this.layout.normalize({ ...current, ...changes });
    let changed = JSON.stringify(next) !== JSON.stringify(current);
    if (own) this.books.set(state.book, { settings: next, on: true, at: changed ? Date.now() : own.at });
    else this.settings = next;
    // Choosing a typeface, even the same again, gives one that failed another chance.
    let revived = "font" in changes && this.revive();
    if (changed || revived) this.applyAll();
    if (!save) return;
    if (own) this.saveBooks();
    else this.save();
  }

  // A setting changed elsewhere: the configuration editor, or a sync of settings.
  onPrefChange() {
    if (!this.running || this.saving) return;
    let seen = () => JSON.stringify([this.settings, [...this.books]]);
    let before = seen();
    this.read();
    if (seen() !== before) this.applyAll();
  }

  // How words are cut at the end of a line: not at all, as Zotero does, or
  // more sparingly. The first is Zotero's own setting, for every book; the
  // last is ours.
  hyphenation(state = null) {
    if (this.Zotero.Prefs.get(this.constructor.HYPHENATE) === false) return "none";
    return this.settingsOf(state).hyphens;
  }

  setHyphenation(value, state = null) {
    let { Zotero } = this;
    let allowed = value !== "none";
    if (Zotero.Prefs.get(this.constructor.HYPHENATE) !== allowed) Zotero.Prefs.set(this.constructor.HYPHENATE, allowed);
    if (allowed) this.set({ hyphens: value }, { state });
    else this.applyAll();
  }

  // The name of the text preset in effect, if any.
  textPreset(state = null) {
    // What was chosen for cutting words counts only while words are cut.
    let effective = { ...this.settingsOf(state), hyphens: this.hyphenation(state) === "limited" ? "limited" : "normal" };
    return this.layout.presetOf(effective, this.layout.TEXT_PRESETS);
  }

  setTextPreset(name, state = null) {
    let preset = this.layout.TEXT_PRESETS[name];
    if (!preset) return;
    // A preset that asks for fewer cut words needs words to be cut at all.
    if (preset.hyphens === "limited") this.setHyphenation("limited", state);
    this.set(preset, { state });
  }

  showTab(name) {
    if (!this.constructor.TABS.includes(name) || name === this.tab) return;
    this.tab = name;
    this.Zotero.Prefs.set(this.constructor.PREF + "tab", name);
    this.applyAll();
  }

  applyAll() {
    for (let [win, state] of [...this.states]) {
      if (this.closed(state)) {
        this.forget(state);
        continue;
      }
      try {
        // A typeface on its way, or marks still to put: the watch sees to them.
        if (!this.sync(state)) this.watch(state);
      }
      catch (error) {
        if (!this.wentAway(state, error)) this.Zotero.logError(error);
      }
    }
  }

  // ---- Readers ----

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
  wentAway(state, error) {
    if (!/dead object/.test(String(error))) return false;
    this.forget(state);
    return true;
  }

  // Stop watching a reader. Once its tab is closed, what was kept of it can
  // no longer be touched: that must not keep the other readers from being reached.
  forget(state) {
    for (let observer of [state.observer, ...state.sections.values()]) {
      try {
        observer?.disconnect();
      }
      catch (error) {}
    }
    state.observer = null;
    state.sections.clear();
    this.states.delete(state.win);
  }

  attach(reader) {
    try {
      if (!this.running || !reader || reader._type !== "epub") return;
      let win = reader._iframeWindow;
      if (!win || this.Cu.isDeadWrapper(win)) return;
      let state = this.states.get(win);
      if (!state) {
        state = {
          reader, win, doc: null, observer: null, watching: false,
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
  async watch(state) {
    if (state.watching) {
      state.again = true;
      return;
    }
    state.watching = true;
    try {
      for (let tries = 0; tries < 400 && this.running; tries++) {
        if (this.closed(state)) {
          this.forget(state);
          return;
        }
        let done = false;
        try {
          done = this.sync(state);
        }
        catch (error) {
          if (!this.wentAway(state, error)) this.Zotero.logError(error);
          return;
        }
        if (done && !state.again) return;
        state.again = false;
        await this.Zotero.Promise.delay(50);
      }
    }
    finally {
      state.watching = false;
    }
  }

  views(state) {
    let internal = state.reader._internalReader;
    return internal ? [internal._primaryView, internal._secondaryView].filter(Boolean) : [];
  }

  // Bring one reader up to date. True once nothing is left to wait for.
  sync(state) {
    let internal = state.reader._internalReader;
    let doc = state.win.document;
    if (!internal || !doc?.body) return false;
    if (state.doc !== doc) {
      state.observer?.disconnect();
      state.doc = doc;
      // The popup opening, a split view appearing, a choice changing in the
      // popup: all of them change the reader's own page.
      state.observer = new state.win.MutationObserver(() => this.watch(state));
      state.observer.observe(doc.body, { childList: true, subtree: true, attributes: true, attributeFilter: ["class"] });
    }
    let done = !!internal._primaryView;
    for (let view of this.views(state)) {
      this.repair(state, view);
      if (!this.dress(state, view)) done = false;
    }
    this.popup(state);
    return done;
  }

  // The reader's own way of changing the layout without losing the place.
  // It runs in the reader's own window, which must be allowed to call the change.
  keeping(state, view, change) {
    if (view.flow && typeof view._keepPosition === "function") view._keepPosition(this.Cu.exportFunction(change, state.win));
    else change();
    if (view.flow) view._handleViewUpdate?.();
  }

  // Give the page of a view the rules for the current settings, or take them
  // away. False while the page, or something the rules need, is not there yet.
  dress(state, view) {
    let page = view._iframeDocument;
    if (!page?.head || !page.body) return false;
    // A book written vertically, or laid out page by page by its publisher,
    // keeps Zotero's layout: the rules are for text that flows across.
    let settings = this.settingsOf(state);
    let rules = this.rules(settings);
    let css = !this.running || view.flow?._isVertical || view._isFixedLayout ? "" : rules.css;
    let id = this.constructor.STYLE_ID;
    let style = page.getElementById(id);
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
    if (marks) {
      let found = this.mark(state, view);
      // No sections yet: the book is still being put in its page.
      if (found === null) done = false;
      else if (found && view.flow) view._handleViewUpdate?.();
    }
    // Highlights are drawn in a closed-off part of the page, which takes a rule of its own.
    let layer = page.getElementById("annotation-overlay")?.shadowRoot;
    let cut = layer?.getElementById(id);
    if (!css) {
      cut?.remove();
      return true;
    }
    if (!layer) return false;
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
  mark(state, view) {
    let page = view._iframeDocument;
    let { KEEP_ALIGN, ALIGNED, PARAGRAPH_MARK, MONO_MARK, MONO_CANDIDATES } = this.layout;
    let { MARKED, STYLE_ID } = this.constructor;
    let sections = page.body.querySelector(":scope > .sections");
    if (!sections) return null;
    let pageWindow = page.defaultView;
    if (!state.sections.has(page)) {
      let arrived = () => {
        try {
          if (this.running && this.layout.needsMarks(this.settingsOf(state)) && this.mark(state, view) && view.flow) view._handleViewUpdate?.();
        }
        catch (error) {
          if (!/dead object/.test(String(error))) this.Zotero.logError(error);
        }
      };
      let observer = new pageWindow.MutationObserver(this.Cu.exportFunction(arrived, pageWindow));
      observer.observe(sections, this.Cu.cloneInto({ childList: true }, pageWindow));
      state.sections.set(page, observer);
    }
    let fresh = [...sections.querySelectorAll(`:scope > .section-container:not([${MARKED}])`)];
    if (!fresh.length) return false;
    let style = page.getElementById(STYLE_ID);
    if (style) style.disabled = true;
    try {
      for (let section of fresh) {
        for (let node of section.querySelectorAll(`replaced-body :is(${ALIGNED})`)) {
          let computed = pageWindow.getComputedStyle(node);
          let align = computed.textAlign;
          let away = computed.direction === "rtl" ? /left|end/ : /right|end/;
          if (/center/.test(align) || away.test(align)) node.setAttribute(KEEP_ALIGN, "");
        }
        for (let node of this.layout.paragraphs(section.querySelector("replaced-body"))) node.setAttribute(PARAGRAPH_MARK, "");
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
  unmark(view) {
    let { KEEP_ALIGN, PARAGRAPH_MARK, MONO_MARK } = this.layout;
    let { MARKED } = this.constructor;
    let sections = [...(view._sectionRenderers || [])].map(renderer => renderer?.container).filter(Boolean);
    for (let section of sections) {
      for (let name of [KEEP_ALIGN, PARAGRAPH_MARK, MONO_MARK]) {
        for (let node of section.querySelectorAll(`[${name}]`)) node.removeAttribute(name);
      }
      section.removeAttribute(MARKED);
    }
  }

  // ---- Colours ----

  // Zotero's setting for the theme a reader shows now: the one for the
  // night when the reader is in its dark colours, by its own choice or the
  // computer's, and the one for the day otherwise.
  themePref(state) {
    let { light, dark } = this.constructor.THEMES;
    let forced = state.reader._internalReader?._state?.colorScheme;
    if (forced === "dark" || forced === "light") return forced === "dark" ? dark : light;
    return state.win.matchMedia?.("(prefers-color-scheme: dark)").matches ? dark : light;
  }

  // The pair of colours a reader shows, if it is one of those offered here.
  pairOf(state) {
    return this.colours.named(String(this.Zotero.Prefs.get(this.themePref(state)) || ""));
  }

  // Put a pair of colours to use: it joins the themes of Zotero's reader,
  // unless it is among them already, and is chosen as a click in Zotero's
  // own row of themes chooses one. Zotero then shows it in every reader.
  async setPair(state, name) {
    let { Zotero, colours } = this;
    let pair = colours.PAIRS.find(one => one.name === name);
    if (!pair) return;
    let library = Zotero.Libraries.userLibraryID;
    let next = colours.added(Zotero.SyncedSettings.get(library, colours.SETTING), colours.theme(pair, this.text.colours[name]));
    // The reader must know the theme before it is told to use it.
    if (next) await Zotero.SyncedSettings.set(library, colours.SETTING, next);
    if (!this.running || this.closed(state)) return;
    Zotero.Prefs.set(this.themePref(state), colours.id(name));
    this.applyAll();
  }

  // ---- The typefaces of a book ----

  // What the reader holds of the book shown in a view, by where each file
  // is in the book: see files.js. Null until the reader has it all.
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
  repair(state, view) {
    try {
      let page = view._iframeDocument;
      if (!page?.fonts || !view._iframeWindow) return;
      let known = state.mended.get(page);
      if (!this.running || !this.mending) {
        if (known) this.unmend(state, page);
        return;
      }
      if (!known) state.mended.set(page, known = { sheets: -1, index: null, faces: new Map(), waiting: false });
      // Until the reader has drawn the whole book more sheets can come, also
      // after the watch has stopped: look once more when it is done.
      if (!view.initialized && !known.waiting && view.initializedPromise) {
        known.waiting = true;
        Promise.resolve(view.initializedPromise).then(() => this.running && this.watch(state), () => {});
      }
      let sheets = [...page.adoptedStyleSheets, ...page.styleSheets];
      if (sheets.length === known.sheets) return;
      if (!known.index) known.index = this.held(view);
      if (!known.index) return;
      known.sheets = sheets.length;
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
        }
      };
      for (let sheet of sheets) {
        try {
          look(sheet.cssRules);
        }
        catch (error) {
          // A sheet from elsewhere than the book, which cannot be read.
        }
      }
      if (wanted.length) this.mend(state, view, known, wanted);
    }
    catch (error) {
      if (!this.wentAway(state, error)) this.Zotero.logError(error);
    }
  }

  // Make the typefaces wanted, and put them in the page together once they
  // can be drawn with: the text is then laid out anew only once.
  async mend(state, view, known, wanted) {
    let page = view._iframeDocument;
    let pageWindow = view._iframeWindow;
    let { Cu } = this;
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
      if (!this.running || !this.mending || this.closed(state) || state.mended.get(page) !== known) return;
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
      if (!this.wentAway(state, error)) this.Zotero.logError(error);
    }
  }

  // Take back the typefaces given to a page, or to every page of a reader.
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
  wholeFont(bytes) {
    if (!bytes || !(bytes.byteLength >= 48)) return false;
    let view = new DataView(bytes);
    let signature = view.getUint32(0);
    if (!this.constructor.FONT_SIGNATURES.includes(signature)) return false;
    let packed = signature === 0x774F4632 || signature === 0x774F4646;
    return !packed || view.getUint32(8) === bytes.byteLength;
  }

  // The bytes of a font file of the plugin, read once. A reading that
  // failed is not kept: the file is asked for again the next time.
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

  async readPackaged(path) {
    let { classes, interfaces } = this.Components;
    let io = classes["@mozilla.org/network/io-service;1"].getService(interfaces.nsIIOService);
    let uri = io.newURI(this.rootURI + path);
    let take = (stream, size) => {
      let binary = classes["@mozilla.org/binaryinputstream;1"].createInstance(interfaces.nsIBinaryInputStream);
      binary.setInputStream(stream);
      let bytes = new ArrayBuffer(size);
      let read = binary.readArrayBuffer(size, bytes);
      binary.close();
      if (read !== size) throw new Error(`${read} bytes read of ${size}`);
      return bytes;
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
    stream.init(file, 0x01, 0, 0);
    return take(stream, file.fileSize);
  }

  // What is known of one of the plugin's typefaces in a page.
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
  typeface(state, page, win, entry) {
    let record = this.record(state, page, entry);
    if (record.status === "loaded" || record.status === "failed") return true;
    if (record.status === "loading") return record.tries > 1;
    record.status = "loading";
    record.tries++;
    let first = record.tries === 1;
    let alive = () => this.running && this.states.get(state.win) === state;
    this.addTypeface(page, win, entry).then(async () => {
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
      if (/dead object/.test(String(error))) return;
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

  async addTypeface(page, win, entry) {
    // In quotes: a name with a figure in it, like "Source Serif 4", is not taken otherwise.
    let family = '"' + this.fonts.ALIAS + entry.name + '"';
    let faces = [];
    for (let file of entry.files) {
      let bytes = await this.fileBytes(file.path);
      faces.push(await this.loadFace(win, family, bytes, { style: file.style, weight: file.weight }));
    }
    for (let face of faces) page.fonts.add(face);
  }

  // One face for a page. The page can only use what belongs to it: it gets
  // a copy of the bytes, or, should it not take them, the same bytes as a
  // file of its own to fetch.
  async loadFace(win, family, bytes, descriptors) {
    let { Cu } = this;
    let problems = [];
    for (let way of this.ways || ["bytes", "file"]) {
      let url = null;
      try {
        let source;
        if (way === "bytes") source = Cu.cloneInto(bytes, win);
        else {
          let blob = new win.Blob(Cu.cloneInto([bytes], win), Cu.cloneInto({ type: "font/woff2" }, win));
          url = win.URL.createObjectURL(blob);
          source = `url("${url}")`;
        }
        let face = new win.FontFace(family, source, Cu.cloneInto(descriptors, win));
        await this.within(face.load(), this.constructor.FONT_WAIT);
        return face;
      }
      catch (error) {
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
  within(promise, milliseconds) {
    let late = this.Zotero.Promise.delay(milliseconds).then(() => {
      throw new Error(`no answer after ${milliseconds} ms`);
    });
    return Promise.race([promise, late]);
  }

  // Whether a page really draws with a family, asked of what lays the text
  // out: a word is put in the page for a moment, out of sight, and the
  // typeface used for it is looked up. Null when that cannot be told.
  drawn(page, family) {
    let probe = null;
    try {
      let inspector = this.Zotero.getMainWindow()?.InspectorUtils;
      if (!inspector || !page.body) return null;
      probe = page.createElement("span");
      probe.setAttribute("aria-hidden", "true");
      probe.style.cssText = `position: fixed; left: 0; top: 0; opacity: 0; pointer-events: none; white-space: nowrap; font: 16px "${family}", monospace;`;
      probe.textContent = "Hamburgefonstiv";
      page.body.append(probe);
      let range = page.createRange();
      range.selectNodeContents(probe);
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
  mode(state) {
    let internal = state.reader._internalReader;
    let view = internal?._lastView || internal?._primaryView;
    let paged = view?.flowMode === "paginated";
    return { paged, columns: paged && view?.spreadMode === 1 };
  }

  // The line spacing the open book has, in hundredths of its text size:
  // where the slider stands while Zotero decides.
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

  popup(state) {
    let doc = state.doc;
    let popup = doc.querySelector(".appearance-popup");
    if (!popup) return;
    let group = doc.getElementById(this.constructor.GROUP_ID);
    if (!group || group.parentNode !== popup) {
      group?.remove();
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
      let anchor = popup.querySelector(".reflowable-appearance")?.closest(".appearance-popup > *");
      if (anchor) anchor.after(group);
      else popup.append(group);
    }
    this.refresh(state, group);
  }

  build(state, popup) {
    let doc = state.doc;
    let text = this.text;
    let { LIMITS, OPTIONAL, PRESETS, TEXT_PRESETS, ALIGNS, PARAGRAPHS, SIZES, FINISH } = this.layout;
    let make = (name, className, content) => {
      let node = doc.createElement(name);
      if (className) node.className = className;
      if (content !== undefined) node.textContent = content;
      return node;
    };
    // The reader moves the focus itself among its controls: take the marks it uses.
    let model = popup.querySelector("input[type=range]");
    let focusable = node => {
      for (let name of ["tabindex", "data-tabstop"]) {
        if (model?.hasAttribute(name)) node.setAttribute(name, model.getAttribute(name));
      }
      return node;
    };
    let buttons = (setting, label, entries, tips = {}) => {
      let row = make("div", "zel-choice");
      row.dataset.setting = setting;
      row.setAttribute("role", "group");
      row.setAttribute("aria-label", label);
      for (let [value, name] of entries) {
        let button = focusable(make("button", "", name));
        button.type = "button";
        button.dataset.value = value;
        if (tips[value]) button.title = tips[value];
        row.append(button);
      }
      return row;
    };
    let choice = (label, setting, entries, tips) => {
      let pick = make("div", "zel-pick");
      pick.append(make("label", "", label), buttons(setting, label, entries, tips));
      return pick;
    };
    let slider = (key, tip) => {
      let [least, most, step] = LIMITS[key];
      let row = make("div", "zel-row");
      row.dataset.setting = key;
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
      row.append(label, input, make("span", "value"));
      return row;
    };

    let group = make("div", "group");
    group.id = this.constructor.GROUP_ID;
    // Said in place of the controls, for a book they cannot change.
    let notice = make("p", "zel-notice");
    notice.setAttribute("role", "note");
    notice.hidden = true;
    group.append(notice);
    // Whether what follows is for this book alone.
    let scope = choice(text.scope, "scope", ["all", "book"].map(name => [name, text.scopes[name]]), text.scopeTips);
    scope.classList.add("zel-scope");
    group.append(scope);
    let tabs = buttons("tab", text.tabsLabel, this.constructor.TABS.map(name => [name, text.tabs[name]]));
    tabs.classList.add("zel-tabs");
    group.append(tabs);

    // ---- The text ----
    let words = make("div", "zel-panel");
    words.dataset.panel = "text";
    words.append(choice(text.presetsLabel, "textPreset", Object.keys(TEXT_PRESETS).map(name => [name, text.textPresets[name]]), text.textPresetTips));

    let fontPick = make("div", "zel-pick zel-font");
    let fontButton = focusable(make("button", "zel-font-button"));
    fontButton.type = "button";
    fontButton.id = "epub-layout-font";
    fontButton.setAttribute("aria-expanded", "false");
    fontButton.setAttribute("aria-controls", "epub-layout-fonts");
    fontButton.append(make("span", "name"), make("span", "mark", "▼"));
    let fontLabel = make("label", "", text.font);
    fontLabel.htmlFor = fontButton.id;
    let fontPanel = make("div", "zel-font-panel");
    fontPanel.hidden = true;
    let search = focusable(make("input", "zel-font-search hidden"));
    search.type = "text";
    search.id = "epub-layout-font-search";
    search.placeholder = text.fontSearch;
    search.setAttribute("aria-label", text.fontSearch);
    search.spellcheck = false;
    // The reader moves among the names with the arrow keys, as within any of its groups.
    let list = make("div", "zel-font-list hidden");
    list.id = "epub-layout-fonts";
    list.setAttribute("role", "listbox");
    list.setAttribute("aria-label", text.font);
    if (model?.hasAttribute("data-tabstop")) list.setAttribute("data-tabstop", model.getAttribute("data-tabstop"));
    fontPanel.append(search, list);
    // Said when the book cannot be shown in the typeface chosen.
    let fontNote = make("p", "zel-font-note");
    fontNote.setAttribute("role", "status");
    fontNote.hidden = true;
    fontPick.append(fontLabel, fontButton, fontNote, fontPanel);
    words.append(fontPick);
    let size = choice(text.size, "size", SIZES.map(name => [name, text.sizeChoices[name]]), text.sizeTips);
    size.classList.add("zel-size");
    words.append(size);

    let leading = slider("leading", text.leadingTip);
    leading.classList.add("resettable");
    // Zotero's own button for going back to its value, when the popup has one.
    let reset = popup.querySelector(".reflowable-appearance .row button.toolbar-button")?.cloneNode(true);
    if (!reset) reset = focusable(make("button", "toolbar-button", "↺"));
    reset.type = "button";
    reset.classList.add("zel-reset", "hidden");
    reset.setAttribute("aria-label", text.leadingReset);
    reset.title = text.leadingReset;
    leading.append(reset);
    let rows = make("div", "zel-rows");
    rows.append(leading);
    words.append(rows);

    words.append(choice(text.align, "align", ALIGNS.map(name => [name, text.alignChoices[name]]), text.alignTips));
    words.append(choice(text.hyphens, "hyphenation", ["none", "normal", "limited"].map(name => [name, text.hyphenChoices[name]]), text.hyphenTips));
    words.append(choice(text.paragraphs, "paragraphs", PARAGRAPHS.map(name => [name, text.paragraphChoices[name]]), text.paragraphTips));
    // Each of these is on or off by itself.
    let finish = choice(text.finish, "finish", Object.keys(FINISH).map(name => [name, text.finishChoices[name]]), text.finishTips);
    finish.querySelector(".zel-choice").classList.add("zel-toggles");
    words.append(finish);
    group.append(words);

    // ---- The margins ----
    let margins = make("div", "zel-panel");
    margins.dataset.panel = "margins";
    margins.append(choice(text.presetsLabel, "preset", Object.keys(PRESETS).map(name => [name, text.presets[name]]), text.presetTips));
    rows = make("div", "zel-rows");
    for (let key of ["side", "block", "gap", "width"]) rows.append(slider(key, key === "width" ? text.widthTip : ""));
    margins.append(rows);
    group.append(margins);

    // ---- The colours ----
    let tints = make("div", "zel-panel");
    tints.dataset.panel = "colours";
    let pairs = make("div", "zel-pick");
    pairs.append(make("label", "", text.coloursLabel));
    let swatches = make("div", "zel-swatches");
    swatches.setAttribute("role", "group");
    swatches.setAttribute("aria-label", text.coloursLabel);
    for (let pair of this.colours.PAIRS) {
      // Each is shown in its own colours, with how far apart they are.
      let swatch = focusable(make("button", "zel-swatch"));
      swatch.type = "button";
      swatch.dataset.pair = pair.name;
      swatch.style.backgroundColor = pair.background;
      swatch.style.color = pair.foreground;
      let contrast = this.colours.contrast(pair.background, pair.foreground).toLocaleString(this.locale, { maximumFractionDigits: 1 });
      swatch.title = text.colourTips[pair.name] + " " + text.colourContrast.replace("{n}", contrast);
      swatch.append(make("span", "sample", "Aa"), make("span", "name", text.colours[pair.name]));
      swatches.append(swatch);
    }
    pairs.append(swatches);
    tints.append(pairs, make("p", "zel-hint", text.coloursNote));
    group.append(tints);

    this.fillFonts(state, group);

    let fromInput = input => {
      let key = input.closest(".zel-row").dataset.setting;
      let value = Number(input.value);
      if (key === "width" && value > LIMITS.width[1]) value = 0;
      return { [key]: value };
    };
    // While a slider moves, the book follows; the value is kept when it is let go.
    group.addEventListener("input", event => {
      if (event.target.type === "range") this.set(fromInput(event.target), { save: false, state });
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
    group.addEventListener("click", event => {
      let target = event.target;
      let swatch = target.closest?.(".zel-swatch");
      if (swatch) {
        this.setPair(state, swatch.dataset.pair).catch(error => this.Zotero.logError(error));
        return;
      }
      let button = target.closest?.(".zel-choice button");
      if (button) {
        let setting = button.parentNode.dataset.setting;
        let value = button.dataset.value;
        if (setting === "tab") this.showTab(value);
        else if (setting === "scope") this.setScope(state, value);
        else if (setting === "preset") this.set(PRESETS[value], { state });
        else if (setting === "textPreset") this.setTextPreset(value, state);
        else if (setting === "hyphenation") this.setHyphenation(value, state);
        else if (setting === "finish") this.set({ [value]: this.settingsOf(state)[value] === FINISH[value] ? "book" : FINISH[value] }, { state });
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
      }
    });
    return group;
  }

  // The names offered: the plugin's typefaces and the best of the
  // computer's, or, once something is typed, what the computer has by that name.
  fillFonts(state, group) {
    let doc = state.doc;
    let { text, fonts } = this;
    let list = group.querySelector(".zel-font-list");
    let nodes = [];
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
  previews(state) {
    let { fonts } = this;
    let current = fonts.bundled(this.settingsOf(state).font);
    for (let entry of state.fontsOpen ? fonts.BUNDLED : [current]) {
      if (entry) this.typeface(state, state.doc, state.win, entry);
    }
  }

  // Show the current settings in the controls. Nothing is written that is
  // already there, so that watching the page does not feed itself.
  refresh(state, group) {
    let { text, layout, fonts } = this;
    let settings = this.settingsOf(state);
    let { paged, columns } = this.mode(state);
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
    write(group.querySelector(".zel-tabs"), "hidden", fixed);
    for (let panel of group.querySelectorAll(".zel-panel")) write(panel, "hidden", fixed || panel.dataset.panel !== this.tab);

    for (let row of group.querySelectorAll(".zel-row")) {
      let key = row.dataset.setting;
      let input = row.querySelector("input");
      let limit = layout.LIMITS[key];
      let position = settings[key];
      let shown = text.pixels.replace("{n}", settings[key]);
      let off = key === "block" ? !paged : key === "gap" ? !columns : false;
      if (key === "width") {
        if (!settings.width) position = limit[1] + limit[2];
        shown = settings.width ? text.characters.replace("{n}", layout.characters(settings.width)) : text.auto;
      }
      else if (key === "leading") {
        // While Zotero decides, the slider stands where the book's spacing is.
        if (!settings.leading) position = (this.tab === "text" ? this.measured(state) : null) ?? Number(input.value);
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

    let active = {
      tab: this.tab,
      scope: this.scope(state),
      preset: layout.presetOf(settings),
      textPreset: this.textPreset(state),
      size: settings.size,
      align: settings.align,
      hyphenation: this.hyphenation(state),
      paragraphs: settings.paragraphs
    };
    // A book that cannot be named has no settings of its own to offer.
    // Nor do the colours, which are Zotero's own setting for everything its reader shows.
    write(group.querySelector(".zel-scope"), "hidden", fixed || !state.book || this.tab === "colours");
    let pair = this.pairOf(state);
    for (let swatch of group.querySelectorAll(".zel-swatch")) {
      let on = swatch.dataset.pair === pair;
      toggle(swatch, "active", on);
      attribute(swatch, "aria-pressed", String(on));
    }
    // How typefaces are sized says nothing while none is chosen.
    let sizing = group.querySelector(".zel-size");
    toggle(sizing, "off", !settings.font);
    write(sizing, "title", settings.font ? "" : text.sizeNoFont);
    for (let button of group.querySelectorAll(".zel-choice button")) {
      let setting = button.parentNode.dataset.setting;
      let on = setting === "finish" ? settings[button.dataset.value] === layout.FINISH[button.dataset.value] : active[setting] === button.dataset.value;
      toggle(button, "active", on);
      attribute(button, "aria-pressed", String(on));
    }

    // The typeface: its name on the button, and its line in the list.
    let fontButton = group.querySelector(".zel-font-button");
    let name = fontButton.querySelector(".name");
    write(name, "textContent", settings.font ? fonts.label(settings.font) : text.fontDefault);
    let family = settings.font ? fonts.stack(settings.font) : "";
    if (name.dataset.family !== family) {
      name.dataset.family = family;
      name.style.fontFamily = family;
    }
    this.previews(state);
    let status = this.fontStatus(state);
    let note = group.querySelector(".zel-font-note");
    write(note, "textContent", status ? status.text : "");
    write(note, "title", status ? status.reason : "");
    toggle(note, "info", !!status && !status.warning);
    write(note, "hidden", !status);
    attribute(fontButton, "aria-expanded", String(state.fontsOpen));
    write(group.querySelector(".zel-font-panel"), "hidden", !state.fontsOpen);
    // What cannot be reached is taken out of the reader's round of the controls.
    toggle(group.querySelector(".zel-font-search"), "hidden", !state.fontsOpen);
    toggle(group.querySelector(".zel-font-list"), "hidden", !state.fontsOpen);
    for (let option of group.querySelectorAll(".zel-font-option")) {
      let on = fonts.fold(option.dataset.value) === fonts.fold(settings.font);
      attribute(option, "aria-selected", String(on));
    }
    // Which of Zotero's own settings are replaced for now.
    attribute(group, "data-font", settings.font ? "" : null);
    attribute(group, "data-leading", settings.leading ? "" : null);
  }
};
