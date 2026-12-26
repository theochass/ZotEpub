// Margins, spacing and line width on a book shown in two columns.
errors();
let reader = await openBook();
let view = viewOf(reader);
await setMode(reader, "paginated", 1);
await reset();
view.navigateToFirstPage();
await settle();
for (let i = 0; i < 4; i++) { view.navigateToNextPage(); await sleep(150); }
let before = measure(view);

await store({ side: 150, block: 80, gap: 100 });
let wide = measure(view);
same("the margins and the space between columns are those asked for", [wide.side, wide.block, wide.gap, wide.count], ["150px", "80px", "100px", "2"]);
same("two columns share the room that is left", wide.columns.filter(column => !column.startsWith("-")).slice(0, 2), ["150+500", "750+500"]);
check("the text is cut at the edge of the page, so that the next page does not show in the margin", wide.clipped, wide);
same("the place in the book is kept", wide.place, before.place);

// A margin wider than the space between columns: the case Zotero's own layout cannot show.
let lands = new Set();
for (let i = 0; i < 12; i++) {
  view.navigateToNextPage();
  await sleep(150);
  lands.add(measure(view).columns.filter(column => !column.startsWith("-")).slice(0, 2).join(" | "));
}
same("twelve pages on, the columns still stand in the same place", [...lands].filter(land => land.includes("|")), ["150+500 | 750+500"]);
// Back to where both columns hold text.
view.navigateToFirstPage();
await settle();
for (let i = 0; i < 4; i++) { view.navigateToNextPage(); await sleep(150); }

let place = measure(view).place;
await store({ width: 26 });
let capped = measure(view);
let columns = capped.columns.filter(column => !column.startsWith("-")).slice(0, 2);
same("a line width makes the columns narrower and centres the page", columns, ["200+450", "750+450"]);
same("the margins grow to meet the page, in whole pixels", capped.side, "200px");
same("the place in the book is kept again", capped.place, place);

// Bigger text: the lines keep their length in characters, so the columns widen.
let internal = reader._internalReader;
internal.zoomIn();
await settle();
let zoomed = measure(view);
check("with bigger text the columns widen, to hold as many characters",
  parseInt(zoomed.columns.find(column => !column.startsWith("-")).split("+")[1]) > 450, zoomed);
internal.zoomReset();
await settle();

// Highlights are drawn on a layer of their own: it is cut where the neighbouring page would show.
await store({ side: 200, gap: 40, width: 0 });
let layer = view._iframeDocument.getElementById("annotation-overlay").shadowRoot;
let cuts = () => [...layer.querySelectorAll(".annotation-container")].map(node => view._iframeWindow.getComputedStyle(node));
check("the layer of the highlights has its rule", !!layer.getElementById("epub-layout-style"));
check("highlights of the neighbouring page are cut out of the margin, 164 px from each side",
  cuts().length > 0 && cuts().every(style => /1236px/.test(style.clipPath) && /164px\)$/.test(style.clipPath)), cuts().map(style => style.clipPath));
check("and highlights still blend with the text under them", cuts().some(style => style.mixBlendMode === "multiply"), cuts().map(style => style.mixBlendMode));

await reset();
let back = measure(view);
check("back at Zotero's values, the rules are taken away", !back.styled && !back.clipped, back);
same("and Zotero's own layout is there again", [back.side, back.block, back.gap], ["40px", "40px", "60px"]);
check("the layer of the highlights is left as Zotero made it", !layer.getElementById("epub-layout-style") && cuts().every(style => style.clipPath === "none"));
same("no error was logged", errors(), []);
return results;
