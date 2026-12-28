// A book whose text flows, and which declares its typefaces in its own pages. Zotero draws such a book with
// its own typeface unless "Use original font" is on; with it on, the book gets its typefaces back, keeps its
// place when it does, and takes a typeface chosen in the plugin like any other book.
errors();
await reset();
let reader = await openOther("Carnet des vents", BOOK_INLINE);
let view = viewOf(reader);
let page = view._iframeDocument;
let state = Zotero.EpubLayout.states.get(reader._iframeWindow);
await setMode(reader, "paginated", 0);
check("the book is one whose text flows", !view._isFixedLayout && !page.body.classList.contains("fixed-layout"));
await until(() => Zotero.EpubLayout.mended(state) === 2, 8000);
same("its two typefaces are given back to its page as it opens", Zotero.EpubLayout.mended(state), 2);
check("while Zotero draws the text with its own typeface, they are not used and nothing shows",
  usedFaces(view, "replaced-body p").every(line => /^Georgia <- .* \(computer\)$/.test(line)), usedFaces(view, "replaced-body p"));
await ownTypeface(reader, true);
let running = "replaced-body p:not(:has(em))", stressed = "replaced-body em";
let bookFaces = () => {
  let lines = [usedFaces(view, running), usedFaces(view, stressed)];
  return lines[0].length === 1 && /^Carnet <- Bitter.* \(given\)$/.test(lines[0][0]) && lines[1].length === 1 && /^Carnet <- Bitter.*Italic.* \(given\)$/.test(lines[1][0]);
};
await until(() => Zotero.EpubLayout.mended(state) === 2 && bookFaces(), 8000);
check("with the book's own typeface asked of Zotero, its text is drawn with the typefaces it declares, upright and slanted", Zotero.EpubLayout.mended(state) === 2 && bookFaces(), [usedFaces(view, running), usedFaces(view, stressed)]);
check("and nothing else is added to its page", !page.getElementById("epub-layout-style"));

// Further in the book, the place is kept when the typefaces go and come back, though every line changes.
view.navigate(Cu.cloneInto({ href: "text/vent-2.xhtml" }, reader._iframeWindow));
await settle();
for (let i = 0; i < 2; i++) { view.navigateToNextPage(); await sleep(250); }
let first = () => {
  let range = view.flow.startRange;
  return range ? String(range.startContainer.textContent || "").slice(range.startOffset, range.startOffset + 24) : String(view.flow.startCFI);
};
let place = first();
let widthOf = () => Math.round(page.querySelector(running).getBoundingClientRect().height);
let tall = widthOf();
Zotero.Prefs.set("epubLayout.repair", false);
await until(() => Zotero.EpubLayout.mended(state) === 0 && usedFaces(view, "replaced-body p").every(line => / \(computer\)$/.test(line)), 6000);
await settle();
check("without the repair the text is drawn with a typeface of the computer, as in Zotero alone", usedFaces(view, "replaced-body p").every(line => / \(computer\)$/.test(line))
  && widthOf() !== tall, [usedFaces(view, "replaced-body p"), widthOf(), tall]);
same("and the reading stays where it was", first(), place);
Zotero.Prefs.clear("epubLayout.repair");
await until(() => Zotero.EpubLayout.mended(state) === 2 && usedFaces(view, running).some(line => / \(given\)$/.test(line)), 6000);
await settle();
check("with it again, the book's typefaces are back", widthOf() === tall, [widthOf(), tall]);
same("and the reading has still not moved", first(), place);

// A typeface chosen in the plugin replaces the book's, as in any book; Zotero's choice brings the book's back.
await store({ font: "bundled:literata" });
await until(() => look(view, running)?.font.includes("Literata") && usedFaces(view, running).some(line => /Literata/.test(line)), 8000);
check("a typeface chosen in the plugin is the one the text is drawn with", usedFaces(view, running).every(line => /^ZotEpub Literata <- /.test(line)), usedFaces(view, running));
await reset();
await until(() => usedFaces(view, running).some(line => /^Carnet <- Bitter/.test(line)), 6000);
check("and with Zotero's choice the book's own typefaces are back", usedFaces(view, running).every(line => /^Carnet <- Bitter.* \(given\)$/.test(line)), usedFaces(view, running));

// Its controls are those of any book.
await popupOf(reader);
let group = groupOf(reader);
let shown = node => !!node && node.getClientRects().length > 0;
same("its popup has the controls, and no notice", [shown(group.querySelector(".zel-notice")), shown(group.querySelector(".zel-tabs")), [...group.querySelectorAll(".zel-panel")].filter(shown).length],
  [false, true, 1]);
await popupOf(reader, false);
await ownTypeface(reader, false);
await sleep(1500);
await closeReader(reader);
await reset();
same("no error was logged, but Zotero's own for the files it does not find", errors().filter(error => !ownFontErrors(error)), []);
return results;
