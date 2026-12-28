// A book that writes its paragraphs as plain blocks, not as paragraphs by name: what is chosen for paragraphs reaches them, and leaves verse alone.
errors();
let reader = await openBook();
let view = viewOf(reader);
await setMode(reader, "paginated", 1);
await reset();
await goTo(reader, "chapitre-07.xhtml");
let page = view._iframeDocument, pageWindow = view._iframeWindow;
let section = () => [...page.querySelectorAll(".section-container")].find(one => one.querySelector("div.para"));
let style = node => pageWindow.getComputedStyle(node);
// A length as a multiple of the size of the text it belongs to.
let ems = (node, property) => Math.round(parseFloat(style(node)[property]) / parseFloat(style(node).fontSize) * 100) / 100;
let facts = () => {
  let blocks = [...section().querySelectorAll("div.para")], verses = [...section().querySelectorAll("div.vers")];
  return {
    found: blocks.filter(node => node.hasAttribute("data-zel-par")).length + " of " + blocks.length,
    verse: verses.filter(node => node.hasAttribute("data-zel-par")).length + (section().querySelector("div.strophe").hasAttribute("data-zel-par") ? 1 : 0),
    indent: ems(blocks[2], "textIndent"), below: ems(blocks[2], "marginBottom"), cut: style(blocks[2]).hyphens,
    verseIndent: ems(verses[0], "textIndent"), verseBelow: ems(verses[0], "marginBottom")
  };
};
check("the chapter is in the page", !!section());
same("as the book has it: blocks indented, not spaced, not cut, and not looked at",
  facts(), { found: "0 of 14", verse: 0, indent: 1.2, below: 0, cut: "manual", verseIndent: 0, verseBelow: 0 });

await store({ paragraphs: "spaced" });
same("spaced: the blocks of prose are found, spaced, without indent, and cut as paragraphs are; the verse is left alone",
  facts(), { found: "14 of 14", verse: 0, indent: 0, below: 0.75, cut: "auto", verseIndent: 0, verseBelow: 0 });
let short = section().querySelectorAll("div.para")[1];
check("a short line of dialogue among the prose is a paragraph too", short.textContent.length < 40 && short.hasAttribute("data-zel-par") && ems(short, "marginBottom") === 0.75, short.textContent);

await store({ paragraphs: "indented" });
same("indented: the same blocks get the indent, and no space between them",
  facts(), { found: "14 of 14", verse: 0, indent: 1.3, below: 0, cut: "auto", verseIndent: 0, verseBelow: 0 });
let centred = section().querySelector("div.centre");
same("a line the book centres keeps its place: no indent pushes it aside", [centred.hasAttribute("data-zel-align"), ems(centred, "textIndent"), style(centred).textAlign], [true, 0, "center"]);
let ornament = page.querySelector("replaced-body p.ornament") || null;
await goTo(reader, "chapitre-06.xhtml");
ornament = page.querySelector("replaced-body p.ornament");
same("and so does a centred paragraph written as one", [ornament.hasAttribute("data-zel-align"), ems(ornament, "textIndent")], [true, 0]);
// What the book sets apart by more room above it keeps that room, and what sits in a table cell is not indented.
same("a paragraph the book sets apart keeps the room above it, and is marked as a break", [ornament.hasAttribute("data-zel-break"), ems(ornament, "marginTop"), ems(ornament, "textIndent")], [true, 1, 0]);
let cell = page.querySelector("replaced-body td p");
same("a paragraph in a table cell takes no indent", [!!cell, cell ? ems(cell, "textIndent") : null], [true, 0]);
await goTo(reader, "chapitre-07.xhtml");

Zotero.Prefs.set(HYPHENATE, false);
await settle();
same("with cutting forbidden in Zotero, the blocks are not cut either", facts().cut, "none");
Zotero.Prefs.set(HYPHENATE, true);

// ---- A typeface reaches text marked up the old way ----
await store({ paragraphs: "book", font: "bundled:literata" });
await until(() => style(section().querySelector("div.para")).fontFamily.includes("Literata"), 8000);
let chosen = '"ZotEpub Literata", "Literata", serif';
same("a typeface chosen is taken by plain blocks, by text given a typeface the old way, and by a span that asked for its own",
  [style(section().querySelectorAll("div.para")[2]).fontFamily, style(section().querySelector("font")).fontFamily, style(section().querySelector("span.lettrine")).fontFamily, style(section().querySelector("div.vers")).fontFamily],
  [chosen, chosen, chosen, chosen]);
let dispatch = section().querySelector("div.depeche");
same("what the book sets in fixed-width type by a class of its own keeps it, and so does what it holds",
  [dispatch.hasAttribute("data-zel-mono"), style(dispatch).fontFamily, style(dispatch.querySelector("span")).fontFamily], [true, '"Courier New", monospace', '"Courier New", monospace']);
same("only that is marked so", section().querySelectorAll("[data-zel-mono]").length, 1);
let alone = facts();
same("a typeface alone changes neither the indent nor the cutting of the blocks", [alone.indent, alone.below, alone.cut], [1.2, 0, "manual"]);

await reset();
same("back at Zotero's values, the blocks are as the book has them", [facts().indent, facts().below, facts().cut], [1.2, 0, "manual"]);
same("no error was logged", errors(), []);
return results;
