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
  [scope.querySelector("label").textContent, ...[...scope.querySelectorAll("button")].map(button => button.textContent), scope.hidden],
  french ? ["Réglages pour", "Tous les livres", "Ce livre", false] : ["Settings for", "All books", "This book", false]);
same("at first for all books", [active(other).scope, plugin.scope(stateOf(other))], ["all", "all"]);
await press(other, "scope", "book");
same("a book given settings of its own starts with those it had", [active(other).scope, facts(otherView), kept()[stateOf(other).book]?.s?.font, kept()[stateOf(other).book]?.on],
  ["book", [garamond, "0.5", 1.4], "bundled:eb-garamond", true]);
await pickFont(other, "bundled:luciole");
await until(() => facts(otherView)[0] === luciole && stateOf(other).typefaces.get(otherView._iframeDocument)?.get("luciole")?.status === "loaded", 10000);
await openFonts(other, false);
await slide(other, "leading", 170);
await press(other, "size", "natural");
await press(other, "preset", "wide");
await showTab(other, "text");
same("what is then chosen there is for that book alone", [facts(otherView), measure(otherView).side, facts(view), measure(view).side],
  [[luciole, "none", 1.7], "150px", [garamond, "0.5", 1.4], "40px"]);
same("and is kept with the book, not among the shared settings",
  [Zotero.Prefs.get("epubLayout.font"), Zotero.Prefs.get("epubLayout.leading"), Zotero.Prefs.get("epubLayout.side"),
    (({ font, leading, side, size }) => [font, leading, side, size])(kept()[stateOf(other).book].s)],
  ["bundled:eb-garamond", 140, 40, ["bundled:luciole", 170, 150, "natural"]]);
same("its controls show its own values", [active(other).scope, active(other).size, active(other).preset, group.querySelector(".zel-font-button .name").textContent, rows(other, "text").leading.split(" ")[0]],
  ["book", "natural", "wide", "Luciole", "170"]);

// The shared settings changed elsewhere reach the other book only.
await store({ leading: 150 });
same("a change to the shared settings leaves it alone", [facts(otherView)[2], facts(view)[2]], [1.7, 1.5]);
// Zotero's own switch for cutting words is one for all books.
await press(other, "hyphenation", "none");
same("cutting words off is Zotero's own setting, for every book", [Zotero.Prefs.get(HYPHENATE), look(otherView, plain).hyphens, look(view, plain).hyphens], [false, "none", "none"]);
await press(other, "hyphenation", "limited");
same("cut sparingly, it is the book's own choice again", [Zotero.Prefs.get(HYPHENATE), kept()[stateOf(other).book].s.hyphens, Zotero.Prefs.get("epubLayout.hyphens")], [true, "limited", "normal"]);

// ---- Back and forth ----
await press(other, "scope", "all");
await until(() => facts(otherView)[0] === garamond, 8000);
same("back to all books, the book follows them, its own settings kept aside",
  [active(other).scope, facts(otherView), measure(otherView).side, kept()[stateOf(other).book].on, kept()[stateOf(other).book].s.font],
  ["all", [garamond, "0.5", 1.5], "40px", false, "bundled:luciole"]);
await press(other, "scope", "book");
await until(() => facts(otherView)[0] === luciole, 8000);
same("and found again when asked for", [facts(otherView), measure(otherView).side], [[luciole, "none", 1.7], "150px"]);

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
  [[luciole, "none", 1.7], "150px", [garamond, "0.5", 1.5], "40px"]);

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
