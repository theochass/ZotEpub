// The controls of the text: the list of typefaces, the line spacing, the alignment, the presets.
errors();
let reader = await openBook();
let view = viewOf(reader);
await setMode(reader, "paginated", 1);
await reset();
view.navigateToFirstPage();
await settle();
let french = Zotero.locale.startsWith("fr");
let plain = "replaced-body p:not([class])";
let readerWindow = reader._iframeWindow, readerDocument = readerWindow.document;
await popupOf(reader);
let group = groupOf(reader);

// ---- The list of typefaces ----
let button = group.querySelector(".zel-font-button");
let panel = group.querySelector(".zel-font-panel");
same("the typeface is Zotero's until one is chosen, and the list is closed", [button.querySelector(".name").textContent, button.getAttribute("aria-expanded"), panel.hidden],
  [french ? "Par défaut" : "Default", "false", true]);
await openFonts(reader);
same("the button opens the list", [button.getAttribute("aria-expanded"), panel.hidden], ["true", false]);
// The list takes the whole width of the popup, under the line of the typeface, and no more.
let within = node => {
  let style = readerWindow.getComputedStyle(group.parentNode), outer = group.parentNode.getBoundingClientRect(), box = node.getBoundingClientRect();
  return [Math.round(box.left - outer.left - parseFloat(style.paddingLeft)), Math.round(outer.right - parseFloat(style.paddingRight) - box.right)];
};
same("under the line of the typeface, as wide as the popup allows", [within(panel), panel.getBoundingClientRect().top >= button.getBoundingClientRect().bottom, group.parentNode.scrollWidth <= group.parentNode.clientWidth],
  [[0, 0], true, true]);
check("its search field and its names are in the reader's round of the controls", group.querySelector(".zel-font-search").hasAttribute("data-tabstop") && group.querySelector(".zel-font-list").hasAttribute("data-tabstop"));
let offered = fontList(reader);
let headings = french
  ? ["# Fournies · avec empattements", "# Fournies · sans empattements", "# Fournies · lisibilité renforcée"]
  : ["# Included · with serifs", "# Included · without serifs", "# Included · easier to make out"];
same("which starts with Zotero's choice and the typefaces of the plugin, kind by kind", offered.slice(0, 15),
  [french ? "Par défaut *" : "Default *", headings[0], "Literata", "Source Serif 4", "Merriweather", "Libre Baskerville", "Crimson Pro", "EB Garamond", "Bitter",
    headings[1], "Source Sans 3", headings[2], "Atkinson Hyperlegible Next", "Luciole", "Lexend"]);
let computer = offered.slice(16);
check("then at most twenty-one of the computer's, under a heading of their own", computer.length <= 21 && (computer.length === 0 || offered[15] === (french ? "# Sur cet ordinateur" : "# On this computer")), offered);
check("none of them one of the plugin's own, nor a heading", !computer.some(line => line.startsWith("# ") || offered.slice(0, 15).includes(line)), computer);
let literata = fontOption(reader, "bundled:literata");
let ours = [...group.querySelectorAll(".zel-font-option")].filter(option => option.dataset.value.startsWith("bundled:"));
check("each of the plugin's typefaces says what it is for", ours.length === 11 && ours.every(option => option.title.length > 20), ours.map(option => option.title));
// Twenty-six files in all: the list needs every one of them.
await until(() => faces(readerDocument).length === 26 && faces(readerDocument).every(face => face.endsWith("loaded")), 12000);
check("each name is written in its own typeface", literata.style.fontFamily.includes("ZotEpub Literata") && faces(readerDocument).length === 26
  && faces(readerDocument).every(face => face.endsWith("loaded")), faces(readerDocument));

await pickFont(reader, "bundled:literata");
await until(() => look(view, plain).font.includes("Literata"), 6000);
same("a name clicked is the typeface of the book, and is stored", [look(view, plain).font, stored().font], ['"ZotEpub Literata", "Literata", serif', "bundled:literata"]);
same("the button says its name, and the list marks it", [button.querySelector(".name").textContent, fontList(reader).filter(line => line.endsWith(" *"))], ["Literata", ["Literata *"]]);
same("the list stays open, for trying another", panel.hidden, false);
let opacity = selector => readerWindow.getComputedStyle(readerDocument.querySelector(selector)).opacity;
same("Zotero's switch for the book's typeface is dimmed while it has no effect", opacity(".reflowable-appearance > :has(#use-original-font)"), "0.4");
same("no text preset is in use any more", active(reader).textPreset, null);

// A typeface of the computer, found by searching. The name searched is one the computer has.
let installed = Cc["@mozilla.org/gfx/fontenumerator;1"].createInstance(Ci.nsIFontEnumerator).EnumerateAllFonts();
let name = installed.find(family => /^[A-Za-z]{5,}$/.test(family) && !computer.includes(family) && !["Literata", "Merriweather", "Bitter", "Lexend"].includes(family));
check("the computer has a typeface to search for", !!name, installed.length);
await searchFonts(reader, "zzqqzz");
same("a search that finds nothing says so", fontList(reader), [french ? "# Aucune police ne porte ce nom" : "# No typeface has this name"]);
await searchFonts(reader, "garam");
same("a search finds the plugin's own typefaces first", fontList(reader).slice(0, 2), [french ? "# Polices trouvées" : "# Typefaces found", "EB Garamond"]);
same("under the setting that names the plugin's copy", group.querySelector(".zel-font-option").dataset.value, "bundled:eb-garamond");
await searchFonts(reader, name.slice(0, 4).toUpperCase());
let found = fontList(reader);
check("a search lists the installed typefaces whose name holds what is typed", found[0] === (french ? "# Polices trouvées" : "# Typefaces found") && found.includes(name) && found.length <= 41, found);
fontOption(reader, name).click();
await settle();
same("one of them clicked is stored under its name, and used", [stored().font, look(view, plain).font.startsWith(`"${name}"`)], [name, true]);
await searchFonts(reader, "");
check("once the search is over, it is still in the list, and marked", fontList(reader).includes(name + " *"), fontList(reader));
// Keys in the search field: down goes into the list, Enter takes the first name found.
let field = group.querySelector(".zel-font-search");
await searchFonts(reader, name);
field.dispatchEvent(new readerWindow.KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true, cancelable: true }));
check("from the search field, the down arrow goes to the first name found",
  readerDocument.activeElement?.classList.contains("zel-font-option") && readerDocument.activeElement === group.querySelector(".zel-font-option"), readerDocument.activeElement?.outerHTML?.slice(0, 200));
await searchFonts(reader, "");
fontOption(reader, "bundled:literata").click();
await settle();
await searchFonts(reader, name);
field.dispatchEvent(new readerWindow.KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true }));
await settle();
same("and Enter takes it", stored().font, group.querySelector(".zel-font-option").dataset.value);
await searchFonts(reader, "");
fontOption(reader, "").click();
await settle();
same("the first line gives the typeface back to Zotero", [stored().font, button.querySelector(".name").textContent, measure(view).styled], ["", french ? "Par défaut" : "Default", false]);
await openFonts(reader, false);
same("the button closes the list", [button.getAttribute("aria-expanded"), panel.hidden], ["false", true]);
check("and what is closed is out of the reader's round of the controls", !group.querySelector(".zel-font-search").hasAttribute("data-tabstop") && !group.querySelector(".zel-font-list").hasAttribute("data-tabstop"));

// ---- The line spacing ----
let written = number => number.toLocaleString(Zotero.locale, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
let spacing = rows(reader, "text").leading;
let resetButton = group.querySelector(".zel-reset");
check("while Zotero decides, the slider stands at the book's spacing and says so", / \[Zotero\]$/.test(spacing) && Math.abs(Number(spacing.split(" ")[0]) - look(view, plain).spacing * 100) <= 2.5, spacing);
check("and the button that goes back to Zotero's is hidden", resetButton.classList.contains("hidden"));
await slide(reader, "leading", 140, false);
same("while the slider is held, the book follows", [look(view, plain).spacing, stored().leading], [1.4, 0]);
await slide(reader, "leading", 140);
same("the value is stored when it is let go, and written as a multiple", [stored().leading, rows(reader, "text").leading], [140, `140 [${written(1.4)}]`]);
same("Zotero's own slider is dimmed while it has no effect", opacity(".reflowable-appearance .row:has(#line-height)"), "0.4");
check("and the button that goes back to Zotero's is there", !resetButton.classList.contains("hidden"));
resetButton.click();
await settle();
check("it gives the line spacing back to Zotero", stored().leading === 0 && / \[Zotero\]$/.test(rows(reader, "text").leading) && resetButton.classList.contains("hidden")
  && opacity(".reflowable-appearance .row:has(#line-height)") === "1", rows(reader, "text"));

// ---- The alignment ----
await press(reader, "align", "start");
same("the alignment chosen is stored, used and marked", [stored().align, look(view, plain).align, active(reader).align], ["start", "start", "start"]);
await press(reader, "align", "justify");
same("justified, likewise", [stored().align, look(view, plain).align, active(reader).align], ["justify", "justify", "justify"]);
await press(reader, "align", "book");
same("and the book's own comes back", [stored().align, active(reader).align], ["book", "book"]);

// ---- The presets, for all books ----
same("with Zotero's values, the preset marked is Zotero's", active(reader).textPreset, "original");
Zotero.Prefs.set(HYPHENATE, false);
await press(reader, "paragraphs", "indented");
await press(reader, "textPreset", "recommended");
await until(() => look(view, plain).font.includes("Literata"), 6000);
same("the recommended preset sets a typeface, a line spacing and limited hyphenation, and stores them",
  stored(), { ...ORIGINAL, font: "bundled:literata", leading: 140, hyphens: "limited", paragraphs: "indented" });
same("it turns cutting on, which it needs", Zotero.Prefs.get(HYPHENATE), true);
let advised = look(view, plain);
same("the book shows it", [advised.font, advised.spacing, advised.limit, advised.align], ['"ZotEpub Literata", "Literata", serif', 1.4, "6 3", "justify"]);
same("and it is marked, with what it sets", [active(reader).textPreset, button.querySelector(".name").textContent, rows(reader, "text").leading],
  ["recommended", "Literata", `140 [${written(1.4)}]`]);
same("it leaves the paragraphs and the margins alone", [active(reader).paragraphs, active(reader).preset], ["indented", "original"]);
// The cutting of words is chosen in Zotero's settings: the popup does not show it, and marks its presets without it.
Zotero.Prefs.set(HYPHENATE, false);
await store({ hyphens: "normal" });
same("a preset is marked by what the popup shows: the cutting of words changed elsewhere leaves the mark", [look(view, plain).hyphens, active(reader).textPreset], ["none", "recommended"]);
await slide(reader, "leading", 150);
same("a line spacing of one's own unmarks it", active(reader).textPreset, null);
await press(reader, "textPreset", "original");
same("Zotero's preset gives the whole text back to Zotero, paragraphs included, and stores that", stored(), ORIGINAL);
same("without touching Zotero's own setting for cutting", [Zotero.Prefs.get(HYPHENATE), active(reader).textPreset], [false, "original"]);
check("for all books, a preset says nothing of a single book", [...group.querySelectorAll('.zel-choice[data-setting="textPreset"] button')].every(button =>
  button.title.length > 40 && !button.title.includes(french ? "Pour ce livre seul" : "For this book alone")));

await popupOf(reader, false);
await reset();
check("at the end the book is as Zotero lays it out", !measure(view).styled, measure(view));
same("no error was logged", errors(), []);
return results;
