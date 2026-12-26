// The typefaces of the plugin, each one really drawn; and what happens when a page does not take one.
errors();
let reader = await openBook();
let view = viewOf(reader);
await setMode(reader, "paginated", 1);
await reset();
await goTo(reader, "chapitre-06.xhtml");
let plugin = Zotero.EpubLayout;
check("the plugin is within reach of Zotero's console", !!plugin && plugin.running === true && typeof plugin.fontProblem === "function");
let page = view._iframeDocument, readerDocument = reader._iframeWindow.document;
let plain = "replaced-body p:not([class])";
let chosen = '"ZotEpub Literata", "Literata", serif';
// The families a piece of text is really drawn with, as what lays the text out reports them: the rules alone do not tell.
let drawnWith = (selector, where = page) => {
  let node = where.querySelector(selector);
  if (!node) return null;
  let range = where.createRange();
  range.selectNodeContents(node);
  return [...new Set(InspectorUtils.getUsedFontFaces(range, 10).map(face => String(face.CSSFamilyName || face.name)))];
};
let record = (id, where = page) => plugin.states.get(reader._iframeWindow)?.typefaces.get(where)?.get(id);
let settled = id => until(() => ["loaded", "failed"].includes(record(id)?.status), 12000);
// As if nothing had been given to any page yet.
let forget = () => {
  for (let state of plugin.states.values()) {
    for (let where of state.typefaces.keys()) plugin.dropTypefaces(where);
    state.typefaces.clear();
  }
};

// ---- Each typeface, in each style ----
let wrong = [];
for (let entry of plugin.fonts.BUNDLED) {
  await store({ font: "bundled:" + entry.id });
  await settled(entry.id);
  await sleep(150);
  let used = [drawnWith(plain), drawnWith(plain + " em"), drawnWith(plain + " strong")];
  let right = record(entry.id)?.status === "loaded" && used.every(names => names?.length === 1 && names[0] === "ZotEpub " + entry.name);
  if (!right) wrong.push([entry.id, record(entry.id), used]);
}
same("each of the plugin's typefaces is what the text is drawn with: upright, italic and bold", wrong, []);
same("the page holds every file of every typeface it was given, once", faces(page).length, plugin.fonts.BUNDLED.reduce((sum, entry) => sum + entry.files.length, 0));

// ---- Two ways to read a file ----
let path = "fonts/literata/Literata-Roman.woff2";
let served = await plugin.readServed(path), packaged = await plugin.readPackaged(path);
let alike = (() => {
  let a = new Uint8Array(served), b = new Uint8Array(packaged);
  if (a.length !== b.length) return false;
  for (let index = 0; index < a.length; index += 251) if (a[index] !== b[index]) return false;
  return true;
})();
same("a font file read as Zotero serves it, and straight from the package, is the same whole file", [alike, plugin.wholeFont(served), plugin.wholeFont(packaged)], [true, true, true]);
same("a file cut short, or one that is no font, is not taken for one", [plugin.wholeFont(served.slice(0, 5000)), plugin.wholeFont(new ArrayBuffer(4096)), plugin.wholeFont(null)], [false, false, false]);
let squeezed = await plugin.readPackaged("fonts/bitter/Bitter-Roman.ttf");
same("a file the package holds compressed comes out whole too", [plugin.wholeFont(squeezed), squeezed.byteLength > 300000], [true, true]);

// ---- Two ways to give it to a page ----
await store({ font: "" });
forget();
plugin.ways = ["file"];
await store({ font: "bundled:literata" });
await settled("literata");
same("a page that does not take the bytes gets them as a file of its own, and draws with it", [record("literata")?.status, drawnWith(plain)], ["loaded", ["ZotEpub Literata"]]);

// ---- A page that takes it neither way ----
await store({ font: "" });
forget();
plugin.ways = [];
let has = plugin.fonts.has;
plugin.fonts.has = () => false;
errors();
await store({ font: "bundled:literata", leading: 150 });
await settled("literata");
let kept = look(view, plain);
check("the text keeps Zotero's typeface, and the other settings still hold", record("literata")?.status === "failed" && !kept.font.includes("Literata") && kept.spacing === 1.5, [record("literata"), kept]);
same("none of its faces is left in the page", faces(page), []);
await popupOf(reader);
await showTab(reader, "text");
let note = groupOf(reader).querySelector(".zel-font-note");
check("the controls say that the typeface could not be loaded, and why", !note.hidden && note.textContent.includes("Literata") && /did not take/.test(note.title), [note.hidden, note.textContent, note.title]);
// The reader's own page asked for it too, for the name on the button, a moment later.
let spent = where => record("literata", where)?.tries === 3 && record("literata", where)?.status === "failed";
await until(() => spent(page) && spent(readerDocument), 12000);
await sleep(300);
same("it is offered three times in all, then left alone", [record("literata")?.tries, record("literata")?.status, spent(readerDocument)], [3, "failed", true]);
let logged = errors();
check("each failure is written in Zotero's log, under the plugin's name", logged.length >= 3 && logged.every(line => line.includes("ZotEpub")), logged);

// With a copy of the typeface on the computer, the rules name it, and that is said without alarm.
plugin.fonts.has = (installed, name) => name === "Literata" || has.call(plugin.fonts, installed, name);
plugin.applyAll();
await settle();
same("with a copy of it on the computer, the rules name that copy, and the note says so quietly",
  [look(view, plain).font, note.hidden, note.classList.contains("info"), note.textContent.includes("Literata"), plugin.fontProblem(plugin.states.get(reader._iframeWindow))],
  [chosen, false, true, true, ""]);
check("the note then gives the page's own words for why, when pointed at", note.title.includes("ZotEpub"), note.title);
plugin.fonts.has = () => false;
plugin.applyAll();
await settle();
check("without one, the note is back", !note.hidden && !look(view, plain).font.includes("Literata"), [note.hidden, look(view, plain).font]);

// ---- Choosing it again ----
plugin.ways = null;
plugin.fonts.has = has;
await pickFont(reader, "bundled:literata");
await until(() => record("literata")?.status === "loaded", 8000);
await settle();
same("choosing it again offers it once more: it comes, the text is drawn with it, and the note goes",
  [record("literata")?.status, record("literata")?.tries, drawnWith(plain), look(view, plain).font, note.hidden], ["loaded", 1, ["ZotEpub Literata"], chosen, true]);
same("the name on the button is drawn with it as well", drawnWith("#epub-layout-group .zel-font-button .name", readerDocument), ["ZotEpub Literata"]);

// ---- A typeface of the computer that is not there ----
await store({ font: "No Such Typeface 123" });
check("a typeface the computer lacks is said to be missing", !note.hidden && note.textContent.includes("No Such Typeface 123"), [note.hidden, note.textContent]);
await store({ font: "" });
same("and with Zotero's typeface there is nothing to say", note.hidden, true);

await popupOf(reader, false);
await reset();
same("no error was logged", errors(), []);
return results;
