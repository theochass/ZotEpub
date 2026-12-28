// The controls added to the reader's appearance popup: one short view, a line for each setting, and the margins.
errors();
let reader = await openBook();
let view = viewOf(reader);
await setMode(reader, "paginated", 1);
await reset();
// A chapter with headings and plain paragraphs.
await goTo(reader, "chapitre-02.xhtml");
Zotero.Prefs.set("epubLayout.customMargins", false);
let popup = await popupOf(reader);
let group = groupOf(reader);
check("the popup holds the controls", !!group && group.parentNode === popup);
let order = [...popup.children].map(node => node === group ? "ours" : node.querySelector(".reflowable-appearance") ? "text" : node.querySelector(".themes") ? "themes" : "other");
same("they come right after Zotero's own text settings", order.slice(order.indexOf("text"), order.indexOf("text") + 2), ["text", "ours"]);
let french = Zotero.locale.startsWith("fr");

// ---- One view ----
same("they are one view, with no tabs: every line is in sight at once",
  [group.querySelectorAll(".zel-tabs, .zel-panel, [role=tab], [role=tabpanel]").length, [...group.querySelectorAll(".zel-body > .zel-line")].filter(shown).length], [0, 7]);
same("its head names the plugin, and offers all books or this one",
  [group.querySelector(".zel-head .zel-title").textContent, [...group.querySelectorAll(".zel-head .zel-scope button")].map(button => button.textContent)],
  ["ZotEpub", french ? ["Tous les livres", "Ce livre"] : ["All books", "This book"]]);
let lines = [...group.querySelectorAll(".zel-body > .zel-line")];
same("each setting changed while reading has one line, named in Zotero's language", lines.map(line => line.firstElementChild.textContent),
  french ? ["Préréglage", "Police", "Interligne", "Alignement", "Paragraphes", "Marges", "Couleurs"]
    : ["Preset", "Typeface", "Line spacing", "Alignment", "Paragraphs", "Margins", "Colours"]);
same("and so are the choices", Object.fromEntries([...group.querySelectorAll(".zel-body .zel-choice")].map(row => [row.dataset.setting, [...row.querySelectorAll("button")].map(button => button.textContent)])),
  french ? { textPreset: ["Zotero", "Conseillé", "Livre"], align: ["Du livre", "À gauche", "Justifié"], paragraphs: ["Du livre", "Espacés", "En retrait"], preset: ["Zotero", "Aéré", "Large"] }
    : { textPreset: ["Zotero", "Recommended", "Book"], align: ["Book", "Left", "Justified"], paragraphs: ["Book", "Spaced", "Indented"], preset: ["Zotero", "Airy", "Wide"] });
same("what is chosen once, for all books, is no longer here", group.querySelectorAll('[data-setting="size"], [data-setting="hyphenation"], [data-setting="finish"], .zel-toggles').length, 0);
check("every choice says what it does when pointed at", [...group.querySelectorAll(".zel-choice button")].every(button => button.title.length > 15),
  [...group.querySelectorAll(".zel-choice button")].filter(button => button.title.length <= 15).map(button => button.textContent));
same("each choice marks what is in use", active(reader), { scope: "all", textPreset: "original", align: "book", paragraphs: "book", preset: "original" });

// ---- How it is laid out ----
let box = node => node.getBoundingClientRect();
let near = (values, slack = 1) => Math.max(...values) - Math.min(...values) <= slack;
let heads = [group.querySelector(".zel-head"), ...lines];
check("the names are one under the other on the left, each on one line of text",
  near(heads.map(line => box(line.firstElementChild).left)) && heads.every(line => box(line.firstElementChild).height < 22), heads.map(line => [box(line.firstElementChild).left, box(line.firstElementChild).height]));
check("what they name starts at one place and ends at another, the same for all",
  near(heads.map(line => box(line.children[1]).left)) && near(heads.map(line => box(line.children[1]).right)), heads.map(line => [box(line.children[1]).left, box(line.children[1]).right]));
// The room the popup leaves inside its padding.
let inner = (() => {
  let style = reader._iframeWindow.getComputedStyle(popup);
  return [box(popup).left + parseFloat(style.paddingLeft), box(popup).right - parseFloat(style.paddingRight)];
})();
let sticking = () => [...group.querySelectorAll("*")].filter(node => box(node).width > 0 && (box(node).left < inner[0] - 0.5 || box(node).right > inner[1] + 0.5)).map(node => node.className + " " + node.textContent.slice(0, 20));
// Words cut short, or pushed out of what holds them.
let clipped = () => [...group.querySelectorAll("button, label, .value, .zel-title")].filter(node => box(node).width > 0 && node.scrollWidth > node.clientWidth + 1).map(node => node.className + " " + node.textContent.slice(0, 20));
same("nothing is wider than the popup, and no word is cut short", [sticking(), clipped(), popup.scrollWidth <= popup.clientWidth], [[], [], true]);
let height = box(group).height;
check("with the sliders of the margins put away, the whole is short", height > 250 && height < 420, height);

// ---- The margins ----
let more = group.querySelector(".zel-more");
same("the sliders of the margins are put away at first, behind a button that says so",
  [customShown(reader), more.textContent.replace("▼", ""), more.getAttribute("aria-expanded"), more.getAttribute("aria-controls"), group.querySelector(".zel-rows").id],
  [false, french ? "Sur mesure" : "Custom", "false", "epub-layout-margins", "epub-layout-margins"]);
more.click();
await sleep(200);
same("the button shows them, and that is remembered", [customShown(reader), more.getAttribute("aria-expanded"), Zotero.Prefs.get("epubLayout.customMargins")], [true, "true", true]);
same("their names are in Zotero's language", [...group.querySelectorAll(".zel-rows label")].map(label => label.textContent),
  french ? ["Marges latérales", "Marges haut et bas", "Espace entre les colonnes", "Largeur maximale des lignes"]
    : ["Side margins", "Top and bottom margins", "Space between columns", "Maximum line width"]);
same("shown, they are no wider than the popup either", [sticking(), clipped(), popup.scrollWidth <= popup.clientWidth], [[], [], true]);
same("the sliders show Zotero's values", rows(reader), { side: "40 [40 px]", block: "40 [40 px]", gap: "60 [60 px]", width: "52 [Auto]" });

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
same("and is marked, the sliders following", [active(reader).preset, rows(reader).side], ["wide", "150 [150 px]"]);
await press(reader, "paragraphs", "spaced");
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

// ---- With the keyboard ----
// The reader moves the focus itself: the Tab key from one stop to the next, the arrows within a stop.
let round = async () => {
  group.querySelector(".zel-scope button").focus();
  let seen = [focused(reader)];
  for (let turn = 0; turn < 30 && seen.at(-1); turn++) {
    await key(reader, "Tab");
    seen.push(focused(reader));
  }
  return seen;
};
// The book scrolls: two of the four sliders are greyed, and cannot take the focus.
same("the Tab key goes through every control that can be used, and past those that cannot", await round(),
  ["scope=all", "textPreset=original", "epub-layout-font", "epub-layout-leading", "align=book", "paragraphs=book", "preset=original", "zel-more",
    "epub-layout-side", "epub-layout-width", "pair=paper", "zel-link", null]);
await setMode(reader, "paginated", 1);
same("in two columns, through the four sliders", (await round()).slice(8, 12), ["epub-layout-side", "epub-layout-block", "epub-layout-gap", "epub-layout-width"]);
more.click();
await sleep(200);
same("put away, the sliders are out of the round", [customShown(reader), Zotero.Prefs.get("epubLayout.customMargins"), (await round()).slice(7, 10)], [false, false, ["zel-more", "pair=paper", "zel-link"]]);
let reached = [...group.querySelectorAll("[data-tabstop]")];
check("every stop of the round is in sight and can take the focus", reached.length === 10 && reached.every(node => shown(node) && !node.disabled), reached.map(node => node.id || node.className));
group.querySelector('.zel-choice[data-setting="align"] button').focus();
await key(reader, "ArrowRight");
let second = focused(reader);
await key(reader, "ArrowRight");
await key(reader, "ArrowLeft");
same("within a row of buttons, the arrow keys go from one to the next", [second, focused(reader)], ["align=start", "align=start"]);
group.querySelector(".zel-swatch").focus();
await key(reader, "ArrowRight");
same("and from one pair of colours to the next", focused(reader), "pair=cream");
// The focus is shown where the keyboard put it, as in the rest of the popup; a click of the mouse shows none.
let ring = node => {
  let style = reader._iframeWindow.getComputedStyle(node);
  node.blur();
  let plain = style.boxShadow;
  node.focus({ focusVisible: true });
  return node.matches(":focus-visible") && style.boxShadow !== "none" && style.boxShadow !== plain;
};
let ringed = [more, group.querySelector(".zel-link"), group.querySelector(".zel-swatch"), group.querySelector(".zel-choice button.active"), group.querySelector(".zel-choice button:not(.active)"),
  group.querySelector(".zel-font-button"), group.querySelector("#epub-layout-leading")];
check("a control that has the focus from the keyboard shows it", ringed.every(ring), ringed.map(node => [node.id || node.className, ring(node)]));

// ---- Kept, and followed ----
more.click();
await sleep(200);
let count = () => reader._iframeWindow.document.querySelectorAll("#epub-layout-group").length;
same("after all this the controls are there once", count(), 1);
await popupOf(reader, false);
await popupOf(reader, true);
same("and once again when the popup is opened anew, with the stored values, and the sliders shown as they were left",
  [count(), active(reader).preset, customShown(reader)], [1, "airy", true]);
// A value changed elsewhere reaches controls that are open.
await store({ side: 200 });
same("a value changed in the configuration editor shows in the open popup", rows(reader).side, "200 [200 px]");
Zotero.Prefs.set("epubLayout.customMargins", false);
await sleep(200);
same("and so does the choice to put the sliders away", [customShown(reader), groupOf(reader).querySelector(".zel-more").getAttribute("aria-expanded")], [false, "false"]);
check("the popup can be scrolled when it is taller than the window", (() => {
  let holder = groupOf(reader).parentNode;
  let style = reader._iframeWindow.getComputedStyle(holder);
  return style.overflowY === "auto" && holder.getBoundingClientRect().bottom <= reader._iframeWindow.innerHeight;
})());
let link = groupOf(reader).querySelector(".zel-link");
same("the popup ends with the way to the other settings, in Zotero's language", [shown(link), link.textContent, link.title.length > 30, groupOf(reader).lastElementChild === link],
  [true, french ? "Autres réglages…" : "More settings…", true, true]);
await popupOf(reader, false);
await reset();
same("no error was logged", errors(), []);
return results;
