// The controls added to the reader's appearance popup.
errors();
let reader = await openBook();
let view = viewOf(reader);
await setMode(reader, "paginated", 1);
await store(ORIGINAL);
let popup = await popupOf(reader);
let group = groupOf(reader);
check("the popup holds the margin controls", !!group && group.parentNode === popup);
let order = [...popup.children].map(node => node === group ? "margins" : node.querySelector(".reflowable-appearance") ? "text" : node.querySelector(".themes") ? "themes" : "other");
same("they come right after Zotero's own text settings", order.slice(order.indexOf("text"), order.indexOf("text") + 2), ["text", "margins"]);
let french = Zotero.locale.startsWith("fr");
same("their labels are in Zotero's language", [...group.querySelectorAll("label")].map(label => label.textContent),
  french ? ["Marges", "Marges latérales", "Marges haut et bas", "Espace entre les colonnes", "Largeur maximale des lignes", "Paragraphes"]
    : ["Margins", "Side margins", "Top and bottom margins", "Space between columns", "Maximum line width", "Paragraphs"]);
same("they show Zotero's values", rows(reader), { side: "40 [40 px]", block: "40 [40 px]", gap: "60 [60 px]", width: "52 [Auto]" });
same("and mark the preset and the paragraphs in use", active(reader), ["original", "book"]);

await slide(reader, "side", 130, false);
same("while a slider is held, the page follows", measure(view).side, "130px");
same("and nothing is stored yet", stored().side, 40);
await slide(reader, "side", 130);
same("the value is stored when the slider is let go", stored().side, 130);
await slide(reader, "block", 70);
await slide(reader, "gap", 90);
await slide(reader, "width", 30);
same("each slider reaches the page", [measure(view).side, measure(view).block, measure(view).gap], ["135px", "70px", "90px"]);
same("and its value is written beside it", rows(reader),
  { side: "130 [130 px]", block: "70 [70 px]", gap: "90 [90 px]", width: french ? "30 [≈ 65 car.]" : "30 [≈ 65 char.]" });
same("values that are no preset mark none", active(reader), ["book"]);
await slide(reader, "width", 52);
same("the last position of the width slider lifts the limit", [stored().width, rows(reader).width], [0, "52 [Auto]"]);

await press(reader, "preset", "wide");
same("a preset sets the four values at once, and stores them all", stored(), { side: 150, block: 80, gap: 120, width: 30, paragraphs: "book" });
same("and is marked", active(reader), ["wide", "book"]);
await press(reader, "paragraphs", "spaced");
let paragraph = () => {
  let style = view._iframeWindow.getComputedStyle(view._iframeDocument.querySelector("replaced-body p + p"));
  return [style.marginBlockEnd !== "0px", style.textIndent !== "0px"];
};
same("spaced paragraphs get a space and no indent", paragraph(), [true, false]);
same("a preset leaves the paragraphs alone", (await press(reader, "preset", "airy"), stored().paragraphs), "spaced");
await press(reader, "paragraphs", "indented");
same("indented paragraphs get an indent and no space", paragraph(), [false, true]);
let afterHeading = view._iframeWindow.getComputedStyle(view._iframeDocument.querySelector("replaced-body h2 + p")).textIndent;
same("but not the paragraph that follows a heading", afterHeading, "0px");
await press(reader, "paragraphs", "book");
same("the book's own paragraphs come back", paragraph(), [false, false]);

await setMode(reader, "paginated", 1);
same("in two columns every slider is in use", Object.values(rows(reader)).filter(row => row.endsWith(" off")).length, 0);
await setMode(reader, "paginated", 0);
same("in one column the space between columns is greyed", Object.entries(rows(reader)).filter(([, row]) => row.endsWith(" off")).map(([key]) => key), ["gap"]);
await setMode(reader, "scrolled");
same("when the book scrolls, so are the top and bottom margins", Object.entries(rows(reader)).filter(([, row]) => row.endsWith(" off")).map(([key]) => key), ["block", "gap"]);
await setMode(reader, "paginated", 1);

same("after all this the controls are there once", reader._iframeWindow.document.querySelectorAll("#epub-layout-group").length, 1);
await popupOf(reader, false);
await popupOf(reader, true);
same("and once again when the popup is opened anew, with the stored values", [reader._iframeWindow.document.querySelectorAll("#epub-layout-group").length, active(reader)], [1, ["airy", "book"]]);
// A value changed elsewhere reaches controls that are open.
await store({ side: 200 });
same("a value changed in the configuration editor shows in the open popup", rows(reader).side, "200 [200 px]");
await popupOf(reader, false);
await store(ORIGINAL);
same("no error was logged", errors(), []);
return results;
