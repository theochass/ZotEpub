/* SPDX-License-Identifier: AGPL-3.0-or-later */
// Brings the layout settings to Zotero's reader: their style rules go into
// the page of each open EPUB, and their controls into the reader's own
// appearance popup.
var EpubLayoutPlugin = class {
  static PREF = "epubLayout.";
  static KEYS = ["side", "block", "gap", "width", "paragraphs"];
  static STYLE_ID = "epub-layout-style";
  static GROUP_ID = "epub-layout-group";
  static UI_STYLE_ID = "epub-layout-ui";

  // The look of the controls, in the reader's own colours.
  static UI_CSS = `
#epub-layout-group .zel-rows { display: flex; flex-direction: column; gap: 12px; }
#epub-layout-group .zel-row { display: grid; grid-template-columns: 1fr minmax(5.2em, max-content); align-items: center; gap: 4px 8px; }
#epub-layout-group .zel-row label { grid-column: span 2; }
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
/* With these rows the popup can be taller than a small window: let it scroll. */
.appearance-popup:has(> #epub-layout-group) { max-height: calc(100% - 48px); box-sizing: border-box; overflow-y: auto; }
.appearance-popup:has(> #epub-layout-group) > * { flex-shrink: 0; }
`;

  constructor({ Zotero, Cu, pluginID, layout, strings }) {
    this.Zotero = Zotero;
    this.Cu = Cu;
    this.pluginID = pluginID;
    this.layout = layout;
    this.text = strings[String(Zotero.locale || "en").slice(0, 2).toLowerCase()] || strings.en;
    this.states = new Map();   // the window of a reader -> what is kept about it
    this.running = false;
    this.saving = false;
    this.settings = layout.normalize(layout.ORIGINAL);
    this.css = "";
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
    // The toolbar of a reader is drawn when it opens, and again each time
    // its state changes: the sign that there is something to look at.
    this.onToolbar = event => this.attach(event.reader);
    Zotero.Reader.registerEventListener("renderToolbar", this.onToolbar, this.pluginID);
    this.prefObservers = this.constructor.KEYS.map(key =>
      Zotero.Prefs.registerObserver(this.constructor.PREF + key, () => this.onPrefChange()));
    for (let reader of Zotero.Reader._readers || []) this.attach(reader);
  }

  stop() {
    let { Zotero } = this;
    this.running = false;
    Zotero.Reader.unregisterEventListener?.("renderToolbar", this.onToolbar);
    for (let symbol of this.prefObservers || []) Zotero.Prefs.unregisterObserver(symbol);
    this.prefObservers = [];
    // Leave every open book as Zotero lays it out.
    this.css = "";
    for (let state of this.states.values()) {
      try {
        let gone = this.closed(state);
        this.forget(state);
        if (gone) continue;
        for (let view of this.views(state)) this.dress(view, state.win);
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
    let raw = {};
    for (let key of this.constructor.KEYS) raw[key] = this.Zotero.Prefs.get(this.constructor.PREF + key);
    this.settings = this.layout.normalize(raw);
    this.css = this.layout.css(this.settings);
  }

  save() {
    // Zotero tells of each value as it is written: while several are, what
    // is stored is half old and half new, and must not be read back.
    this.saving = true;
    try {
      for (let key of this.constructor.KEYS) {
        if (this.Zotero.Prefs.get(this.constructor.PREF + key) !== this.settings[key]) {
          this.Zotero.Prefs.set(this.constructor.PREF + key, this.settings[key]);
        }
      }
    }
    finally {
      this.saving = false;
    }
  }

  // New values, shown at once in every open book; kept only when asked.
  set(changes, { save = true } = {}) {
    let next = this.layout.normalize({ ...this.settings, ...changes });
    let changed = JSON.stringify(next) !== JSON.stringify(this.settings);
    this.settings = next;
    this.css = this.layout.css(next);
    if (changed) this.applyAll();
    if (save) this.save();
  }

  // A setting changed elsewhere: the configuration editor, or a sync of settings.
  onPrefChange() {
    if (!this.running || this.saving) return;
    let before = JSON.stringify(this.settings);
    this.read();
    if (JSON.stringify(this.settings) !== before) this.applyAll();
  }

  applyAll() {
    for (let [win, state] of [...this.states]) {
      if (this.closed(state)) {
        this.forget(state);
        continue;
      }
      try {
        this.sync(state);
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
    try {
      state.observer?.disconnect();
    }
    catch (error) {}
    state.observer = null;
    this.states.delete(state.win);
  }

  attach(reader) {
    try {
      if (!this.running || !reader || reader._type !== "epub") return;
      let win = reader._iframeWindow;
      if (!win || this.Cu.isDeadWrapper(win)) return;
      let state = this.states.get(win);
      if (!state) {
        state = { reader, win, doc: null, observer: null, watching: false };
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
      if (!this.dress(view, state.win)) done = false;
    }
    this.popup(state);
    return done;
  }

  // Give the page of a view the rules for the current settings, or take them
  // away. False while the page, or a part of it, is not there yet.
  dress(view, win) {
    let page = view._iframeDocument;
    if (!page?.head || !page.body) return false;
    // A book written vertically, or laid out page by page by its publisher,
    // keeps Zotero's layout: the rules are for text that flows across.
    let css = view.flow?._isVertical || view._isFixedLayout ? "" : this.css;
    let id = this.constructor.STYLE_ID;
    let style = page.getElementById(id);
    if ((style ? style.textContent : "") !== css) {
      let change = () => {
        if (!css) {
          style?.remove();
          return;
        }
        if (!style) {
          style = page.createElement("style");
          style.id = id;
          page.head.append(style);
        }
        style.textContent = css;
      };
      if (view.flow && typeof view._keepPosition === "function") {
        // The reader's own way of changing the layout without losing the place.
        // It runs in the reader's own window, which must be allowed to call the change.
        view._keepPosition(this.Cu.exportFunction(change, win));
      }
      else {
        change();
      }
      if (view.flow) view._handleViewUpdate?.();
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
    return true;
  }

  // ---- Controls ----

  // The mode the reader is in decides which settings have an effect.
  mode(state) {
    let internal = state.reader._internalReader;
    let view = internal?._lastView || internal?._primaryView;
    let paged = view?.flowMode === "paginated";
    return { paged, columns: paged && view?.spreadMode === 1 };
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
    let { LIMITS, PRESETS, PARAGRAPHS } = this.layout;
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
    let choice = (label, setting, entries, tips = {}) => {
      let pick = make("div", "zel-pick");
      pick.append(make("label", "", label));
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
      pick.append(row);
      return pick;
    };

    let group = make("div", "group");
    group.id = this.constructor.GROUP_ID;
    group.append(choice(text.title, "preset", Object.keys(PRESETS).map(name => [name, text.presets[name]]), text.presetTips));

    let rows = make("div", "zel-rows");
    for (let key of ["side", "block", "gap", "width"]) {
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
      row.append(label, input, make("span", "value"));
      rows.append(row);
    }
    group.append(rows);
    group.append(choice(text.paragraphs, "paragraphs", PARAGRAPHS.map(name => [name, text.paragraphChoices[name]]), text.paragraphTips));

    let fromInput = input => {
      let key = input.closest(".zel-row").dataset.setting;
      let value = Number(input.value);
      if (key === "width" && value > LIMITS.width[1]) value = 0;
      return { [key]: value };
    };
    // While a slider moves, the book follows; the value is kept when it is let go.
    group.addEventListener("input", event => {
      if (event.target.type === "range") this.set(fromInput(event.target), { save: false });
    });
    group.addEventListener("change", event => {
      if (event.target.type === "range") this.set(fromInput(event.target));
    });
    group.addEventListener("click", event => {
      let button = event.target.closest?.(".zel-choice button");
      if (!button) return;
      let setting = button.parentNode.dataset.setting;
      if (setting === "preset") this.set(PRESETS[button.dataset.value]);
      else this.set({ [setting]: button.dataset.value });
    });
    return group;
  }

  // Show the current settings in the controls. Nothing is written that is
  // already there, so that watching the page does not feed itself.
  refresh(state, group) {
    let { settings, text, layout } = this;
    let { paged, columns } = this.mode(state);
    let write = (node, property, value) => {
      if (node[property] !== value) node[property] = value;
    };
    for (let row of group.querySelectorAll(".zel-row")) {
      let key = row.dataset.setting;
      let input = row.querySelector("input");
      let limit = layout.LIMITS[key];
      let position = key === "width" && !settings.width ? limit[1] + limit[2] : settings[key];
      // A slider being dragged is not pulled back by the value it just gave.
      if (state.doc.activeElement !== input || Number(input.value) !== position) write(input, "value", String(position));
      let shown = key === "width"
        ? (settings.width ? text.characters.replace("{n}", layout.characters(settings.width)) : text.auto)
        : text.pixels.replace("{n}", settings[key]);
      write(row.querySelector(".value"), "textContent", shown);
      let off = key === "block" ? !paged : key === "gap" ? !columns : false;
      write(input, "disabled", off);
      write(input, "title", off ? (key === "gap" ? text.onlyColumns : text.onlyPaged) : "");
      if (row.classList.contains("off") !== off) row.classList.toggle("off", off);
    }
    let active = { preset: layout.presetOf(settings), paragraphs: settings.paragraphs };
    for (let button of group.querySelectorAll(".zel-choice button")) {
      let on = active[button.parentNode.dataset.setting] === button.dataset.value;
      if (button.classList.contains("active") !== on) button.classList.toggle("active", on);
      let pressed = String(on);
      if (button.getAttribute("aria-pressed") !== pressed) button.setAttribute("aria-pressed", pressed);
    }
  }
};
