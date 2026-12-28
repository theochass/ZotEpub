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
// after they are written only, as in Zotero itself.
function zotero() {
  let prefs = new Map(), synced = new Map(), logged = [];
  return {
    locale: "en-US", prefs, synced, logged,
    logError: error => { logged.push(String(error?.message ?? error)); },
    Prefs: {
      get: name => prefs.get(name),
      set: (name, value) => { prefs.set(name, value); },
      registerObserver: () => Symbol("observer"),
      unregisterObserver() {}
    },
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

// The plugin, running, with the Zotero it was handed.
function make({ services } = {}) {
  let Zotero = zotero();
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
