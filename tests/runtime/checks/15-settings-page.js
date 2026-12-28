// The plugin's page in Zotero's settings window: what is chosen once, for all books.
errors();
const { AddonManager } = ChromeUtils.importESModule("resource://gre/modules/AddonManager.sys.mjs");
let reader = await openBook();
let view = viewOf(reader);
await setMode(reader, "paginated", 1);
await reset();
let french = Zotero.locale.startsWith("fr");
let plugin = Zotero.EpubLayout;
let plain = "replaced-body p:not([class])";
let ours = () => Zotero.PreferencePanes.pluginPanes.filter(pane => pane.pluginID === PLUGIN_ID);

// ---- Zotero has the page ----
same("Zotero has one page of the plugin among those of its settings, under the plugin's name",
  ours().map(pane => [pane.id === plugin.paneID, pane.rawLabel, /\/pane\.xhtml$/.test(pane.src), pane.scripts.map(script => /\/pane\.js$/.test(script))]), [[true, "ZotEpub", true, [true]]]);
same("no settings window is open yet, and the plugin keeps up none", [!!settingsWindow(), plugin.panes.size], [false, 0]);

// ---- The way there ----
// A few pages into the book: what is chosen in the settings must not lose the place.
view.navigateToFirstPage();
await settle();
for (let i = 0; i < 4; i++) { view.navigateToNextPage(); await sleep(150); }
let place = measure(view).place;
await popupOf(reader);
groupOf(reader).querySelector(".zel-link").click();
check("the link at the foot of the popup opens Zotero's settings on the plugin's page",
  await paneReady() && settingsWindow().Zotero_Preferences.navigation.value === plugin.paneID, settingsWindow()?.Zotero_Preferences?.navigation?.value);
await popupOf(reader, false);
let pane = paneOf();
check("the page is in sight there", pane.getBoundingClientRect().height > 200 && !pane.closest("[hidden]"), pane.getBoundingClientRect().height);

// ---- What it holds ----
let words = selector => [...pane.querySelectorAll(selector)].map(node => node.getAttribute("label") ?? node.textContent);
same("it holds four settings, named in Zotero's language", words("h2"),
  french ? ["Taille des lettres", "Césure", "Finitions", "Polices des livres"] : ["Letter size", "Hyphenation", "Finishing touches", "Typefaces of books"]);
same("with their choices", [words("radio"), words("checkbox")],
  french ? [["Égalisée", "Naturelle", "Sans", "Normale", "Limitée"], ["Titres", "Chiffres", "Rythme", "Rendre aux livres les polices que le lecteur ne trouve pas"]]
    : [["Even", "Natural", "Off", "Normal", "Limited"], ["Headings", "Figures", "Rhythm", "Give books back the typefaces that the reader does not find"]]);
let lines = [...pane.querySelectorAll("description")];
check("it says first that these settings are for all books, and where the others are", lines[0] === pane.firstElementChild && /Aa/.test(lines[0].textContent) && lines[0].textContent.length > 80, lines[0]?.textContent);
check("and each setting is explained in a line or two", lines.length === 7 && lines.every(line => line.textContent.length > 40 && line.getBoundingClientRect().height > 10), lines.map(line => line.textContent.length));
check("no words are missing: whatever names its words has them", [...pane.querySelectorAll("[data-zel-text]")].every(node => (node.getAttribute("label") ?? node.textContent).length > 2),
  [...pane.querySelectorAll("[data-zel-text]")].filter(node => (node.getAttribute("label") ?? node.textContent).length <= 2).map(node => node.getAttribute("data-zel-text")));
check("each choice says more when pointed at", [...pane.querySelectorAll("radio")].every(radio => radio.getAttribute("tooltiptext")?.length > 20));
check("each control is tied to its name and to its explanation, for assistive technology", [...pane.querySelectorAll("radiogroup, checkbox")].every(control =>
  ["aria-labelledby", "aria-describedby"].some(name => control.hasAttribute(name))
  && ["aria-labelledby", "aria-describedby"].every(name => !control.hasAttribute(name) || !!pane.querySelector("#" + control.getAttribute(name)))));
check("nothing in it is wider than the window allows, and every control is in sight",
  pane.scrollWidth <= pane.clientWidth + 1 && [...pane.querySelectorAll("radio, checkbox")].every(control => control.getBoundingClientRect().width > 20),
  [pane.scrollWidth, pane.clientWidth]);
same("it shows Zotero's own values at first", paneShows(), { size: "even", hyphenation: "normal", headings: false, figures: false, rhythm: false, repair: true });

// ---- The size of the letters ----
let garamond = '"ZotEpub EB Garamond", "EB Garamond", serif';
let facts = () => {
  let style = view._iframeWindow.getComputedStyle(view._iframeDocument.querySelector("replaced-body"));
  return [style.fontFamily, style.fontSizeAdjust];
};
await store({ font: "bundled:eb-garamond" });
await until(() => facts()[0] === garamond && plugin.states.get(reader._iframeWindow).typefaces.get(view._iframeDocument)?.get("eb-garamond")?.status === "loaded", 10000);
await settle();
same("a typeface chosen is drawn with small letters of one height", [facts(), paneShows().size], [[garamond, "0.5"], "even"]);
await usePane("size", "natural");
same("the natural size chosen there is stored, and reaches the open book at once", [stored().size, facts()[1], paneShows().size], ["natural", "none", "natural"]);
same("without losing the place in the book", measure(view).place, place);
await usePane("size", "even");
same("and the even size likewise", [stored().size, facts()[1], paneShows().size], ["even", "0.5", "even"]);

// ---- The cutting of words ----
await usePane("hyphenation", "limited");
same("limited hyphenation is our setting", [stored().hyphens, Zotero.Prefs.get(HYPHENATE), look(view, plain).limit, paneShows().hyphenation], ["limited", true, "6 3", "limited"]);
await usePane("hyphenation", "none");
same("no hyphenation is Zotero's own, which the choice sets", [Zotero.Prefs.get(HYPHENATE), look(view, plain).hyphens, paneShows().hyphenation, stored().hyphens], [false, "none", "none", "limited"]);
Zotero.Prefs.set(HYPHENATE, true);
await settle();
same("that setting changed elsewhere shows in the open page", paneShows().hyphenation, "limited");
await usePane("hyphenation", "normal");
same("normal hyphenation is Zotero's, cutting allowed", [stored().hyphens, Zotero.Prefs.get(HYPHENATE), look(view, plain).limit, look(view, plain).hyphens, paneShows().hyphenation], ["normal", true, "auto", "auto", "normal"]);

// ---- The finishing touches and the repair, in short: checks 11 and 13 look at what they do ----
await usePane("figures");
same("a finishing touch checked is stored and reaches the open book", [stored().figures, view._iframeWindow.getComputedStyle(view._iframeDocument.querySelector(plain)).fontVariantNumeric, paneShows().figures],
  ["oldstyle", "oldstyle-nums", true]);
await usePane("repair");
same("the repair unchecked is stored, and the plugin stops repairing", [Zotero.Prefs.get("epubLayout.repair"), plugin.mending, paneShows().repair], [false, false, false]);
await usePane("repair");
same("and checked again, it repairs again", [Zotero.Prefs.get("epubLayout.repair"), plugin.mending, paneShows().repair], [true, true, true]);
same("after all these changes the place in the book is the same", measure(view).place, place);

// ---- What is changed elsewhere ----
await store({ size: "natural", hyphens: "limited", headings: "balanced", figures: "book", rhythm: "lines" });
same("values changed in the configuration editor show in the open page", paneShows(), { size: "natural", hyphenation: "limited", headings: true, figures: false, rhythm: true, repair: true });
Zotero.Prefs.set("epubLayout.repair", false);
await sleep(200);
same("the repair switched off there too", paneShows().repair, false);
Zotero.Prefs.clear("epubLayout.repair");
await reset();
same("and Zotero's values again, once everything is given back", paneShows(), { size: "even", hyphenation: "normal", headings: false, figures: false, rhythm: false, repair: true });
// The popup's preset for all books sets two of these settings.
await popupOf(reader);
await press(reader, "textPreset", "recommended");
same("a preset chosen in the popup, for all books, shows in the page", [paneShows().hyphenation, stored().hyphens], ["limited", "limited"]);
await press(reader, "textPreset", "original");
await popupOf(reader, false);

// ---- With the keyboard ----
// The controls are Zotero's own: the arrow keys choose among radio buttons, the space bar checks a box.
let group = pane.querySelector('radiogroup[data-zel-setting="size"]');
group.focus();
let pressKey = async (target, name, code) => {
  let window = settingsWindow();
  for (let type of ["keydown", "keypress", "keyup"]) target.dispatchEvent(new window.KeyboardEvent(type, { key: name, keyCode: code, bubbles: true, cancelable: true }));
  await settle();
};
await pressKey(group, "ArrowRight", 39);
same("the arrow keys choose among the sizes, and the choice is stored", [paneShows().size, stored().size], ["natural", "natural"]);
await pressKey(group, "ArrowLeft", 37);
same("there and back", [paneShows().size, stored().size], ["even", "even"]);
check("every control can take the focus from the keyboard", [...pane.querySelectorAll("radiogroup, checkbox")].every(control => {
  Services.focus.setFocus(control, Services.focus.FLAG_BYKEY);
  return settingsWindow().document.activeElement === control || control.contains(settingsWindow().document.activeElement);
}));

// ---- The window closed, and opened again ----
await closeSettings();
same("once its window is closed the page is no longer kept up", [!!settingsWindow(), plugin.panes.size], [false, 0]);
await store({ rhythm: "lines" });
same("a setting changed meanwhile is stored as ever", stored().rhythm, "lines");
check("opened again, by the plugin itself this time", plugin.openSettings() && await paneReady());
same("the page shows what is stored now", [paneShows().rhythm, plugin.panes.size, paneOf() !== pane], [true, 1, true]);
await usePane("rhythm");
same("and its controls work as before", [stored().rhythm, paneShows().rhythm], ["book", false]);

// ---- The plugin switched off and on while the page is open ----
let addon = await AddonManager.getAddonByID(PLUGIN_ID);
await addon.disable();
await until(() => !ours().length, 6000);
await sleep(600);
same("switched off, the plugin leaves Zotero no page of its own", [ours().length, !!paneOf()], [0, false]);
await addon.enable();
await until(() => Zotero.EpubLayout?.paneID && ours().length === 1, 12000);
plugin = Zotero.EpubLayout;
same("switched on again, it has one page again", ours().map(pane => pane.id === plugin.paneID), [true]);
await closeSettings();
check("which opens as before", plugin.openSettings() && await paneReady() && paneShows().size === "even", settingsWindow()?.Zotero_Preferences?.navigation?.value);
await usePane("size", "natural");
same("and still changes the settings", stored().size, "natural");
await closeSettings();
same("closed, it is let go of", plugin.panes.size, 0);

await reset();
check("at the end the book is as Zotero lays it out", !measure(view).styled, measure(view));
same("no error was logged", errors(), []);
return results;
