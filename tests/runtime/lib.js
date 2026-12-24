// SPDX-License-Identifier: AGPL-3.0-or-later
// Helpers shared by the checks. Each check file is the body of an async
// function that ends with `return results;`. Given by the runner: Zotero, win
// (the main window), ROOT (the temporary folder), XPI, VERSION, PLUGIN_ID and
// BOOK (the made-up EPUB the checks read).
const results = [];
const check = (label, passed, detail) => {
  let text = "";
  if (!passed) {
    try { text = typeof detail === "string" ? detail : JSON.stringify(detail) ?? ""; }
    catch { text = String(detail); }
  }
  results.push([label, !!passed, text]);
};
const same = (label, actual, expected) => check(label, JSON.stringify(actual) === JSON.stringify(expected), { actual, expected });
const sleep = ms => new Promise(resolve => win.setTimeout(resolve, ms));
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
  let all = Zotero.getErrors(true).map(error => String(error).slice(0, 300));
  let from = Zotero.__epubLayoutErrors || 0;
  Zotero.__epubLayoutErrors = all.length;
  return all.slice(from).filter(error => !error.includes(offline) && !/proxy|NS_ERROR_(PROXY|NET|UNKNOWN_HOST|CONNECTION)/i.test(error)
    && !/uncaught exception: Object.*xpcom\/file\.js/.test(error) && !/NS_ERROR_SOCKET_ADDRESS_IN_USE.*Integration/.test(error));
};

// ---- The book and its reader ----
const epubReader = () => Zotero.Reader._readers.find(reader => reader._type === "epub");
const viewOf = reader => reader?._internalReader?._primaryView;
// Open the book, importing it the first time, and wait until its page is laid out.
const openBook = async () => {
  let attachment = (await Zotero.Items.getAll(Zotero.Libraries.userLibraryID)).find(item => item.isAttachment() && item.attachmentContentType === "application/epub+zip");
  if (!attachment) {
    let parent = new Zotero.Item("book");
    parent.setField("title", "Petit abécédaire des marées");
    await parent.saveTx();
    attachment = await Zotero.Attachments.importFromFile({ file: BOOK, parentItemID: parent.id });
  }
  await Zotero.Reader.open(attachment.id);
  await until(() => viewOf(epubReader())?.flow, 20000);
  let view = viewOf(epubReader());
  await view.initializedPromise;
  await sleep(400);
  return epubReader();
};
const settle = () => sleep(450);
// The mode of the reader: "paginated" or "scrolled"; one column (0) or two (1).
const setMode = async (reader, flow, spread) => {
  let internal = reader._internalReader;
  if (viewOf(reader).flowMode !== flow) { internal.flowMode = flow; await settle(); }
  if (flow === "paginated" && viewOf(reader).spreadMode !== spread) { internal.spreadMode = spread; await settle(); }
};

// ---- Settings ----
const ORIGINAL = { side: 40, block: 40, gap: 60, width: 0, paragraphs: "book" };
const stored = () => Object.fromEntries(Object.keys(ORIGINAL).map(key => [key, Zotero.Prefs.get("epubLayout." + key)]));
// As the configuration editor would change them.
const store = async values => {
  for (let [key, value] of Object.entries(values)) Zotero.Prefs.set("epubLayout." + key, value);
  await settle();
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

// ---- The appearance popup ----
const popupOf = async (reader, open = true) => {
  reader._internalReader.toggleAppearancePopup(open);
  await sleep(350);
  return reader._iframeWindow.document.querySelector(".appearance-popup");
};
const groupOf = reader => reader._iframeWindow.document.getElementById("epub-layout-group");
const rows = reader => Object.fromEntries([...groupOf(reader).querySelectorAll(".zel-row")].map(row => {
  let input = row.querySelector("input");
  return [row.dataset.setting, input.value + " [" + row.querySelector(".value").textContent + "]" + (input.disabled ? " off" : "")];
}));
const active = reader => [...groupOf(reader).querySelectorAll(".zel-choice button.active")].map(button => button.dataset.value);
// Move a slider as the mouse does: the value changes while it is held, and is let go at the end.
const slide = async (reader, key, value, release = true) => {
  let input = reader._iframeWindow.document.getElementById("epub-layout-" + key);
  input.focus();
  input.value = String(value);
  input.dispatchEvent(new reader._iframeWindow.Event("input", { bubbles: true }));
  await settle();
  if (release) {
    input.dispatchEvent(new reader._iframeWindow.Event("change", { bubbles: true }));
    await sleep(100);
  }
};
const press = async (reader, setting, value) => {
  groupOf(reader).querySelector(`.zel-choice[data-setting="${setting}"] button[data-value="${value}"]`).click();
  await settle();
};
