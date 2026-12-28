// A book laid out page by page that declares its typefaces in its own pages: Zotero's reader does not find
// their files, and the plugin gives them back to the page. Its other settings leave such a book alone.
errors();
const { AddonManager } = ChromeUtils.importESModule("resource://gre/modules/AddonManager.sys.mjs");
await reset();
let french = Zotero.locale.startsWith("fr");
let reader = await openOther("Affiches du port", BOOK_FIXED);
let view = viewOf(reader);
let page = view._iframeDocument;
let stateOf = () => Zotero.EpubLayout.states.get(reader._iframeWindow);
check("the book is one laid out page by page", view._isFixedLayout === true && page.body.classList.contains("fixed-layout"));
await until(() => stateOf() && Zotero.EpubLayout.mended(stateOf()) === 2, 8000);
same("the two typefaces whose files the book holds are given back to its page; the one it lacks cannot be", Zotero.EpubLayout.mended(stateOf()), 2);
let upright = /^zt1 <- Bitter.* \(given\)$/, slanted = /^zt2 <- Bitter.*Italic.* \(given\)$/;
let drawn = () => [usedFaces(view, ".li.r"), usedFaces(view, ".li.i"), usedFaces(view, ".li.g")];
let mendedLook = lines => lines[0].length === 1 && upright.test(lines[0][0]) && lines[1].length === 1 && slanted.test(lines[1][0])
  && lines[2].length === 1 && / \(computer\)$/.test(lines[2][0]);
let brokenLook = lines => lines.every(line => line.length === 1 && / \(computer\)$/.test(line[0]));
await until(() => mendedLook(drawn()), 6000);
check("its lines are drawn with them, upright and slanted, and the line whose typeface is missing with one of the computer's", mendedLook(drawn()), drawn());
// The lines are placed for the book's typeface: with it, each fits the width the page gives it.
let widths = () => [...page.querySelectorAll(".li.r")].filter(line => line.getClientRects().length).map(line => {
  let range = page.createRange();
  range.selectNodeContents(line);
  return Math.round(range.getBoundingClientRect().width / line.getBoundingClientRect().width * 100);
});
let fitting = widths();
check("nothing else is added to the page: no rule of the plugin, no mark", !page.getElementById("epub-layout-style")
  && page.querySelectorAll("[data-zel-align], [data-zel-par], [data-zel-mono], [data-zel-break], [data-zel-marked]").length === 0);

// Settings chosen for the books whose text flows do not reach this one.
await store({ font: "bundled:literata", side: 150, leading: 160, align: "start", paragraphs: "spaced", headings: "balanced", figures: "oldstyle", rhythm: "lines" });
await sleep(600);
check("settings for text and margins leave such a book as its publisher made it", !page.getElementById("epub-layout-style") && mendedLook(drawn())
  && JSON.stringify(widths()) === JSON.stringify(fitting), [drawn(), widths(), fitting]);
await reset();

// The controls say so, in place of settings that would do nothing.
await popupOf(reader);
let group = groupOf(reader);
let notice = group?.querySelector(".zel-notice");
let said = french
  ? "Ce livre est en mise en page fixe : chaque page est dessinée telle que son éditeur l'a composée. Les réglages de texte, de marges et de couleurs ne s'y appliquent pas. ZotEpub lui a rendu 2 polices que le lecteur de Zotero ne trouvait pas."
  : "This book has a fixed layout: each page is drawn as its publisher composed it. Text, margin and colour settings do not apply to it. ZotEpub gave it back 2 typefaces that Zotero's reader could not find.";
same("in the popup, a few words say what the book is and what was done for it", [notice?.hidden, notice?.textContent], [false, said]);
same("and stand in place of the controls, which would change nothing here: the name of the plugin is left, with no choice of books and no line",
  [shown(notice), group.querySelector(".zel-title").textContent, shown(group.querySelector(".zel-scope")), [...group.querySelectorAll(".zel-body > .zel-line")].filter(shown).length], [true, "ZotEpub", false, 0]);

// The repair can be switched off in the plugin's page of Zotero's settings, which the popup still leads to.
let link = group.querySelector(".zel-link");
check("the way to Zotero's settings is still offered", shown(link) && !link.disabled);
link.click();
check("and opens the plugin's page there", await paneReady());
same("where the repair is on, and named in Zotero's language", [paneShows().repair, paneOf().querySelector('[data-zel-setting="repair"]').getAttribute("label")],
  [true, french ? "Rendre aux livres les polices que le lecteur ne trouve pas" : "Give books back the typefaces that the reader does not find"]);
await usePane("repair");
await until(() => brokenLook(drawn()), 6000);
check("switched off there, the repair takes its typefaces back: the page is as Zotero alone shows it",
  brokenLook(drawn()) && Zotero.EpubLayout.mended(stateOf()) === 0 && Zotero.Prefs.get("epubLayout.repair") === false && paneShows().repair === false, [drawn(), Zotero.Prefs.get("epubLayout.repair")]);
check("whose lines no longer fit the widths they were given", JSON.stringify(widths()) !== JSON.stringify(fitting), [widths(), fitting]);
await sleep(200);
same("and the popup no longer says that typefaces were given back", notice.textContent, said.replace(/ ZotEpub .*$/, ""));
Zotero.Prefs.clear("epubLayout.repair");
await until(() => mendedLook(drawn()), 6000);
check("switched on again, as the configuration editor would, it gives them back", mendedLook(drawn()) && Zotero.EpubLayout.mended(stateOf()) === 2 && JSON.stringify(widths()) === JSON.stringify(fitting), [drawn(), widths()]);
same("and the settings page, still open, shows it on", paneShows().repair, true);
await closeSettings();
await popupOf(reader, false);

// Another page of the book has a style sheet of its own, which names the same files.
view.navigate(Cu.cloneInto({ href: "pages/p3.xhtml" }, reader._iframeWindow));
await settle();
check("the other pages of the book are drawn with the same typefaces", mendedLook(drawn()), drawn());
same("one typeface is made for each file, however many pages name it", Zotero.EpubLayout.mended(stateOf()), 2);

// Switched off, the plugin leaves nothing in the page; switched on, it repairs the open book.
let countFaces = () => [...page.fonts].length;
let withRepair = countFaces();
let addon = await AddonManager.getAddonByID(PLUGIN_ID);
await addon.disable();
await until(() => brokenLook(drawn()), 6000);
check("the plugin switched off leaves the page none of the typefaces it had given", brokenLook(drawn()) && countFaces() === withRepair - 2, [drawn(), countFaces(), withRepair]);
await addon.enable();
await until(() => Zotero.EpubLayout && stateOf() && mendedLook(drawn()), 8000);
check("switched on again, it repairs the book that is open", mendedLook(drawn()) && countFaces() === withRepair, [drawn(), countFaces(), withRepair]);

// Closed and opened again.
await sleep(1500);
await closeReader(reader);
reader = await openOther("Affiches du port", BOOK_FIXED);
view = viewOf(reader);
page = view._iframeDocument;
await until(() => mendedLook(drawn()), 8000);
check("a book opened again is repaired as it opens", mendedLook(drawn()), drawn());
await sleep(1500);
await closeReader(reader);
await reset();
same("no error was logged, but Zotero's own for the files it does not find", errors().filter(error => !ownFontErrors(error)), []);
return results;
