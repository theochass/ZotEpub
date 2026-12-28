// A book can have settings of its own while the others keep those they share; and a typeface chosen is drawn with small letters of one height.
errors();
let reader = await openBook();
let view = viewOf(reader);
await setMode(reader, "paginated", 1);
await reset();
let plugin = Zotero.EpubLayout;
let french = Zotero.locale.startsWith("fr");
let plain = "replaced-body p:not([class])";
let stateOf = one => Zotero.EpubLayout.states.get(one._iframeWindow);
let kept = () => JSON.parse(Zotero.Prefs.get("epubLayout.books") || "{}");
// The typeface of the text, how its letters are sized, and its line spacing.
let facts = v => {
  let style = v._iframeWindow.getComputedStyle(v._iframeDocument.querySelector("replaced-body"));
  return [style.fontFamily, style.fontSizeAdjust, look(v, plain).spacing];
};
// How wide the first twelve letters of the text are drawn.
let lettersWidth = v => {
  let walker = v._iframeDocument.createTreeWalker(v._iframeDocument.querySelector(plain), 4);
  let node = walker.nextNode();
  let range = v._iframeDocument.createRange();
  range.setStart(node, 0);
  range.setEnd(node, 12);
  return range.getBoundingClientRect().width;
};
let garamond = '"ZotEpub EB Garamond", "EB Garamond", serif', luciole = '"ZotEpub Luciole", "Luciole", sans-serif';

// ---- The size of the letters ----
await store({ font: "bundled:eb-garamond", leading: 140 });
await until(() => facts(view)[0] === garamond && stateOf(reader).typefaces.get(view._iframeDocument)?.get("eb-garamond")?.status === "loaded", 10000);
await settle();
same("a typeface chosen is drawn with small letters of one height, the line spacing unchanged", facts(view), [garamond, "0.5", 1.4]);
let evened = lettersWidth(view);
await store({ size: "natural" });
let natural = lettersWidth(view);
same("or at its own size, when that is asked", facts(view), [garamond, "none", 1.4]);
check("a Garamond, small of itself, is drawn larger when evened", evened > natural * 1.12 && evened < natural * 1.4, [evened, natural]);
await store({ font: "bundled:merriweather" });
await until(() => stateOf(reader).typefaces.get(view._iframeDocument)?.get("merriweather")?.status === "loaded", 10000);
await settle();
let large = lettersWidth(view);
await store({ size: "even" });
let brought = lettersWidth(view);
check("and Merriweather, large of itself, smaller", brought < large * 0.97 && brought > large * 0.8, [brought, large]);
await store({ font: "", size: "even" });
same("without a typeface chosen, nothing is resized", facts(view)[1], "none");
await store({ font: "bundled:eb-garamond" });
await until(() => facts(view)[0] === garamond, 8000);

// ---- A second book ----
let parent = new Zotero.Item("book");
parent.setField("title", "Second livre");
await parent.saveTx();
let copy = await Zotero.Attachments.importFromFile({ file: BOOK, parentItemID: parent.id });
// Zotero reloads its synced settings when a reader opens: the first one must have nothing left to save by then.
await sleep(1500);
await Zotero.Reader.open(copy.id);
let found = () => Zotero.Reader._readers.find(one => one.itemID === copy.id);
await until(() => viewOf(found())?.flow, 20000);
let other = found(), otherView = viewOf(other);
await otherView.initializedPromise;
// Two columns, as the first book: the margins are then those asked for, with no page to centre.
await setMode(other, "paginated", 1);
await until(() => facts(otherView)[0] === garamond, 10000);
await settle();
check("each book is named by its library and its key", /^\d+\/[A-Z0-9]{8}$/.test(stateOf(reader).book) && /^\d+\/[A-Z0-9]{8}$/.test(stateOf(other).book)
  && stateOf(reader).book !== stateOf(other).book, [stateOf(reader).book, stateOf(other).book]);
same("a book opened later takes the settings all books share", facts(otherView), [garamond, "0.5", 1.4]);

// ---- Settings of its own ----
await popupOf(other);
let group = groupOf(other);
let scope = group.querySelector(".zel-scope");
same("the controls say whom they are for, in Zotero's language",
  [scope.getAttribute("aria-label"), ...[...scope.querySelectorAll("button")].map(button => button.textContent), scope.hidden],
  french ? ["Réglages pour", "Tous les livres", "Ce livre", false] : ["Settings for", "All books", "This book", false]);
check("and what a book can have of its own, when the choice is pointed at", /interligne|line spacing/.test(scope.querySelector('button[data-value="book"]').title), scope.querySelector('button[data-value="book"]').title);
same("at first for all books", [active(other).scope, plugin.scope(stateOf(other))], ["all", "all"]);
await press(other, "scope", "book");
same("a book given settings of its own starts with those it had", [active(other).scope, facts(otherView), kept()[stateOf(other).book]?.s?.font, kept()[stateOf(other).book]?.on],
  ["book", [garamond, "0.5", 1.4], "bundled:eb-garamond", true]);
await pickFont(other, "bundled:luciole");
await until(() => facts(otherView)[0] === luciole && stateOf(other).typefaces.get(otherView._iframeDocument)?.get("luciole")?.status === "loaded", 10000);
await openFonts(other, false);
await slide(other, "leading", 170);
await press(other, "align", "start");
await press(other, "paragraphs", "spaced");
await press(other, "preset", "wide");
same("what is then chosen there is for that book alone", [facts(otherView), look(otherView, plain).align, measure(otherView).side, facts(view), look(view, plain).align, measure(view).side],
  [[luciole, "0.5", 1.7], "start", "150px", [garamond, "0.5", 1.4], "justify", "40px"]);
same("and is kept with the book, not among the shared settings",
  [Zotero.Prefs.get("epubLayout.font"), Zotero.Prefs.get("epubLayout.leading"), Zotero.Prefs.get("epubLayout.align"), Zotero.Prefs.get("epubLayout.side"),
    (({ font, leading, align, paragraphs, side }) => [font, leading, align, paragraphs, side])(kept()[stateOf(other).book].s)],
  ["bundled:eb-garamond", 140, "book", 40, ["bundled:luciole", 170, "start", "spaced", 150]]);
same("a book keeps a typeface, a line spacing, an alignment, paragraphs and margins of its own, and nothing else",
  Object.keys(kept()[stateOf(other).book].s), ["side", "block", "gap", "width", "font", "leading", "align", "paragraphs"]);
same("its controls show its own values", [active(other).scope, active(other).align, active(other).paragraphs, active(other).preset, group.querySelector(".zel-font-button .name").textContent, rows(other, "text").leading.split(" ")[0]],
  ["book", "start", "spaced", "wide", "Luciole", "170"]);

// The shared settings changed elsewhere reach the other book only.
await store({ leading: 150 });
same("a change to the shared settings leaves it alone", [facts(otherView)[2], facts(view)[2]], [1.7, 1.5]);
// The size of the letters, the cutting of words and the finishing touches are the same for every book.
await store({ size: "natural", hyphens: "limited", figures: "oldstyle" });
let shared = v => [facts(v)[1], look(v, plain).limit, v._iframeWindow.getComputedStyle(v._iframeDocument.querySelector(plain)).fontVariantNumeric];
same("what all books share reaches the book with settings of its own as it does the others", [shared(otherView), shared(view)], [["none", "6 3", "oldstyle-nums"], ["none", "6 3", "oldstyle-nums"]]);
same("and is no part of what is kept with the book", Object.keys(kept()[stateOf(other).book].s).filter(key => ["size", "hyphens", "headings", "figures", "rhythm"].includes(key)), []);
await store({ size: "even", hyphens: "normal", figures: "book" });
same("taken back, it leaves both", [shared(otherView), shared(view)], [["0.5", "auto", "normal"], ["0.5", "auto", "normal"]]);
// A preset chosen for this book alone sets its own settings only.
await press(other, "textPreset", "book");
await until(() => facts(otherView)[0].includes("Literata"), 8000);
same("a text preset chosen for this book sets what the book has of its own, and is marked",
  [active(other).textPreset, facts(otherView)[2], look(otherView, plain).align, kept()[stateOf(other).book].s.paragraphs, measure(otherView).side], ["book", 1.35, "justify", "indented", "150px"]);
same("it leaves alone what all books share, and the other book",
  [Zotero.Prefs.get("epubLayout.hyphens"), Zotero.Prefs.get("epubLayout.rhythm"), Zotero.Prefs.get("epubLayout.font"), shared(otherView), facts(view)], ["normal", "book", "bundled:eb-garamond", ["0.5", "auto", "normal"], [garamond, "0.5", 1.5]]);
await pickFont(other, "bundled:luciole");
await until(() => facts(otherView)[0] === luciole, 8000);
await openFonts(other, false);
await slide(other, "leading", 170);
same("a value of one's own unmarks it", active(other).textPreset, null);

// ---- Back and forth ----
await press(other, "scope", "all");
await until(() => facts(otherView)[0] === garamond, 8000);
same("back to all books, the book follows them, its own settings kept aside",
  [active(other).scope, facts(otherView), measure(otherView).side, kept()[stateOf(other).book].on, kept()[stateOf(other).book].s.font],
  ["all", [garamond, "0.5", 1.5], "40px", false, "bundled:luciole"]);
await press(other, "scope", "book");
await until(() => facts(otherView)[0] === luciole, 8000);
same("and found again when asked for", [facts(otherView), measure(otherView).side], [[luciole, "0.5", 1.7], "150px"]);

// ---- The first book's controls ----
await popupOf(other, false);
await Zotero.getMainWindow().Zotero_Tabs.select(reader.tabID);
await sleep(500);
await popupOf(reader);
same("the other book's controls are still for all books, with the shared values",
  [active(reader).scope, groupOf(reader).querySelector(".zel-font-button .name").textContent, rows(reader, "text").leading.split(" ")[0]], ["all", "EB Garamond", "150"]);
await popupOf(reader, false);

// ---- Kept from one session to the next ----
let addon = await ChromeUtils.importESModule("resource://gre/modules/AddonManager.sys.mjs").AddonManager.getAddonByID(PLUGIN_ID);
await addon.disable();
await settle();
same("switched off, both books are as Zotero shows them", [measure(otherView).styled, measure(view).styled], [false, false]);
await addon.enable();
await until(() => Zotero.EpubLayout && facts(otherView)[0] === luciole && facts(view)[0] === garamond, 12000);
await settle();
same("switched on again, each book has its settings back", [facts(otherView), measure(otherView).side, facts(view), measure(view).side],
  [[luciole, "0.5", 1.7], "150px", [garamond, "0.5", 1.5], "40px"]);

// ---- A book's settings as an earlier version kept them ----
// Version 0.5 kept every setting with each book, the five that all books now share included.
let earlier = JSON.stringify({ [stateOf(other).book]: { on: true, at: 7, s: { ...ORIGINAL, font: "bundled:luciole", leading: 160, side: 90, size: "natural", hyphens: "limited", headings: "balanced", figures: "oldstyle", rhythm: "lines" } } });
Zotero.Prefs.set("epubLayout.books", earlier);
await until(() => facts(otherView)[2] === 1.6, 8000);
await settle();
same("of such a line the book takes its own typeface, line spacing and margins, and nothing of what all books now share",
  [facts(otherView), measure(otherView).side, shared(otherView), otherView._iframeWindow.getComputedStyle(otherView._iframeDocument.querySelector("replaced-body h1")).textWrap === "balance"],
  [[luciole, "0.5", 1.6], "90px", ["0.5", "auto", "normal"], false]);
await store({ figures: "oldstyle" });
await Zotero.getMainWindow().Zotero_Tabs.select(other.tabID);
await sleep(500);
await popupOf(other);
same("the line is left as it was stored while the book's own settings stay the same, whatever else changes or is looked at",
  [Zotero.Prefs.get("epubLayout.books") === earlier, active(other).scope, rows(other, "text").leading.split(" ")[0], shared(otherView)[2]], [true, "book", "160", "oldstyle-nums"]);
await press(other, "align", "start");
same("and written anew, without those five, once one of them changes",
  [Object.keys(kept()[stateOf(other).book].s), kept()[stateOf(other).book].s.align, kept()[stateOf(other).book].at > 7], [["side", "block", "gap", "width", "font", "leading", "align", "paragraphs"], "start", true]);
await popupOf(other, false);
await store({ figures: "book" });

// ---- What cannot be read ----
Zotero.Prefs.set("epubLayout.books", "{ this is not what was stored");
await until(() => facts(otherView)[0] === garamond, 8000);
same("settings of books that cannot be read are no settings: the book follows the others", [facts(otherView), Zotero.EpubLayout.scope(stateOf(other))], [[garamond, "0.5", 1.5], "all"]);

// ---- Leave things as they were ----
await other.close();
await sleep(600);
await parent.eraseTx();
await reset();
await Zotero.getMainWindow().Zotero_Tabs.select(reader.tabID);
await settle();
same("one book is left open, laid out by Zotero", [Zotero.Reader._readers.filter(one => one._type === "epub").length, measure(view).styled, Zotero.Prefs.get("epubLayout.books")], [1, false, ""]);
same("no error was logged", errors(), []);
return results;
