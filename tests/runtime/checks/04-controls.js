// The controls added to the reader's appearance popup: their tabs, and the margins.
errors();
let reader = await openBook();
let view = viewOf(reader);
await setMode(reader, "paginated", 1);
await reset();
// A chapter with headings and plain paragraphs.
await goTo(reader, "chapitre-02.xhtml");
Zotero.Prefs.set("epubLayout.tab", "text");
let popup = await popupOf(reader);
let group = groupOf(reader);
check("the popup holds the controls", !!group && group.parentNode === popup);
let order = [...popup.children].map(node => node === group ? "ours" : node.querySelector(".reflowable-appearance") ? "text" : node.querySelector(".themes") ? "themes" : "other");
same("they come right after Zotero's own text settings", order.slice(order.indexOf("text"), order.indexOf("text") + 2), ["text", "ours"]);
let french = Zotero.locale.startsWith("fr");
same("they are in three tabs, named in Zotero's language", [...group.querySelectorAll(".zel-tabs button")].map(button => button.textContent),
  french ? ["Texte", "Marges", "Couleurs"] : ["Text", "Margins", "Colours"]);
let shown = () => [...group.querySelectorAll(".zel-panel")].filter(panel => !panel.hidden && panel.getBoundingClientRect().height > 0).map(panel => panel.dataset.panel);
same("one tab is shown at a time", [shown(), active(reader).tab], [["text"], "text"]);
await showTab(reader, "margins");
same("the other one shows the margins, and is remembered", [shown(), active(reader).tab, Zotero.Prefs.get("epubLayout.tab")], [["margins"], "margins", "margins"]);
let labels = panel => [...group.querySelectorAll(`.zel-panel[data-panel="${panel}"] label`)].map(label => label.textContent);
same("the labels of the margins are in Zotero's language", labels("margins"),
  french ? ["Préréglages", "Marges latérales", "Marges haut et bas", "Espace entre les colonnes", "Largeur maximale des lignes"]
    : ["Presets", "Side margins", "Top and bottom margins", "Space between columns", "Maximum line width"]);
same("and so are those of the text", labels("text"),
  french ? ["Préréglages", "Police", "Taille des lettres", "Interligne", "Alignement", "Césure", "Paragraphes", "Finitions"]
    : ["Presets", "Typeface", "Letter size", "Line spacing", "Alignment", "Hyphenation", "Paragraphs", "Finishing touches"]);
same("the sliders show Zotero's values", rows(reader), { side: "40 [40 px]", block: "40 [40 px]", gap: "60 [60 px]", width: "52 [Auto]" });
same("and each choice marks what is in use", active(reader),
  { scope: "all", tab: "margins", textPreset: "original", size: "even", align: "book", hyphenation: "normal", paragraphs: "book", preset: "original" });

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
same("values that are no preset mark none", active(reader).preset, null);
await slide(reader, "width", 52);
same("the last position of the width slider lifts the limit", [stored().width, rows(reader).width], [0, "52 [Auto]"]);

await press(reader, "preset", "wide");
same("a preset sets the four values at once, and stores them all", stored(), { ...ORIGINAL, side: 150, block: 80, gap: 120, width: 30 });
same("and is marked", active(reader).preset, "wide");
await press(reader, "paragraphs", "spaced");
same("a choice of the other tab brings that tab forward", shown(), ["text"]);
let paragraph = () => {
  let style = view._iframeWindow.getComputedStyle(view._iframeDocument.querySelector("replaced-body p + p"));
  return [style.marginBlockEnd !== "0px", style.textIndent !== "0px"];
};
same("spaced paragraphs get a space and no indent", paragraph(), [true, false]);
same("a preset of margins leaves the paragraphs alone", (await press(reader, "preset", "airy"), stored().paragraphs), "spaced");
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

await showTab(reader, "margins");
let count = () => reader._iframeWindow.document.querySelectorAll("#epub-layout-group").length;
same("after all this the controls are there once", count(), 1);
await popupOf(reader, false);
await popupOf(reader, true);
same("and once again when the popup is opened anew, with the stored values and the tab last used",
  [count(), active(reader).preset, active(reader).tab], [1, "airy", "margins"]);
// A value changed elsewhere reaches controls that are open.
await store({ side: 200 });
same("a value changed in the configuration editor shows in the open popup", rows(reader).side, "200 [200 px]");
check("the popup can be scrolled when it is taller than the window", (() => {
  let box = groupOf(reader).parentNode;
  let style = reader._iframeWindow.getComputedStyle(box);
  return style.overflowY === "auto" && box.getBoundingClientRect().bottom <= reader._iframeWindow.innerHeight;
})());
await popupOf(reader, false);
Zotero.Prefs.set("epubLayout.tab", "text");
await reset();
same("no error was logged", errors(), []);
return results;
