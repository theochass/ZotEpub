// Split view, a smaller window, a book closed and opened again, the plugin switched off and on.
errors();
const { AddonManager } = ChromeUtils.importESModule("resource://gre/modules/AddonManager.sys.mjs");
let reader = await openBook();
let view = viewOf(reader);
let internal = reader._internalReader;
await setMode(reader, "paginated", 1);
await reset();
// A place where both columns hold text.
view.navigateToFirstPage();
await settle();
for (let i = 0; i < 2; i++) { view.navigateToNextPage(); await sleep(200); }
await store({ side: 150, block: 80, gap: 100, width: 0 });
let firstColumns = page => page.columns.filter(column => !column.startsWith("-")).slice(0, 2);

internal.toggleVerticalSplit(true);
await until(() => internal._secondaryView?._iframeDocument?.getElementById("epub-layout-style"), 8000);
await settle();
let second = internal._secondaryView;
check("the second half of a split view gets the same margins", !!second && measure(second).styled && measure(second).side === "150px", second && measure(second));
internal.toggleVerticalSplit(false);
await settle();
same("and the first half keeps them when the split is closed", measure(view).side, "150px");

win.resizeTo(1200, 850);
await sleep(900);
let small = measure(view);
same("in a smaller window the margins stay and the columns narrow", [small.side, small.gap, firstColumns(small)], ["150px", "100px", ["150+400", "650+400"]]);
win.resizeTo(1400, 900);
await sleep(900);
same("and widen again with the window", firstColumns(measure(view)), ["150+500", "750+500"]);

// Close the book and open it again, with the settings and then as Zotero lays it out, from the same place in the text.
let reopen = async () => {
  await sleep(1500);
  win.Zotero_Tabs.close(reader.tabID);
  await until(() => !epubReader(), 5000);
  reader = await openBook();
  view = viewOf(reader);
  await sleep(600);
  return String(view.flow.startCFI);
};
view.navigateToFirstPage();
await settle();
for (let i = 0; i < 3; i++) { view.navigateToNextPage(); await sleep(200); }
let left = String(view.flow.startCFI);
let resumed = await reopen();
let reopened = measure(view);
check("a book opened again is laid out with the settings", reopened.styled && reopened.side === "150px" && reopened.gap === "100px", reopened);
same("with its columns in place", firstColumns(reopened), ["150+500", "750+500"]);
await reset();
check("a setting changed after a book was closed still reaches the book that is open", !measure(view).styled, measure(view));
view.navigate(Cu.cloneInto({ pageNumber: left }, reader._iframeWindow));
await settle();
let plain = await reopen();
check("the reading resumes where Zotero itself resumes it from the same place", resumed !== "" && resumed === plain, { left, resumed, plain });
await store({ side: 150, block: 80, gap: 100, width: 0 });

// The same book in a window of its own. Zotero 10 opens a window made for one reader. Zotero 11 has
// no such window: it opens a second main window with the book in a tab, and only for a book that
// has no tab yet, so a second copy of the book is opened there.
// Told by the library tabs, which came with Zotero 11 (Zotero 10 too can open a second main window).
let secondMainWindow = typeof win.ZoteroPane.getLibraryView == "function";
let windows = () => Zotero.Reader._readers.filter(other => other._type === "epub" && other !== reader
  && (other.constructor.name === "ReaderWindow" || (other._window && other._window !== win)));
// While a reader opens, Zotero empties and reloads its record of reading positions, and a position saved
// at that moment is refused with an error of Zotero's own. So the save that follows the change of settings
// is left to finish before another reader is opened.
await sleep(1500);
let inItsWindow = secondMainWindow ? (await bookNamed("Petit abécédaire des marées, second exemplaire", BOOK)).id : reader.itemID;
await Zotero.Reader.open(inItsWindow, null, { openInWindow: true, allowDuplicate: true });
await until(() => windows().some(other => viewOf(other)?.flow), 20000);
await sleep(1000);
let windowed = windows()[0];
let inWindow = windowed && measure(viewOf(windowed));
// In two columns the margin is the one asked for. In one column, which is how the second copy of
// the book opens in Zotero 11, it is the larger of that and the one that centres Zotero's own page
// of 800 pixels.
let marginWanted = !inWindow ? null : inWindow.count === "2" ? "150px" : Math.max(150, Math.ceil((inWindow.width - 800) / 2)) + "px";
check("a book opened in a window of its own gets the margins too", !!inWindow && inWindow.styled && inWindow.side === marginWanted, [inWindow, marginWanted]);
// A window made for one reader is closed through its reader, which then leaves Zotero's list of readers.
if (windowed?.constructor.name === "ReaderWindow") windowed.close();
else windowed?._window.close();
await sleep(800);
await store({ side: 160 });
same("once that window is closed, the book in the tab still follows the settings", measure(view).side, "160px");
await store({ side: 150 });

// A book opened with a typeface of the plugin and an alignment already chosen.
let running = "replaced-body p:not([class])";
await store({ font: "bundled:literata", align: "start", leading: 140 });
await until(() => look(view, running).font.includes("Literata"), 6000);
view.navigateToFirstPage();
await settle();
await reopen();
await until(() => look(view, running)?.font.includes("Literata"), 8000);
await settle();
let opened = [look(view, running), look(view, "replaced-body p.epigraph")];
same("a book opened with a typeface and an alignment chosen gets them, and its centred text stays centred",
  opened.map(text => [text.font, text.spacing, text.align]), [['"ZotEpub Literata", "Literata", serif', 1.4, "start"], ['"ZotEpub Literata", "Literata", serif', 1.4, "center"]]);

// Switched off, the plugin leaves nothing behind.
await popupOf(reader, true);
let readerDocument = reader._iframeWindow.document;
await until(() => faces(readerDocument).length === 6, 6000);
let addon = await AddonManager.getAddonByID(PLUGIN_ID);
await addon.disable();
await settle();
let off = measure(view);
check("switched off, the plugin gives the page back to Zotero", !off.styled && !off.clipped && off.side === "40px", off);
check("and takes its controls out of the open popup", !readerDocument.getElementById("epub-layout-group") && !readerDocument.getElementById("epub-layout-ui"));
check("as well as its rule for highlights", !view._iframeDocument.getElementById("annotation-overlay").shadowRoot.getElementById("epub-layout-style"));
let afterwards = look(view, running);
check("the text is Zotero's again: its typeface, its spacing, justified", !afterwards.font.includes("ZotEpub") && afterwards.spacing > 1.45 && afterwards.align === "justify", afterwards);
let marks = [...view._sectionRenderers].reduce((sum, renderer) => sum + renderer.container.querySelectorAll("[data-zel-align], [data-zel-par], [data-zel-mono], [data-zel-break]").length + (renderer.container.hasAttribute("data-zel-marked") ? 1 : 0), 0);
same("no mark is left in the book, nor a typeface in its page or in the reader's", [marks, faces(view._iframeDocument), faces(readerDocument)], [0, [], []]);
await addon.enable();
await until(() => measure(view).styled && look(view, running).font.includes("Literata"), 8000);
await settle();
let on = measure(view);
check("switched on again, it lays out the book that is open", on.styled && on.side === "150px", on);
same("with the typeface, the spacing and the alignment", [look(view, running).font, look(view, running).spacing, look(view, running).align, look(view, "replaced-body p.epigraph").align],
  ['"ZotEpub Literata", "Literata", serif', 1.4, "start", "center"]);
check("and puts its controls back in the open popup", !!readerDocument.getElementById("epub-layout-group"));
await popupOf(reader, false);
await reset();
same("no error was logged", errors(), []);
return results;
