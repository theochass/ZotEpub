// Split view, a smaller window, a book closed and opened again, the plugin switched off and on.
errors();
const { AddonManager } = ChromeUtils.importESModule("resource://gre/modules/AddonManager.sys.mjs");
let reader = await openBook();
let view = viewOf(reader);
let internal = reader._internalReader;
await setMode(reader, "paginated", 1);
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
await store(ORIGINAL);
check("a setting changed after a book was closed still reaches the book that is open", !measure(view).styled, measure(view));
view.navigate(Cu.cloneInto({ pageNumber: left }, reader._iframeWindow));
await settle();
let plain = await reopen();
check("the reading resumes where Zotero itself resumes it from the same place", resumed !== "" && resumed === plain, { left, resumed, plain });
await store({ side: 150, block: 80, gap: 100, width: 0 });

// The same book in a window of its own.
let windows = () => Zotero.Reader._readers.filter(other => other._type === "epub" && other.constructor.name === "ReaderWindow");
await Zotero.Reader.open(reader.itemID, null, { openInWindow: true, allowDuplicate: true });
await until(() => windows().some(other => viewOf(other)?.flow), 20000);
await sleep(1000);
let windowed = windows()[0];
let inWindow = windowed && measure(viewOf(windowed));
check("a book opened in a window of its own gets the margins too", !!inWindow && inWindow.styled && inWindow.side === "150px", inWindow);
windowed?.close();
await sleep(800);
await store({ side: 160 });
same("once that window is closed, the book in the tab still follows the settings", measure(view).side, "160px");
await store({ side: 150 });

// Switched off, the plugin leaves nothing behind.
await popupOf(reader, true);
let addon = await AddonManager.getAddonByID(PLUGIN_ID);
await addon.disable();
await settle();
let off = measure(view);
check("switched off, the plugin gives the page back to Zotero", !off.styled && !off.clipped && off.side === "40px", off);
let readerDocument = reader._iframeWindow.document;
check("and takes its controls out of the open popup", !readerDocument.getElementById("epub-layout-group") && !readerDocument.getElementById("epub-layout-ui"));
check("as well as its rule for highlights", !view._iframeDocument.getElementById("annotation-overlay").shadowRoot.getElementById("epub-layout-style"));
await addon.enable();
await until(() => measure(view).styled, 8000);
await settle();
let on = measure(view);
check("switched on again, it lays out the book that is open", on.styled && on.side === "150px", on);
check("and puts its controls back in the open popup", !!readerDocument.getElementById("epub-layout-group"));
await popupOf(reader, false);
await store(ORIGINAL);
same("no error was logged", errors(), []);
return results;
