// SPDX-License-Identifier: AGPL-3.0-or-later
// plugin.js, as far as it runs without Zotero. Stand-ins take the place of
// Zotero, of a reader and of the pages of a book, each holding only what the
// plugin asks of it. Covered here: what the plugin does when the reader is
// not as it expects, when something ends while it waits, and what it stores
// and marks. How a page then looks is for the checks of tests/runtime.
const test = require("node:test");
const assert = require("node:assert/strict");
const Plugin = require("../plugin.js");
const Layout = require("../layout.js");
const Books = require("../books.js");
const Files = require("../files.js");
const Colours = require("../colours.js");
const Strings = require("../strings.js");

// One turn of the event loop, and a few: long enough for what was started to go on.
const tick = () => new Promise(resolve => setImmediate(resolve));
const settle = async (turns = 30) => {
  for (let turn = 0; turn < turns; turn++) await tick();
};

// Zotero: stored settings in a map, a log, and the themes of its reader, which are known a moment
// after they are written only, as in Zotero itself. Whoever asked to be told of a stored setting is
// told at the very moment it is written, as in Zotero too. The pages that plugins add to its
// settings window are listed in panes, each named a moment after it was handed over, and what its
// settings window was opened on in opened.
function zotero() {
  let prefs = new Map(), synced = new Map(), logged = [], observers = new Map(), panes = [], opened = [];
  return {
    locale: "en-US", prefs, synced, logged, panes, opened,
    logError: error => { logged.push(String(error?.message ?? error)); },
    Prefs: {
      get: name => prefs.get(name),
      set: (name, value) => {
        prefs.set(name, value);
        for (let observer of [...observers.values()]) if (observer.name === name) observer.told();
      },
      registerObserver: (name, told) => {
        let symbol = Symbol("observer");
        observers.set(symbol, { name, told });
        return symbol;
      },
      unregisterObserver: symbol => { observers.delete(symbol); }
    },
    PreferencePanes: {
      register: async options => {
        await tick();
        panes.push(options);
        return "pane-" + panes.length;
      }
    },
    Utilities: { Internal: { openPreferences: id => { opened.push(id); } } },
    // A pause ends at the next turn; the long one that guards a typeface on its way never ends here.
    Promise: { delay: milliseconds => milliseconds >= 5000 ? new Promise(() => {}) : tick() },
    Reader: { _readers: [], registerEventListener() {}, unregisterEventListener() {} },
    Libraries: { userLibraryID: 1 },
    Items: { get: () => null },
    SyncedSettings: {
      get: (library, name) => synced.has(name) ? synced.get(name) : null,
      set: async (library, name, value) => {
        await tick();
        synced.set(name, value);
      }
    },
    getMainWindow: () => null
  };
}

// The platform under Zotero: its tools for the objects of a page, which here are plain objects (one
// marked dead stands for a page that was closed), and its services, by the names they are asked for.
function platform(services = {}) {
  return {
    utils: { exportFunction: one => one, cloneInto: one => one, isDeadWrapper: one => !!one?.dead },
    isSuccessCode: () => true,
    interfaces: new Proxy({}, { get: (target, name) => name }),
    classes: new Proxy({}, { get: (target, contract) => ({ getService: () => services[contract], createInstance: () => services[contract] }) })
  };
}

// The plugin, running, with the Zotero it was handed, which speaks English unless another language is asked for.
function make({ services, locale = "en-US" } = {}) {
  let Zotero = zotero();
  Zotero.locale = locale;
  let plugin = new Plugin({
    Zotero, Components: platform(services), ChromeUtils: {}, pluginID: "plugin@test", rootURI: "file:///plugin/",
    layout: Layout, books: Books, files: Files, colours: Colours, strings: Strings
  });
  plugin.running = true;
  return { plugin, Zotero };
}

// An element: its name, what the page computes for it, and the attributes it is given.
function element(name, computed = {}) {
  let attributes = new Map();
  return {
    name, computed, id: "", textContent: "", disabled: false, firstElementChild: null, parentElement: null,
    setAttribute: (key, value) => { attributes.set(key, String(value)); },
    getAttribute: key => attributes.has(key) ? attributes.get(key) : null,
    hasAttribute: key => attributes.has(key),
    removeAttribute: key => { attributes.delete(key); },
    querySelector: () => null, querySelectorAll: () => [], closest: () => null
  };
}

// One part of a book as the reader puts it in the page: its text under replaced-body, the blocks
// whose alignment is looked at, and its paragraphs.
function part({ body = element("replaced-body"), blocks = [], paragraphs = blocks.filter(one => one.name === "p") } = {}) {
  let section = element("div");
  section.firstElementChild = body;
  section.querySelector = selector => selector === "replaced-body" ? body : null;
  section.querySelectorAll = selector => {
    if (selector === `replaced-body :is(${Layout.ALIGNED})`) return blocks;
    if (selector === `replaced-body :is(p, [role=paragraph], [${Layout.PARAGRAPH_MARK}])`) return paragraphs;
    let marked = selector.match(/^\[([a-z-]+)\]$/);
    return marked ? [body, ...blocks].filter(one => one.hasAttribute(marked[1])) : [];
  };
  return section;
}

// The typefaces of a page: what was added, in order.
function faceSet() {
  let faces = [];
  return { faces, add: face => { faces.push(face); }, delete: face => { faces.splice(faces.indexOf(face), 1); }, [Symbol.iterator]: () => faces[Symbol.iterator]() };
}

// The page that holds the text of a book: its parts under .sections, the layer of highlights, the
// style elements it is given, and, when asked for, its typefaces and its style sheets.
function bookPage({ parts = [], sections = true, overlay = true, sheets = null } = {}) {
  let named = new Map(), layer = new Map();
  let holder = element("div");
  holder.querySelectorAll = selector => selector.startsWith(":scope > .section-container:not(") ? parts.filter(one => !one.hasAttribute("data-zel-marked")) : [];
  holder.querySelector = selector => selector === "replaced-body" ? parts.map(one => one.querySelector("replaced-body")).find(Boolean) ?? null : null;
  let page = {
    head: { append: node => { named.set(node.id, node); } },
    body: { querySelector: selector => selector === ":scope > .sections" && sections ? holder : null, append() {} },
    getElementById: id => named.get(id) ?? null,
    createElement: () => {
      let node = element("style");
      node.remove = () => { named.delete(node.id); layer.delete(node.id); };
      return node;
    },
    defaultView: { MutationObserver: class { observe() {} disconnect() {} }, getComputedStyle: node => node.computed },
    // The rules the plugin gave the page, and the one it gave the layer of highlights.
    rules: () => named.get("epub-layout-style")?.textContent ?? "",
    cut: () => layer.get("epub-layout-style")?.textContent ?? ""
  };
  if (overlay) named.set("annotation-overlay", { shadowRoot: { getElementById: id => layer.get(id) ?? null, append: node => { layer.set(node.id, node); } } });
  if (sheets) Object.assign(page, { fonts: faceSet(), adoptedStyleSheets: [], styleSheets: sheets });
  return page;
}

// A view of a book, as the reader keeps it: its page, and its own way of changing the layout.
function bookView(page, more = {}) {
  return { _iframeDocument: page, _iframeWindow: page.defaultView, flow: {}, _keepPosition: change => change(), _handleViewUpdate() {}, initialized: true, ...more };
}

// A reader of an EPUB, as Zotero keeps it: its own page, where the popup would be, and its views.
function bookReader(views) {
  let document = { body: {}, head: { append() {} }, activeElement: null, querySelector: () => null, getElementById: () => null };
  let win = { document, closed: false, MutationObserver: class { observe() {} disconnect() {} }, matchMedia: () => ({ matches: false }) };
  return { _type: "epub", itemID: 1, _iframeWindow: win, _internalReader: { _primaryView: views[0], _secondaryView: views[1], _state: {} } };
}

// Have the plugin take up a reader, without the looks that follow: a test asks for them itself.
function follow(plugin, reader) {
  plugin.watch = () => {};
  plugin.attach(reader);
  delete plugin.watch;
  return plugin.states.get(reader._iframeWindow);
}

// One control of Zotero's settings window, or what holds some: a group of radio buttons has a
// value, a check box is checked or not, and each counts how often either was written.
function paneControl(localName, attributes = {}, parent = null) {
  let node = element(localName), held = { value: "", checked: false };
  Object.assign(node, { localName, parentElement: parent, written: 0 });
  for (let name of Object.keys(held)) {
    Object.defineProperty(node, name, { get: () => held[name], set: next => { held[name] = next; node.written++; } });
  }
  for (let [key, value] of Object.entries(attributes)) node.setAttribute(key, value);
  node.closest = selector => selector === "[data-zel-setting]" && node.hasAttribute("data-zel-setting") ? node : parent?.closest(selector) ?? null;
  return node;
}

// The plugin's page in Zotero's settings window, cut down to one control of each kind that
// pane.xhtml holds. use() does what Zotero's controls do when used: the value changes first, then
// an event named "command" goes up to the page from the control that was clicked. send() is
// Zotero telling the page of something, as when its window closes.
function settingsPage() {
  let listeners = new Map(), tied = 0;
  let root = paneControl("vbox");
  let intro = paneControl("description", { "data-zel-text": "pane.intro" }, root);
  let size = paneControl("radiogroup", { "data-zel-setting": "size" }, root);
  let natural = paneControl("radio", { "data-zel-text": "sizeChoices.natural", "data-zel-tip": "sizeTips.natural" }, size);
  let hyphenation = paneControl("radiogroup", { "data-zel-setting": "hyphenation" }, root);
  let limited = paneControl("radio", { "data-zel-text": "hyphenChoices.limited" }, hyphenation);
  let boxes = Object.fromEntries(["headings", "figures", "rhythm", "repair"].map(name =>
    [name, paneControl("checkbox", { "data-zel-setting": name, "data-zel-text": name === "repair" ? "pane.repair" : "finishChoices." + name }, root)]));
  let unknown = paneControl("description", { "data-zel-text": "pane.nothing.here" }, root);
  let nodes = [intro, size, natural, hyphenation, limited, ...Object.values(boxes), unknown];
  root.querySelectorAll = selector => nodes.filter(node => node.hasAttribute(selector.match(/^\[([a-z-]+)\]$/)[1]));
  root.addEventListener = (type, listener) => {
    tied++;
    listeners.set(type, listener);
  };
  let use = (control, change, clicked = control) => {
    Object.assign(control, change);
    listeners.get("command")({ target: clicked });
  };
  return { root, intro, size, natural, hyphenation, limited, boxes, unknown, use, send: type => listeners.get(type)?.({ target: root }), tied: () => tied };
}

// Count the calls of one of the plugin's methods from here on.
function counted(plugin, name) {
  let calls = 0;
  plugin[name] = (...given) => {
    calls++;
    return Plugin.prototype[name].apply(plugin, given);
  };
  return () => calls;
}

// A book that holds one font file, as the library the reader reads EPUBs with describes it.
const heldBook = () => ({
  resources: { urls: ["fonts/t1.ttf"], replacementUrls: ["blob:one"], absoluteUrls: ["/OEBPS/fonts/t1.ttf"] },
  spine: { spineItems: [{ url: "/OEBPS/text/p1.xhtml" }] },
  path: { directory: "/OEBPS/" }
});
// A rule that declares a typeface, as a style sheet of the page holds it.
const fontRule = (family, address) => ({ type: 5, style: { getPropertyValue: name => ({ "font-family": family, src: `url(${address})` })[name] ?? "" } });

// ---- The themes of Zotero's reader ----

test("two pairs of colours chosen one after the other are both added", async () => {
  let { plugin, Zotero } = make();
  let state = follow(plugin, bookReader([bookView(bookPage())]));
  let [first, second] = Colours.PAIRS;
  await Promise.all([plugin.setPair(state, first.name), plugin.setPair(state, second.name)]);
  assert.deepEqual(Zotero.synced.get(Colours.SETTING).map(theme => theme.id), [Colours.id(first.name), Colours.id(second.name)]);
  // The one chosen last is the one in use.
  assert.equal(Zotero.prefs.get("reader.lightTheme"), Colours.id(second.name));
});

test("themes that Zotero keeps in a form that is no list are never written over", async () => {
  let { plugin, Zotero } = make();
  let state = follow(plugin, bookReader([bookView(bookPage())]));
  for (let stored of [{ custom1: { label: "Mine" } }, "themes", 3]) {
    Zotero.synced.set(Colours.SETTING, stored);
    await plugin.setPair(state, Colours.PAIRS[0].name);
    assert.equal(Zotero.synced.get(Colours.SETTING), stored);
    // Nor is a theme chosen that the reader was not given.
    assert.equal(Zotero.prefs.get("reader.lightTheme"), undefined);
  }
  // Said once in the log, however often a pair is clicked.
  assert.equal(Zotero.logged.length, 1);
  // With nothing stored yet, or a list, the pair is added as before.
  Zotero.synced.delete(Colours.SETTING);
  await plugin.setPair(state, Colours.PAIRS[0].name);
  assert.deepEqual(Zotero.synced.get(Colours.SETTING).map(theme => theme.id), [Colours.id(Colours.PAIRS[0].name)]);
});

// ---- A Zotero that is not as expected ----

test("what the plugin cannot run without is named before it starts", () => {
  let { plugin, Zotero } = make();
  assert.deepEqual(plugin.missing(), []);
  delete Zotero.Promise.delay;
  delete plugin.Cu.cloneInto;
  delete plugin.Cu.isDeadWrapper;
  assert.deepEqual(plugin.missing(), ["Zotero.Promise.delay", "Components.utils.cloneInto", "Components.utils.isDeadWrapper"]);
});

test("a reader that does not say what it shows is named in the log, once", () => {
  let { plugin, Zotero } = make();
  plugin.start();
  let strange = { ...bookReader([]), _type: undefined };
  plugin.onToolbar({ reader: strange });
  plugin.onToolbar({ reader: strange });
  assert.equal(Zotero.logged.length, 1);
  assert.match(Zotero.logged[0], /reader\._type/);
  // So is an event that carries no reader.
  plugin.onToolbar({});
  plugin.onToolbar({});
  assert.equal(Zotero.logged.length, 2);
  assert.match(Zotero.logged[1], /event\.reader/);
  assert.equal(plugin.states.size, 0);
  // A reader of something else than an EPUB is no cause for a word.
  plugin.onToolbar({ reader: { ...bookReader([]), _type: "pdf" } });
  assert.equal(Zotero.logged.length, 2);
  plugin.stop();
});

test("a change is made even when the reader's way of keeping the place does not make it", async () => {
  let { plugin, Zotero } = make();
  plugin.settings = Layout.normalize({ side: 150 });
  let page = bookPage();
  let state = follow(plugin, bookReader([bookView(page, { _keepPosition() {} })]));
  await plugin.watch(state);
  assert.match(page.rules(), /--zel-side: round\(down, min\(150px/);
  // What was not as expected is named, once for the reader.
  await plugin.watch(state);
  assert.deepEqual(Zotero.logged.filter(line => line.includes("view._keepPosition")).length, 1);
  assert.equal(Zotero.logged.length, 1);
  // A way that makes the change, at once or later, makes it once.
  let made = 0, later = null;
  plugin.keeping(state, { flow: {}, _keepPosition(change) { change(); later = change; } }, () => { made++; });
  later();
  assert.equal(made, 1);
});

test("without the layer of highlights the reader is waited for one round, then gone on without, and named once", async () => {
  let { plugin, Zotero } = make();
  plugin.settings = Layout.normalize({ side: 150 });
  let page = bookPage({ overlay: false });
  let state = follow(plugin, bookReader([bookView(page)]));
  let looks = counted(plugin, "sync");
  await plugin.watch(state);
  // The rules do not wait for it.
  assert.match(page.rules(), /--zel-side/);
  let first = looks();
  assert.ok(first > 100, String(first));
  // Whatever next changes in the reader gets one look, not another round.
  await plugin.watch(state);
  await plugin.watch(state);
  assert.equal(looks() - first, 2);
  assert.equal(Zotero.logged.length, 1);
  assert.match(Zotero.logged[0], /#annotation-overlay/);
  // Were the layer there after all, it would be given its rule.
  assert.equal(page.cut(), "");
});

test("without the element that holds the parts of the book, likewise", async () => {
  let { plugin, Zotero } = make();
  plugin.settings = Layout.normalize({ align: "justify" });
  let page = bookPage({ sections: false });
  let state = follow(plugin, bookReader([bookView(page)]));
  let looks = counted(plugin, "sync");
  await plugin.watch(state);
  assert.match(page.rules(), /text-align: justify/);
  assert.equal(page.cut(), Layout.OVERLAY_CSS);
  let first = looks();
  await plugin.watch(state);
  assert.equal(looks() - first, 1);
  assert.equal(Zotero.logged.length, 1);
  assert.match(Zotero.logged[0], /\.sections/);
});

test("a reader with no view of its book is looked at once for each change after the first round, and named once", async () => {
  let { plugin, Zotero } = make();
  let state = follow(plugin, bookReader([]));
  let looks = counted(plugin, "sync");
  await plugin.watch(state);
  let first = looks();
  await plugin.watch(state);
  assert.equal(looks() - first, 1);
  assert.equal(Zotero.logged.length, 1);
  assert.match(Zotero.logged[0], /_primaryView/);
  // Once the view is there, the reader is waited for as any other.
  let page = bookPage();
  state.reader._internalReader._primaryView = bookView(page);
  plugin.settings = Layout.normalize({ side: 150 });
  await plugin.watch(state);
  assert.match(page.rules(), /--zel-side/);
  assert.equal(Zotero.logged.length, 1);
});

test("the same error three times from a reader: it is left alone, and nothing more is logged", async () => {
  let { plugin, Zotero } = make();
  let state = follow(plugin, bookReader([bookView(bookPage())]));
  let other = follow(plugin, bookReader([bookView(bookPage())]));
  let looks = 0;
  plugin.sync = one => {
    if (one !== state) return true;
    looks++;
    throw new Error("the reader is not as it was");
  };
  for (let round = 0; round < 6; round++) await plugin.watch(state);
  plugin.applyAll();
  assert.equal(looks, 3);
  assert.equal(Zotero.logged.filter(line => line.includes("the reader is not as it was")).length, 3);
  // One more line says that the reader is left as it is.
  assert.equal(Zotero.logged.length, 4);
  // It is still known, to be tidied when the plugin stops; the other readers are followed as before.
  assert.equal(plugin.states.get(state.win), state);
  assert.equal(plugin.alive(other), true);
  assert.equal(plugin.alive(state), false);
});

test("an error that only the typefaces of a book meet is logged three times, and the reader is still seen to", async () => {
  let { plugin, Zotero } = make();
  plugin.settings = Layout.normalize({ side: 150 });
  let page = bookPage({ sheets: [] });
  Object.defineProperty(page, "adoptedStyleSheets", { get() { throw new Error("no such list any more"); } });
  let state = follow(plugin, bookReader([bookView(page)]));
  for (let round = 0; round < 6; round++) await plugin.watch(state);
  assert.equal(Zotero.logged.length, 3);
  assert.equal(plugin.alive(state), true);
  // The rest is done as ever: the rules are there, and follow the settings.
  plugin.set({ side: 200 }, { save: false });
  assert.match(page.rules(), /--zel-side: round\(down, min\(200px/);
  assert.equal(Zotero.logged.length, 3);
});

test("a style sheet that cannot be read yet is read at a later look", () => {
  let { plugin } = make();
  let wanted = [];
  plugin.mend = (state, view, known, list) => { wanted.push(...list.map(one => one.family)); };
  let ready = false;
  let sheet = { get cssRules() { if (!ready) throw new Error("still on its way"); return [fontRule("Carnet", "../fonts/t1.ttf")]; } };
  let page = bookPage({ sheets: [sheet] });
  let view = bookView(page, { book: heldBook() });
  let state = follow(plugin, bookReader([view]));
  plugin.repair(state, view);
  assert.deepEqual(wanted, []);
  ready = true;
  plugin.repair(state, view);
  assert.deepEqual(wanted, ["Carnet"]);
});

// ---- What ends while the plugin waits ----

test("no typeface reaches a page once the plugin has stopped", async () => {
  let entry = Layout.fonts.BUNDLED[0];
  let attempt = async stopped => {
    let { plugin } = make();
    for (let file of entry.files) plugin.files.set(file.path, Promise.resolve(new ArrayBuffer(64)));
    let page = bookPage({ sheets: [] });
    let win = { FontFace: class { constructor(family) { this.family = family; } load() { return tick().then(() => this); } } };
    let state = follow(plugin, bookReader([bookView(page)]));
    plugin.typeface(state, page, win, entry);
    // What stop() does first.
    if (stopped) plugin.running = false;
    await settle();
    return [page.fonts.faces.length, plugin.record(state, page, entry).status];
  };
  assert.deepEqual(await attempt(false), [entry.files.length, "loaded"]);
  assert.deepEqual(await attempt(true), [0, "idle"]);
});

test("a reader that is no longer followed is not looked at again when its book has finished drawing", async () => {
  let attempt = async forgotten => {
    let { plugin } = make();
    let finish, finished = new Promise(resolve => { finish = resolve; });
    let view = bookView(bookPage({ sheets: [] }), { initialized: false, initializedPromise: finished });
    let state = follow(plugin, bookReader([view]));
    plugin.repair(state, view);
    if (forgotten) plugin.forget(state);
    let looks = 0;
    plugin.watch = () => { looks++; };
    finish();
    await settle();
    return looks;
  };
  assert.equal(await attempt(false), 1);
  assert.equal(await attempt(true), 0);
});

test("a page that went away takes with it what was kept of it, not the reader", () => {
  let { plugin } = make();
  let open = bookPage(), gone = Object.assign(bookPage(), { dead: true });
  let state = follow(plugin, bookReader([bookView(open)]));
  let stopped = 0;
  for (let page of [open, gone]) {
    state.typefaces.set(page, new Map());
    state.mended.set(page, { faces: new Map() });
    state.sections.set(page, { disconnect() { stopped++; } });
  }
  let error = new Error("can't access dead object");
  assert.equal(plugin.wentAway(state, error), true);
  assert.equal(plugin.states.get(state.win), state);
  assert.deepEqual([[...state.typefaces.keys()], [...state.mended.keys()], [...state.sections.keys()], stopped], [[open], [open], [open], 1]);
  // With no page gone to account for it, it is the reader that went, as before.
  assert.equal(plugin.wentAway(state, error), true);
  assert.equal(plugin.states.has(state.win), false);
  // Any other error is none of this.
  assert.equal(plugin.wentAway(state, new Error("something else")), false);
});

// ---- What a page is marked with ----

test("a page that the book centres from its body is marked, and its lines with it", () => {
  let { plugin } = make();
  let style = align => ({ textAlign: align, direction: "ltr", fontFamily: "serif", marginBlockStart: "0px", fontSize: "16px" });
  let title = element("replaced-body", style("center")), line = element("p", style("center"));
  let prose = element("replaced-body", style("start")), paragraph = element("p", style("justify"));
  let parts = [part({ body: title, blocks: [line] }), part({ body: prose, blocks: [paragraph] })];
  let view = bookView(bookPage({ parts }), { _sectionRenderers: parts.map(container => ({ container })) });
  let state = follow(plugin, bookReader([view]));
  assert.equal(plugin.mark(state, view), true);
  assert.deepEqual([title, line, prose, paragraph].map(node => node.hasAttribute(Layout.KEEP_ALIGN)), [true, true, false, false]);
  // The mark goes with the others when the plugin stops.
  plugin.unmark(view);
  assert.equal(title.hasAttribute(Layout.KEEP_ALIGN), false);
});

test("a paragraph that the book sets apart by more room above it is marked", () => {
  let { plugin } = make();
  let style = above => ({ textAlign: "start", direction: "ltr", fontFamily: "serif", marginBlockStart: above, fontSize: "16px" });
  let blocks = ["0px", "0px", "32px", "0px", "4px"].map(above => element("p", style(above)));
  let parts = [part({ blocks })];
  let view = bookView(bookPage({ parts }), { _sectionRenderers: parts.map(container => ({ container })) });
  let state = follow(plugin, bookReader([view]));
  plugin.mark(state, view);
  assert.deepEqual(blocks.map(node => node.hasAttribute(Layout.BREAK_MARK)), [false, false, true, false, false]);
  plugin.unmark(view);
  assert.equal(blocks[2].hasAttribute(Layout.BREAK_MARK), false);
});

test("a book whose parts do not hold their text where expected is named", async () => {
  let { plugin, Zotero } = make();
  plugin.settings = Layout.normalize({ align: "justify" });
  let section = part();
  section.querySelector = () => null;
  let state = follow(plugin, bookReader([bookView(bookPage({ parts: [section] }))]));
  await plugin.watch(state);
  assert.equal(Zotero.logged.length, 1);
  assert.match(Zotero.logged[0], /replaced-body/);
});

// ---- The typefaces of a book ----

test("a style sheet that takes the place of another is read", () => {
  let { plugin } = make();
  let wanted = [];
  plugin.mend = (state, view, known, list) => { wanted.push(...list.map(one => one.family)); };
  let page = bookPage({ sheets: [{ cssRules: [] }] });
  let view = bookView(page, { book: heldBook() });
  let state = follow(plugin, bookReader([view]));
  plugin.repair(state, view);
  page.styleSheets = [{ cssRules: [fontRule("Carnet", "../fonts/t1.ttf")] }];
  plugin.repair(state, view);
  assert.deepEqual(wanted, ["Carnet"]);
  // Read once: looked at again, it asks for nothing more.
  plugin.repair(state, view);
  assert.deepEqual(wanted, ["Carnet"]);
});

test("a typeface declared in a sheet that another brings in is found", () => {
  let { plugin } = make();
  let wanted = [];
  plugin.mend = (state, view, known, list) => { wanted.push(...list.map(one => one.family)); };
  let brought = { cssRules: [fontRule("Carnet", "../fonts/t1.ttf")] };
  // 3: a rule that brings in another sheet; one that could not be read is passed over.
  let unread = { get cssRules() { throw new Error("not to be read"); } };
  let page = bookPage({ sheets: [{ cssRules: [{ type: 3, styleSheet: unread }, { type: 3, styleSheet: null }, { type: 3, styleSheet: brought }] }] });
  let view = bookView(page, { book: heldBook() });
  plugin.repair(follow(plugin, bookReader([view])), view);
  assert.deepEqual(wanted, ["Carnet"]);
});

test("what the reader holds of a book is not worked out again while nothing has changed", () => {
  let { plugin } = make();
  let page = bookPage({ sheets: [{ cssRules: [] }] });
  let view = bookView(page);
  let state = follow(plugin, bookReader([view]));
  let asked = 0;
  plugin.held = () => {
    asked++;
    return null;
  };
  for (let look = 0; look < 5; look++) plugin.repair(state, view);
  assert.equal(asked, 1);
  // Another sheet has come: the reader may have its files by now.
  page.styleSheets = [...page.styleSheets, { cssRules: [] }];
  plugin.repair(state, view);
  plugin.repair(state, view);
  assert.equal(asked, 2);
});

test("a typeface of a book that could not be made is tried once more, and no more", async () => {
  let attempt = async failures => {
    let { plugin } = make();
    let tries = 0;
    let page = bookPage({ sheets: [{ cssRules: [fontRule("Carnet", "../fonts/t1.ttf")] }] });
    page.defaultView.FontFace = class {
      constructor(family, source) { Object.assign(this, { family, source }); }
      load() { return ++tries <= failures ? Promise.reject(new Error("not this time")) : Promise.resolve(this); }
    };
    let view = bookView(page, { book: heldBook() });
    let state = follow(plugin, bookReader([view]));
    plugin.repair(state, view);
    await settle();
    plugin.repair(state, view);
    await settle();
    return [tries, plugin.mended(state), page.fonts.faces.length];
  };
  assert.deepEqual(await attempt(0), [1, 1, 1]);
  assert.deepEqual(await attempt(1), [2, 1, 1]);
  assert.deepEqual(await attempt(5), [2, 0, 0]);
});

// ---- What is stored ----

test("the value a slider was left at is stored when its popup goes before the slider is let go", () => {
  let { plugin, Zotero } = make();
  let state = follow(plugin, bookReader([bookView(bookPage())]));
  state.doc = state.win.document;
  plugin.set({ side: 150 }, { save: false, state });
  assert.equal(Zotero.prefs.get("epubLayout.side"), undefined);
  // The reader's page is looked at, and the popup is no longer in it.
  plugin.popup(state);
  assert.equal(Zotero.prefs.get("epubLayout.side"), 150);
  // Likewise when it is the reader that goes.
  plugin.set({ side: 200 }, { save: false, state });
  plugin.forget(state);
  assert.equal(Zotero.prefs.get("epubLayout.side"), 200);
});

test("a book with settings of its own takes five of them from all books, whatever an earlier version stored for it", () => {
  let { plugin, Zotero } = make();
  Zotero.Items.get = () => ({ libraryID: 1, key: "BOOK0001" });
  // As version 0.5 wrote it: every setting, for each book.
  let earlier = Layout.normalize({ font: "Charter", leading: 150, side: 80, align: "justify", hyphens: "limited", size: "natural", headings: "balanced", figures: "oldstyle", rhythm: "lines" });
  let line = JSON.stringify({ "1/BOOK0001": { on: true, at: 5, s: earlier } });
  Zotero.prefs.set("epubLayout.books", line);
  Zotero.prefs.set("epubLayout.font", "Georgia");
  Zotero.prefs.set("epubLayout.figures", "oldstyle");
  plugin.start();
  let state = follow(plugin, bookReader([bookView(bookPage())]));
  assert.equal(plugin.scope(state), "book");
  // The book keeps what a book can have of its own, and nothing else.
  assert.deepEqual(plugin.own(state).settings, Layout.own(earlier));
  // In effect: its own typeface, line spacing, alignment and margins, and the five others as all books have them.
  let used = plugin.settingsOf(state);
  assert.deepEqual([used.font, used.leading, used.side, used.align], ["Charter", 150, 80, "justify"]);
  assert.deepEqual(Layout.shared(used), { hyphens: "normal", size: "even", headings: "book", figures: "oldstyle", rhythm: "book" });
  // The rules a page is given are those of the two together.
  assert.equal(plugin.rules(used).css, Layout.css({ ...earlier, hyphens: "normal", size: "even", headings: "book", rhythm: "book" }));
  // One of the five changed from the popup of that book: it is changed for all books, and the book's line stays as it was.
  plugin.set({ rhythm: "lines" }, { state });
  assert.equal(Zotero.prefs.get("epubLayout.rhythm"), "lines");
  assert.equal(plugin.settings.rhythm, "lines");
  assert.equal(plugin.settingsOf(state).rhythm, "lines");
  plugin.saveBooks();
  plugin.keep();
  assert.equal(Zotero.prefs.get("epubLayout.books"), line);
  assert.equal(plugin.books.get("1/BOOK0001").at, 5);
  // Something of the book's own changed: its line is written anew, without the five, and all books keep theirs.
  plugin.set({ leading: 160 }, { state });
  let stored = JSON.parse(Zotero.prefs.get("epubLayout.books"))["1/BOOK0001"];
  assert.deepEqual(stored.s, { ...Layout.own(earlier), leading: 160 });
  assert.ok(stored.at > 5);
  assert.equal(Zotero.prefs.get("epubLayout.leading"), 0);
  assert.equal(plugin.settings.leading, 0);
  // A line that cannot be read, or that holds anything but books, is no cause for an error.
  for (let broken of ["{", "[]", "3", JSON.stringify({ "1/BOOK0001": { s: { size: {}, leading: "tall", font: 7 } }, nothing: 1 })]) {
    Zotero.Prefs.set("epubLayout.books", broken);
    assert.equal(typeof plugin.settingsOf(state).leading, "number");
    assert.deepEqual(Layout.shared(plugin.settingsOf(state)), Layout.shared(plugin.settings));
  }
  assert.equal(Zotero.logged.length, 0);
  plugin.stop();
});

test("a text preset sets everything for all books, and for one book only what that book has of its own", () => {
  let { plugin, Zotero } = make();
  Zotero.Items.get = () => ({ libraryID: 1, key: "BOOK0001" });
  plugin.start();
  let state = follow(plugin, bookReader([bookView(bookPage())]));
  // For all books: the page as a book is set, down to the cutting of words and the finishing touches.
  plugin.setTextPreset("book", state);
  assert.deepEqual(plugin.settings, Layout.normalize(Layout.TEXT_PRESETS.book));
  assert.equal(Zotero.prefs.get("reader.ebookHyphenate"), true);
  assert.equal(Zotero.prefs.get("epubLayout.rhythm"), "lines");
  assert.equal(plugin.textPreset(state), "book");
  // The book is given settings of its own, which start as those it had.
  plugin.setScope(state, "book");
  assert.deepEqual(plugin.own(state).settings, Layout.own(plugin.settings));
  assert.equal(plugin.textPreset(state), "book");
  // Zotero's own text, for this book alone: its typeface, line spacing, alignment and paragraphs go back...
  plugin.setTextPreset("original", state);
  assert.equal(plugin.textPreset(state), "original");
  assert.deepEqual(plugin.own(state).settings, Layout.own(Layout.normalize(Layout.ORIGINAL)));
  // ...and nothing that all books share has moved: neither their typeface nor the five settings of them all.
  assert.deepEqual(plugin.settings, Layout.normalize(Layout.TEXT_PRESETS.book));
  assert.equal(Zotero.prefs.get("epubLayout.font"), "bundled:literata");
  assert.deepEqual(plugin.settingsOf(state), { ...Layout.normalize(Layout.ORIGINAL), ...Layout.shared(plugin.settings) });
  assert.deepEqual(JSON.parse(Zotero.prefs.get("epubLayout.books"))["1/BOOK0001"].s, Layout.own(Layout.normalize(Layout.ORIGINAL)));
  // Words are still cut: the preset of one book does not reach Zotero's own setting either.
  Zotero.Prefs.set("reader.ebookHyphenate", false);
  plugin.setTextPreset("book", state);
  assert.equal(Zotero.prefs.get("reader.ebookHyphenate"), false);
  assert.equal(plugin.textPreset(state), "book");
  // Which preset is marked goes by what the popup shows: the finishing touches, changed in Zotero's
  // settings, do not unmark it, for this book or for the others.
  plugin.setScope(state, "all");
  plugin.set({ figures: "book", rhythm: "book", size: "natural" });
  assert.equal(plugin.textPreset(state), "book");
  assert.equal(plugin.textPreset(), "book");
  plugin.set({ paragraphs: "spaced" }, { state });
  assert.equal(plugin.textPreset(state), null);
  // For all books again, a preset sets what it always set: the finishing touches come back.
  plugin.setTextPreset("book", state);
  assert.deepEqual([plugin.settings.figures, plugin.settings.rhythm, plugin.settings.hyphens], ["oldstyle", "lines", "limited"]);
  assert.equal(Zotero.prefs.get("reader.ebookHyphenate"), true);
  // The size of the letters is no part of a preset: it stays as it was chosen.
  assert.equal(plugin.settings.size, "natural");
  assert.equal(plugin.setTextPreset("unheard-of", state), undefined);
  assert.equal(Zotero.logged.length, 0);
  plugin.stop();
});

test("the sliders of the margins are shown or put away in every reader, and that is remembered", () => {
  let { plugin, Zotero } = make();
  plugin.start();
  assert.equal(plugin.custom, false);
  let applied = counted(plugin, "applyAll");
  plugin.showCustom(true);
  assert.equal(plugin.custom, true);
  assert.equal(Zotero.prefs.get("epubLayout.customMargins"), true);
  assert.equal(applied(), 1);
  // Asked for again: nothing to do.
  plugin.showCustom(true);
  assert.equal(applied(), 1);
  // Changed elsewhere, as by a sync of settings: the readers follow.
  Zotero.Prefs.set("epubLayout.customMargins", false);
  assert.equal(plugin.custom, false);
  assert.equal(applied(), 2);
  plugin.showCustom(true);
  plugin.stop();
  // The next time the plugin starts, they are as they were left.
  plugin.custom = false;
  plugin.start();
  assert.equal(plugin.custom, true);
  plugin.stop();
  // The popup has no tabs any more, and nothing is kept of the one that was shown.
  assert.equal(Plugin.TABS, undefined);
  assert.equal(plugin.showTab, undefined);
  assert.equal(Zotero.prefs.has("epubLayout.tab"), false);
});

// ---- The page of Zotero's settings ----

test("the plugin's page is added to Zotero's settings when it starts, and can be opened once Zotero has named it", async () => {
  let { plugin, Zotero } = make();
  plugin.start();
  // Zotero has not answered yet: there is nothing to open.
  assert.equal(plugin.reachable(), false);
  assert.equal(plugin.openSettings(), false);
  await settle(5);
  assert.deepEqual(Zotero.panes, [{ pluginID: "plugin@test", src: "file:///plugin/pane.xhtml", label: "ZotEpub", scripts: ["file:///plugin/pane.js"] }]);
  assert.equal(plugin.reachable(), true);
  assert.equal(plugin.openSettings(), true);
  assert.deepEqual(Zotero.opened, ["pane-1"]);
  assert.equal(Zotero.logged.length, 0);
  // Once stopped, the plugin no longer has a page: Zotero took it away.
  plugin.stop();
  assert.equal(plugin.reachable(), false);
  assert.equal(plugin.openSettings(), false);
  assert.deepEqual(Zotero.opened, ["pane-1"]);
});

test("a Zotero that takes no page from plugins, or cannot open its settings on one, is named once, and the plugin runs", async () => {
  // No pages for plugins: said once, and no link.
  let { plugin, Zotero } = make();
  delete Zotero.PreferencePanes;
  plugin.start();
  await settle(5);
  assert.equal(Zotero.logged.length, 1);
  assert.match(Zotero.logged[0], /Zotero\.PreferencePanes\.register/);
  assert.equal(plugin.reachable(), false);
  assert.equal(plugin.running, true);
  plugin.stop();
  // No way of opening the window on a page: the page is added all the same, and the popup has no link to it.
  ({ plugin, Zotero } = make());
  delete Zotero.Utilities.Internal.openPreferences;
  plugin.start();
  await settle(5);
  assert.equal(Zotero.panes.length, 1);
  assert.equal(plugin.paneID, "pane-1");
  assert.equal(Zotero.logged.length, 1);
  assert.match(Zotero.logged[0], /Zotero\.Utilities\.Internal\.openPreferences/);
  assert.equal(plugin.reachable(), false);
  assert.equal(plugin.openSettings(), false);
  plugin.stop();
  // A plugin that stops before Zotero has answered keeps no name of a page that Zotero took away.
  ({ plugin, Zotero } = make());
  plugin.start();
  plugin.stop();
  await settle(5);
  assert.equal(plugin.paneID, null);
  assert.equal(Zotero.logged.length, 0);
  // A page that Zotero refuses is logged, and nothing else fails.
  ({ plugin, Zotero } = make());
  Zotero.PreferencePanes.register = () => { throw new Error("refused"); };
  plugin.start();
  await settle(5);
  assert.deepEqual(Zotero.logged, ["refused"]);
  assert.equal(plugin.reachable(), false);
  plugin.stop();
});

test("the settings page shows what is stored, changes it for every book at once, and follows what is changed elsewhere", () => {
  let { plugin, Zotero } = make();
  Zotero.prefs.set("epubLayout.size", "natural");
  Zotero.prefs.set("epubLayout.figures", "oldstyle");
  Zotero.prefs.set("epubLayout.hyphens", "limited");
  Zotero.prefs.set("reader.ebookHyphenate", false);
  Zotero.Items.get = () => ({ libraryID: 1, key: "BOOK0001" });
  plugin.start();
  // A book is open, with settings of its own.
  let page = bookPage({ parts: [part()] });
  let state = follow(plugin, bookReader([bookView(page)]));
  plugin.setScope(state, "book");
  let shown = settingsPage();
  plugin.pane(shown.root);
  // The words are those of Zotero's language: a label for the controls, text for the rest.
  assert.equal(shown.intro.textContent, Strings.en.pane.intro);
  assert.equal(shown.natural.getAttribute("label"), Strings.en.sizeChoices.natural);
  assert.equal(shown.natural.getAttribute("tooltiptext"), Strings.en.sizeTips.natural);
  assert.equal(shown.boxes.headings.getAttribute("label"), Strings.en.finishChoices.headings);
  assert.equal(shown.boxes.repair.getAttribute("label"), Strings.en.pane.repair);
  // Words that are not found leave the element as it was.
  assert.equal(shown.unknown.textContent, "");
  // What is stored shows: words are not cut at all, which is Zotero's own setting.
  assert.deepEqual([shown.size.value, shown.hyphenation.value], ["natural", "none"]);
  assert.deepEqual(Object.values(shown.boxes).map(box => box.checked), [false, true, false, true]);
  // Each control used changes its setting for every book, the one with settings of its own included.
  shown.use(shown.size, { value: "even" }, shown.natural);
  assert.equal(Zotero.prefs.get("epubLayout.size"), "even");
  assert.equal(plugin.settingsOf(state).size, "even");
  shown.use(shown.hyphenation, { value: "limited" }, shown.limited);
  assert.equal(Zotero.prefs.get("reader.ebookHyphenate"), true);
  assert.equal(plugin.settingsOf(state).hyphens, "limited");
  shown.use(shown.hyphenation, { value: "normal" });
  assert.equal(Zotero.prefs.get("epubLayout.hyphens"), "normal");
  shown.use(shown.hyphenation, { value: "none" });
  assert.deepEqual([Zotero.prefs.get("reader.ebookHyphenate"), Zotero.prefs.get("epubLayout.hyphens")], [false, "normal"]);
  shown.use(shown.boxes.rhythm, { checked: true });
  assert.equal(Zotero.prefs.get("epubLayout.rhythm"), "lines");
  assert.equal(plugin.settingsOf(state).rhythm, "lines");
  // The open book has the rule at once.
  assert.equal(page.rules(), plugin.rules(plugin.settingsOf(state)).css);
  assert.ok(page.rules().length > 0);
  shown.use(shown.boxes.figures, { checked: false });
  assert.equal(Zotero.prefs.get("epubLayout.figures"), "book");
  // None of that is the book's own: its line holds what it held.
  assert.deepEqual(Object.keys(JSON.parse(Zotero.prefs.get("epubLayout.books"))["1/BOOK0001"].s), Object.keys(Layout.own(plugin.settings)));
  // The repair is switched off for good, and for the open books at once.
  shown.use(shown.boxes.repair, { checked: false });
  assert.equal(Zotero.prefs.get("epubLayout.repair"), false);
  assert.equal(plugin.mending, false);
  // Changed elsewhere, in the configuration editor or by a sync of settings: the page follows.
  Zotero.Prefs.set("epubLayout.headings", "balanced");
  assert.equal(shown.boxes.headings.checked, true);
  Zotero.Prefs.set("reader.ebookHyphenate", true);
  assert.equal(shown.hyphenation.value, "normal");
  Zotero.Prefs.set("epubLayout.repair", true);
  assert.equal(shown.boxes.repair.checked, true);
  // Changed in the popup of a reader, by a preset for all books.
  plugin.setScope(state, "all");
  plugin.setTextPreset("book", state);
  assert.equal(shown.hyphenation.value, "limited");
  assert.deepEqual(Object.values(shown.boxes).map(box => box.checked), [true, true, true, true]);
  // Nothing is written to a control that shows the right value already.
  let written = [shown.size, shown.hyphenation, ...Object.values(shown.boxes)].map(control => control.written);
  plugin.applyAll();
  plugin.set({ leading: 150 });
  assert.deepEqual([shown.size, shown.hyphenation, ...Object.values(shown.boxes)].map(control => control.written), written);
  // The same page handed over twice is tied once.
  let tied = shown.tied();
  plugin.pane(shown.root);
  assert.equal(shown.tied(), tied);
  assert.equal(plugin.panes.size, 1);
  // A click that lands on no control changes nothing.
  shown.use(shown.intro, {});
  assert.equal(Zotero.logged.length, 0);
  // Its window closes: Zotero tells the page, which is no longer kept up to date.
  shown.send("unload");
  assert.equal(plugin.panes.size, 0);
  plugin.set({ size: "natural" });
  assert.equal(shown.size.value, "even");
  // A window that went without a word: its page is let go at the next change, and so is one that fails.
  let gone = settingsPage(), failing = settingsPage();
  plugin.pane(gone.root);
  plugin.pane(failing.root);
  gone.root.dead = true;
  failing.root.querySelectorAll = () => { throw new Error("no such page"); };
  plugin.set({ size: "even" });
  assert.equal(plugin.panes.size, 0);
  assert.deepEqual(Zotero.logged, ["no such page"]);
  // Once the plugin has stopped, a page still open changes nothing, and a new one is not taken up.
  let late = settingsPage();
  plugin.pane(late.root);
  plugin.stop();
  assert.equal(plugin.panes.size, 0);
  late.use(late.size, { value: "natural" });
  assert.equal(Zotero.prefs.get("epubLayout.size"), "even");
  plugin.pane(settingsPage().root);
  assert.equal(plugin.panes.size, 0);
});

test("on the settings page, a French paragraph keeps its quotation marks and its colons with their words", () => {
  let { plugin } = make({ locale: "fr-FR" });
  plugin.start();
  let shown = settingsPage();
  plugin.pane(shown.root);
  // The words are those of strings.js, where every space is a plain one...
  assert.ok(Strings.fr.pane.intro.includes("« Aa »"));
  assert.equal(/\u00a0/.test(JSON.stringify(Strings)), false);
  // ...and in the paragraph no line can be broken between a quotation mark and its word.
  assert.equal(shown.intro.textContent, Strings.fr.pane.intro.replace("« Aa »", "«\u00a0Aa\u00a0»"));
  assert.equal(/« | [»:;?!]/.test(shown.intro.textContent), false);
  // The name of a control and what is said when it is pointed at stay as they are written.
  assert.equal(shown.boxes.repair.getAttribute("label"), Strings.fr.pane.repair);
  assert.equal(shown.natural.getAttribute("tooltiptext"), Strings.fr.sizeTips.natural);
  assert.ok(Strings.fr.sizeTips.natural.includes(" : "));
  plugin.stop();
});

test("a file of the plugin that cannot be read to its end is closed all the same", async () => {
  let closed = 0;
  let { plugin } = make({ services: {
    "@mozilla.org/network/io-service;1": { newURI: () => ({ schemeIs: () => false, QueryInterface: () => ({ file: { fileSize: 64 } }) }) },
    "@mozilla.org/network/file-input-stream;1": { init() {} },
    "@mozilla.org/binaryinputstream;1": { setInputStream() {}, readArrayBuffer() { throw new Error("unreadable"); }, close() { closed++; } }
  } });
  await assert.rejects(plugin.readPackaged("fonts/x/file.woff2"), /unreadable/);
  assert.equal(closed, 1);
});
