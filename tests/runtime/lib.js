// SPDX-License-Identifier: AGPL-3.0-or-later
// Helpers shared by the checks. Each check file is the body of an async
// function that ends with `return results;`. Given by the runner: Zotero, win
// (the main window), ROOT (the temporary folder), XPI, VERSION, PLUGIN_ID,
// BOOK (the made-up EPUB the checks read), and BOOK_FIXED and BOOK_INLINE (two
// more, which declare their typefaces in their own pages).
//
// The runner (run.py) puts this file before each check, inside the same
// function, so every name here is a local of the check. The helpers reach
// into the reader the same way the plugin does (its private fields, the
// names of its popup): when Zotero changes one of them, the helper fails with
// the plugin, which is what a check is for.

// What the check gives back: one [label, passed, detail] for each thing looked at.
const results = [];
// Note one result. The detail, which says what was found, is only kept when the check failed.
const check = (label, passed, detail) => {
  let text = "";
  if (!passed) {
    try { text = typeof detail === "string" ? detail : JSON.stringify(detail) ?? ""; }
    catch { text = String(detail); }
  }
  results.push([label, !!passed, text]);
};
// Note whether two values are the same, compared as they are written in JSON.
const same = (label, actual, expected) => check(label, JSON.stringify(actual) === JSON.stringify(expected), { actual, expected });
const sleep = ms => new Promise(resolve => win.setTimeout(resolve, ms));
// Wait until test() gives something true, looking every 25 ms; false when it never did in the time given.
const until = async (test, ms = 5000) => {
  for (let end = Date.now() + ms; Date.now() < end; await sleep(25)) if (await test()) return true;
  return !!(await test());
};
// Errors that Zotero logged since the previous call, less those it logs by
// itself here: its message for a request that could not be sent (the profile
// has no network); the one its file code logs when a text file of its own
// does not exist in its language; and the word processor link failing to
// listen on a port that another Zotero, open on the same computer, holds.
const offline = Zotero.getString("sync.error.checkConnection");
const errors = () => {
  // Read from the console itself, by the time each message was logged, and
  // not from Zotero.getErrors(): that list only keeps the last 25 errors, and
  // a look at "what is new in it" sees nothing more once it is full.
  let last = Zotero.__epubLayoutSeen || 0, newest = last, found = [];
  let messages = Services.console.getMessageArray();
  for (let message of messages) {
    let stamp = message.microSecondTimeStamp;
    if (stamp <= last) continue;
    newest = Math.max(newest, stamp);
    // What Zotero itself leaves out of its list of errors: warnings, and what pages log.
    try {
      let script = message.QueryInterface(Ci.nsIScriptError);
      if (["CSS Parser", "content javascript"].includes(script.category) || script.flags & script.warningFlag) continue;
    }
    catch {}
    found.push(String(message.message).slice(0, 300));
  }
  // The console keeps its last 250 messages: were more to come between two looks, the check must not pass for it.
  if (last && messages.length >= 250 && messages[0].microSecondTimeStamp > last) found.push("the console overflowed: errors may have been missed");
  Zotero.__epubLayoutSeen = newest;
  return found.filter(error => !error.includes(offline) && !/proxy|NS_ERROR_(PROXY|NET|UNKNOWN_HOST|CONNECTION)/i.test(error)
    && !/uncaught exception: Object.*xpcom\/file\.js/.test(error) && !/NS_ERROR_SOCKET_ADDRESS_IN_USE.*Integration/.test(error)
    // Firefox's own start-up telemetry, a few minutes into a run, asks for a module that Zotero does not ship.
    && !/Failed to load resource:\/\/gre\/modules\/PlacesDBUtils\.sys\.mjs/.test(error));
};

// ---- The book and its reader ----
// The first reader of an EPUB that Zotero has open, in the order they were opened.
const epubReader = () => Zotero.Reader._readers.find(reader => reader._type === "epub");
// The page of a reader that holds the book (the first of the two when the view is split).
const viewOf = reader => reader?._internalReader?._primaryView;
// A book of the library, by its title; imported from its file the first time.
// Gives back the attachment that is the EPUB, under an entry of that title.
const bookNamed = async (title, file) => {
  let all = await Zotero.Items.getAll(Zotero.Libraries.userLibraryID);
  let parent = all.find(item => item.isRegularItem() && item.getField("title") === title);
  if (!parent) {
    parent = new Zotero.Item("book");
    parent.setField("title", title);
    await parent.saveTx();
  }
  let attachment = Zotero.Items.get(parent.getAttachments()).find(item => item.attachmentContentType === "application/epub+zip");
  return attachment || Zotero.Attachments.importFromFile({ file, parentItemID: parent.id });
};
// Open the book, importing it the first time, and wait until its page is laid
// out: until the reader says so, and a little more, for the plugin to have
// come after it. Gives back the reader.
const openBook = async () => {
  let attachment = await bookNamed("Petit abécédaire des marées", BOOK);
  await Zotero.Reader.open(attachment.id);
  await until(() => viewOf(epubReader())?.flow, 20000);
  let view = viewOf(epubReader());
  await view.initializedPromise;
  await sleep(400);
  return epubReader();
};
// One of the two other books, in a tab of its own: its reader, once the whole book is drawn.
const openOther = async (title, file) => {
  let attachment = await bookNamed(title, file);
  await Zotero.Reader.open(attachment.id);
  let mine = () => Zotero.Reader._readers.find(reader => reader._type === "epub" && reader.itemID === attachment.id);
  await until(() => viewOf(mine())?.flow, 20000);
  await viewOf(mine()).initializedPromise;
  await sleep(400);
  return mine();
};
// Zotero's switch "Use original font": without it, a book whose text flows is drawn with Zotero's typeface.
const ownTypeface = async (reader, on) => {
  viewOf(reader).setAppearance(Cu.cloneInto({ ...JSON.parse(JSON.stringify(viewOf(reader).appearance || {})), useOriginalFont: on }, reader._iframeWindow));
  await settle();
};
// Close the tab of a reader, and wait until Zotero has let go of the reader.
const closeReader = async reader => {
  win.Zotero_Tabs.close(reader.tabID);
  await until(() => !Zotero.Reader._readers.includes(reader), 5000);
};
// The typefaces a piece of text is really drawn with, as "name in the page <- name in the file", and whether
// each was given to the page ("given") or comes from a rule of the book or from the computer.
const usedFaces = (view, selector) => {
  let page = view._iframeDocument, found = new Set();
  for (let node of page.querySelectorAll(selector)) {
    if (!node.getClientRects().length) continue;
    let range = page.createRange();
    range.selectNodeContents(node);
    for (let face of win.InspectorUtils.getUsedFontFaces(range, 8)) found.add(`${face.CSSFamilyName} <- ${face.name}${face.rule ? "" : face.srcIndex === -1 ? " (computer)" : " (given)"}`);
  }
  return [...found].sort();
};
// What Zotero's reader logs by itself for a book that declares typefaces in its pages: it does not find their files.
const ownFontErrors = error => /downloadable font: download failed/.test(error);
// Long enough for a change to have reached the page: the plugin's rules, and the reader laying the page out again.
const settle = () => sleep(450);
// The mode of the reader: "paginated" or "scrolled"; one column (0) or two (1).
const setMode = async (reader, flow, spread) => {
  let internal = reader._internalReader;
  if (viewOf(reader).flowMode !== flow) { internal.flowMode = flow; await settle(); }
  if (flow === "paginated" && viewOf(reader).spreadMode !== spread) { internal.spreadMode = spread; await settle(); }
};

// ---- Settings ----
// The values with which the plugin changes nothing: a copy of those in layout.js, to be kept the same.
const ORIGINAL = {
  side: 40, block: 40, gap: 60, width: 0, font: "", leading: 0, align: "book", hyphens: "normal", paragraphs: "book", size: "even",
  headings: "book", figures: "book", rhythm: "book"
};
// Zotero's own setting for cutting words at the end of a line.
const HYPHENATE = "reader.ebookHyphenate";
// The plugin's settings as they are kept in Zotero's preferences.
const stored = () => Object.fromEntries(Object.keys(ORIGINAL).map(key => [key, Zotero.Prefs.get("epubLayout." + key)]));
// As the configuration editor would change them.
const store = async values => {
  for (let [key, value] of Object.entries(values)) Zotero.Prefs.set("epubLayout." + key, value);
  await settle();
};
// Everything as Zotero has it.
const reset = async () => {
  Zotero.Prefs.set(HYPHENATE, true);
  // No book keeps settings of its own.
  if (Zotero.Prefs.get("epubLayout.books")) Zotero.Prefs.set("epubLayout.books", "");
  await store(ORIGINAL);
};

// ---- What the page looks like ----
// The margins of the page, its columns as "left+width" for those in sight or
// just beside, and where the reader says the reading is.
const measure = view => {
  let page = view._iframeDocument, pageWindow = view._iframeWindow;
  let body = page.body, sections = body.querySelector(":scope > .sections");
  let bodyStyle = pageWindow.getComputedStyle(body), sectionsStyle = pageWindow.getComputedStyle(sections);
  let columns = new Map();
  for (let block of sections.querySelectorAll("p, h1, h2")) {
    // What sits in a table is narrower than its column.
    if (block.closest("table")) continue;
    for (let box of block.getClientRects()) {
      if (box.right <= 0 || box.left >= pageWindow.innerWidth || box.width < 40) continue;
      let left = Math.round(box.left);
      columns.set(left, Math.max(columns.get(left) || 0, Math.round(box.width)));
    }
  }
  return {
    width: pageWindow.innerWidth,
    side: bodyStyle.marginInlineStart, block: bodyStyle.marginBlockStart,
    gap: sectionsStyle.columnGap, count: sectionsStyle.columnCount,
    columns: [...columns].sort((a, b) => a[0] - b[0]).map(([left, width]) => left + "+" + width),
    clipped: bodyStyle.overflow === "clip" && pageWindow.getComputedStyle(page.documentElement).overflow === "hidden",
    styled: !!page.getElementById("epub-layout-style"),
    place: String(view.flow?.startCFI ?? "")
  };
};

// How a piece of the book's text looks: its typeface, its line spacing as a
// multiple of its size, its alignment, and how its words are cut.
const look = (view, selector) => {
  let node = view._iframeDocument.querySelector(selector);
  if (!node) return null;
  let style = view._iframeWindow.getComputedStyle(node);
  return {
    font: style.fontFamily,
    spacing: Math.round(parseFloat(style.lineHeight) / parseFloat(style.fontSize) * 1000) / 1000,
    align: style.textAlign,
    hyphens: style.hyphens,
    limit: style.getPropertyValue("hyphenate-limit-chars"),
    kept: node.hasAttribute("data-zel-align")
  };
};
// The typefaces the plugin put in a page, as "name style weights state".
const faces = page => [...page.fonts].map(face => [String(face.family).replace(/"/g, ""), face.style, face.weight, face.status].join(" "));
// Go to a chapter of the book by the name of its file.
const goTo = async (reader, href) => {
  viewOf(reader).navigate(Cu.cloneInto({ href }, reader._iframeWindow));
  await settle();
};

// ---- The appearance popup ----
// Open the reader's appearance popup (or close it), and give back its element, null once closed.
// Zotero builds it anew each time it is opened: an element kept from before is no longer the one shown.
const popupOf = async (reader, open = true) => {
  reader._internalReader.toggleAppearancePopup(open);
  await sleep(350);
  return reader._iframeWindow.document.querySelector(".appearance-popup");
};
// What the plugin adds to the popup, or null when it is not there.
const groupOf = reader => reader._iframeWindow.document.getElementById("epub-layout-group");
// The sliders, as "position [what is written beside]": the four of the margins, or, for "text", that of the line spacing.
const rows = (reader, which = "margins") => Object.fromEntries([...groupOf(reader).querySelectorAll(which === "margins" ? ".zel-rows .zel-row" : ".zel-line.zel-row")].map(row => {
  let input = row.querySelector("input");
  return [row.dataset.setting, input.value + " [" + row.querySelector(".value").textContent + "]" + (input.disabled ? " off" : "")];
}));
// Which button of each row of choices is marked as in use.
const active = reader => Object.fromEntries([...groupOf(reader).querySelectorAll(".zel-choice")].map(row =>
  [row.dataset.setting, row.querySelector("button.active")?.dataset.value ?? null]));
// Whether something of the popup is shown: in the page, and with a height.
const shown = node => !!node && !node.closest("[hidden]") && node.getBoundingClientRect().height > 0;
// Whether the sliders of the margins are shown, under the button that shows them.
const customShown = reader => shown(groupOf(reader).querySelector(".zel-rows"));
// Show the sliders of the margins (or put them away), by their button, unless they are already so.
const showCustom = async (reader, open = true) => {
  let button = groupOf(reader).querySelector(".zel-more");
  if ((button.getAttribute("aria-expanded") === "true") !== open) button.click();
  await sleep(150);
};
// Move a slider as the mouse does: the value changes while it is held, and is let go at the end.
// A slider of the margins can only be moved once those are shown.
const slide = async (reader, key, value, release = true) => {
  let input = reader._iframeWindow.document.getElementById("epub-layout-" + key);
  if (input.closest(".zel-rows")) await showCustom(reader);
  input.focus();
  input.value = String(value);
  input.dispatchEvent(new reader._iframeWindow.Event("input", { bubbles: true }));
  await settle();
  if (release) {
    input.dispatchEvent(new reader._iframeWindow.Event("change", { bubbles: true }));
    await sleep(100);
  }
};
// Click the button of a choice: the one that gives this value to this setting.
const press = async (reader, setting, value) => {
  groupOf(reader).querySelector(`.zel-choice[data-setting="${setting}"] button[data-value="${value}"]`).click();
  await settle();
};
// Press a key in the reader's page, on whatever has the focus there. The reader listens for the Tab key and
// the arrows, and moves the focus itself among what it has marked.
const key = async (reader, name) => {
  let page = reader._iframeWindow.document;
  (page.activeElement || page.body).dispatchEvent(new reader._iframeWindow.KeyboardEvent("keydown", { key: name, bubbles: true, cancelable: true }));
  await sleep(30);
};
// Which of the plugin's controls has the focus, said shortly: the setting and the value of a button, a pair
// of colours, or the name of anything else; null when the focus is elsewhere.
const focused = reader => {
  let node = reader._iframeWindow.document.activeElement;
  if (!node?.closest("#epub-layout-group")) return null;
  let row = node.closest(".zel-choice");
  return row ? row.dataset.setting + "=" + node.dataset.value : node.dataset.pair ? "pair=" + node.dataset.pair : node.id || node.className;
};
// The list of typefaces: what it offers, as headings ("# ...") and names, the one in use marked with a star.
const fontList = reader => [...groupOf(reader).querySelectorAll(".zel-font-list > *")].map(node =>
  node.classList.contains("zel-font-heading") ? "# " + node.textContent : node.textContent + (node.getAttribute("aria-selected") === "true" ? " *" : ""));
// The line of the list that stands for a typeface, by the value it would store.
const fontOption = (reader, value) => [...groupOf(reader).querySelectorAll(".zel-font-option")].find(option => option.dataset.value === value);
// Open the list of typefaces (or close it), by its button, unless it is already so.
const openFonts = async (reader, open = true) => {
  let button = groupOf(reader).querySelector(".zel-font-button");
  if ((button.getAttribute("aria-expanded") === "true") !== open) button.click();
  await sleep(150);
};
// Choose a typeface in the list, as a click on its line does.
const pickFont = async (reader, value) => {
  await openFonts(reader);
  fontOption(reader, value).click();
  await settle();
};
// Type in the search field of the list.
const searchFonts = async (reader, query) => {
  await openFonts(reader);
  let field = groupOf(reader).querySelector(".zel-font-search");
  field.focus();
  field.value = query;
  field.dispatchEvent(new reader._iframeWindow.Event("input", { bubbles: true }));
  await sleep(150);
};

// ---- The plugin's page in Zotero's settings ----
// Zotero's settings window, when one is open.
const settingsWindow = () => Services.wm.getMostRecentWindow("zotero:pref");
// The plugin's page in it, by its outermost element; null while Zotero has not put it there.
const paneOf = () => settingsWindow()?.document.getElementById("zotepub-pane") ?? null;
// Wait for the page to be in the settings window and tied to the plugin; true when it is.
const paneReady = () => until(() => !!paneOf() && Zotero.EpubLayout.panes.has(paneOf()), 15000);
// What the page shows: the value of each group of radio buttons, and whether each box is checked.
const paneShows = () => Object.fromEntries([...paneOf().querySelectorAll("[data-zel-setting]")].map(control =>
  [control.getAttribute("data-zel-setting"), control.localName === "checkbox" ? control.checked : control.value]));
// Use a control of the page as a click does: the radio button that gives a value, or a check box.
const usePane = async (setting, value) => {
  let control = paneOf().querySelector(`[data-zel-setting="${setting}"]`);
  (control.localName === "checkbox" ? control : control.querySelector(`radio[value="${value}"]`)).click();
  await settle();
};
// Close Zotero's settings window, and wait until it has gone.
const closeSettings = async () => {
  settingsWindow()?.close();
  await until(() => !settingsWindow(), 5000);
};
