// The pairs of colours: each joins the themes of Zotero's reader when chosen, once, and is put to use as
// Zotero's own themes are.
errors();
let reader = await openBook();
let view = viewOf(reader);
await reset();
let french = Zotero.locale.startsWith("fr");
let library = Zotero.Libraries.userLibraryID;
let themes = () => { let stored = Zotero.SyncedSettings.get(library, "readerCustomThemes"); return Array.isArray(stored) ? stored : []; };
let plugin = Zotero.EpubLayout;
let state = plugin.states.get(reader._iframeWindow);
// By day or by night, as the computer has it: Zotero keeps a theme for each.
let pref = plugin.themePref(state);
let other = pref === "reader.lightTheme" ? "reader.darkTheme" : "reader.lightTheme";
let started = [Zotero.Prefs.get(pref), Zotero.Prefs.get(other)];
let root = view._iframeDocument.documentElement;
let colours = () => [root.style.getPropertyValue("--background-color").toUpperCase(), root.style.getPropertyValue("--text-color").toUpperCase()];
same("Zotero's reader starts with no theme of the user's", themes(), []);
let original = colours();

await popupOf(reader);
let group = groupOf(reader);
await showTab(reader, "colours");
let shown = node => !!node && node.getClientRects().length > 0;
let swatches = () => [...group.querySelectorAll(".zel-swatch")];
same("a third tab shows six pairs of colours, by name", [group.querySelector('.zel-tabs button[data-value="colours"]').textContent, swatches().map(swatch => swatch.querySelector(".name").textContent)],
  [french ? "Couleurs" : "Colours", french ? ["Papier", "Crème", "Pêche", "Gris", "Nuit", "Nuit chaude"] : ["Paper", "Cream", "Peach", "Grey", "Night", "Warm night"]]);
let rgb = colour => "rgb(" + [1, 3, 5].map(at => parseInt(colour.slice(at, at + 2), 16)).join(", ") + ")";
same("each drawn in its own colours", swatches().map(swatch => [swatch.dataset.pair, swatch.style.backgroundColor, swatch.style.color]),
  [["paper", rgb("#FAF4E8"), rgb("#121212")], ["cream", rgb("#FAFAC8"), rgb("#000000")], ["peach", rgb("#EDD1B0"), rgb("#000000")],
    ["grey", rgb("#D7D7DB"), rgb("#15141A")], ["night", rgb("#121212"), rgb("#E0E0E0")], ["warmNight", rgb("#282828"), rgb("#EBDBB2")]]);
check("and each says where it comes from and how far apart its colours are", swatches().every(swatch => swatch.title.length > 60 && /\d+([.,]\d)? (pour|to) 1\.$/.test(swatch.title)),
  swatches().map(swatch => swatch.title));
same("the paper says a contrast of 17.1", /17[.,]1 (pour|to) 1\.$/.test(swatches()[0].title), true);
same("none is marked while Zotero's own colours are in use, and the tab is the only one shown",
  [swatches().filter(swatch => swatch.classList.contains("active")).length, [...group.querySelectorAll(".zel-panel")].filter(shown).map(panel => panel.dataset.panel)], [0, ["colours"]]);
same("the choice between all books and this one is not offered for colours, which are Zotero's own setting", shown(group.querySelector(".zel-scope")), false);
same("the tab is remembered", Zotero.Prefs.get("epubLayout.tab"), "colours");

// ---- A pair is chosen ----
let choose = async name => { swatches().find(swatch => swatch.dataset.pair === name).click(); await settle(); };
await choose("paper");
await until(() => Zotero.Prefs.get(pref) === "custom-zotepub-paper" && colours()[0] === "#FAF4E8", 6000);
same("a pair chosen joins the themes of Zotero's reader, as one added by hand", themes(),
  [{ id: "custom-zotepub-paper", label: french ? "Papier" : "Paper", background: "#FAF4E8", foreground: "#121212" }]);
same("and is the theme Zotero uses now, the other one left alone", [Zotero.Prefs.get(pref), Zotero.Prefs.get(other)], ["custom-zotepub-paper", started[1]]);
same("the book is shown in its colours", colours(), ["#FAF4E8", "#121212"]);
same("it is marked among the pairs", swatches().filter(swatch => swatch.classList.contains("active")).map(swatch => [swatch.dataset.pair, swatch.getAttribute("aria-pressed")]), [["paper", "true"]]);
let row = [...reader._iframeWindow.document.querySelectorAll(".appearance-popup .themes .theme")];
check("and Zotero's own row of themes shows it, marked too", row.some(button => button.classList.contains("active") && button.style.backgroundColor === rgb("#FAF4E8")),
  row.map(button => [button.className, button.style.backgroundColor]));

await choose("night");
await until(() => colours()[0] === "#121212", 6000);
same("a dark pair is put to use the same way", [Zotero.Prefs.get(pref), colours(), themes().map(theme => theme.id), root.dataset.colorScheme],
  ["custom-zotepub-night", ["#121212", "#E0E0E0"], ["custom-zotepub-paper", "custom-zotepub-night"], "dark"]);
await choose("paper");
await until(() => colours()[0] === "#FAF4E8", 6000);
same("a pair chosen again is not added twice", [themes().map(theme => theme.id), colours(), root.dataset.colorScheme],
  [["custom-zotepub-paper", "custom-zotepub-night"], ["#FAF4E8", "#121212"], "light"]);

// A theme whose colours were changed since, in Zotero's own editor, is the user's: it is left as it is.
await Zotero.SyncedSettings.set(library, "readerCustomThemes", themes().map(theme => theme.id === "custom-zotepub-paper" ? { ...theme, background: "#FFF8E7" } : theme));
await settle();
await choose("night");
await choose("paper");
await until(() => colours()[0] === "#FFF8E7", 6000);
same("a pair whose colours were changed in Zotero keeps them", [themes()[0].background, colours()[0]], ["#FFF8E7", "#FFF8E7"]);

// One of Zotero's own themes, chosen in its row.
Zotero.Prefs.set(pref, "sepia");
await until(() => colours()[0] === "#F4ECD8", 6000);
same("with one of Zotero's own themes, no pair is marked", [colours()[0], swatches().filter(swatch => swatch.classList.contains("active")).length], ["#F4ECD8", 0]);

// A second reader shows the same colours: they are Zotero's setting, for everything it shows.
await choose("peach");
await until(() => colours()[0] === "#EDD1B0", 6000);
await sleep(1500);
let flowing = await openOther("Carnet des vents", BOOK_INLINE);
let elsewhere = viewOf(flowing)._iframeDocument.documentElement;
await until(() => elsewhere.style.getPropertyValue("--background-color").toUpperCase() === "#EDD1B0", 6000);
same("another book is shown in the pair chosen", elsewhere.style.getPropertyValue("--background-color").toUpperCase(), "#EDD1B0");
await sleep(1500);
await closeReader(flowing);

// ---- Back to how it started ----
Zotero.Prefs.set(pref, started[0]);
await Zotero.SyncedSettings.clear(library, "readerCustomThemes");
await until(() => colours()[0] === original[0], 6000);
same("with the themes removed in Zotero, the book has its first colours and no pair is marked", [colours(), themes(), swatches().filter(swatch => swatch.classList.contains("active")).length], [original, [], 0]);
await showTab(reader, "text");
await popupOf(reader, false);
await reset();
same("no error was logged, but Zotero's own for the files it does not find", errors().filter(error => !ownFontErrors(error)), []);
return results;
