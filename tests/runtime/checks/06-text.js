// The typeface, the line spacing, the alignment and the cutting of words, set as the configuration editor would.
errors();
let reader = await openBook();
let view = viewOf(reader);
await setMode(reader, "paginated", 1);
await reset();
view.navigateToFirstPage();
await settle();
let page = view._iframeDocument;
let plain = "replaced-body p:not([class])";
let fontOf = selector => look(view, selector)?.font;

let stock = look(view, plain);
same("Zotero sets the text justified, with words cut", [stock.align, stock.hyphens, stock.limit], ["justify", "auto", "auto"]);
check("in its own typeface, with a line spacing that follows it", !stock.font.includes("EPUB Layout") && stock.spacing > 1.45 && stock.spacing < 1.75, stock);

// ---- A typeface that comes with the plugin ----
let place = measure(view).place;
await store({ font: "bundled:literata" });
await until(() => fontOf(plain)?.includes("Literata"), 6000);
same("the running text takes the typeface chosen", fontOf(plain), '"EPUB Layout Literata", "Literata", serif');
same("and so does a heading the book gives none", fontOf("replaced-body h1"), '"EPUB Layout Literata", "Literata", serif');
same("the page holds its two styles, each in every weight", faces(page), ["EPUB Layout Literata normal 200 900 loaded", "EPUB Layout Literata italic 200 900 loaded"]);
same("the place in the book is kept", measure(view).place, place);
let laid = measure(view);
check("a typeface alone brings no layout rule: the margins stay Zotero's", laid.styled && !laid.clipped && laid.side === "40px" && laid.gap === "60px", laid);
await store({ font: "bundled:source-serif-4" });
await until(() => fontOf(plain)?.includes("Source Serif"), 6000);
same("a name with a figure in it is taken too", fontOf(plain), '"EPUB Layout Source Serif 4", "Source Serif 4", serif');
await store({ font: "bundled:atkinson-hyperlegible-next" });
await until(() => fontOf(plain)?.includes("Atkinson"), 6000);
same("a typeface without serifs falls back on one of its kind", fontOf(plain), '"EPUB Layout Atkinson Hyperlegible Next", "Atkinson Hyperlegible Next", sans-serif');
same("each typeface is put in the page once", faces(page).length, 6);
await store({ font: "bundled:literata" });
await settle();
same("and going back to one adds nothing", faces(page).length, 6);

// ---- What a typeface leaves alone ----
await goTo(reader, "chapitre-06.xhtml");
same("emphasis follows the text", [fontOf(`${plain} em`), fontOf(`${plain} strong`)], ['"EPUB Layout Literata", "Literata", serif', '"EPUB Layout Literata", "Literata", serif']);
same("a heading the book gives a typeface keeps it", fontOf("replaced-body h2.affiche"), '"Courier New", monospace');
same("and code stays in fixed-width type", [fontOf("replaced-body pre"), fontOf("replaced-body pre code")], ["monospace", "monospace"]);
same("a table takes the typeface", fontOf("replaced-body td p"), '"EPUB Layout Literata", "Literata", serif');

// ---- A name that is no typeface ----
await store({ font: 'x"; } body { display: none' });
check("a stored name that could break the rules is not used at all", !measure(view).styled && view._iframeWindow.getComputedStyle(page.body).display !== "none", measure(view));
await store({ font: "No Such Typeface 123" });
same("a typeface the computer lacks leaves Zotero's to show", fontOf(plain), '"No Such Typeface 123", ' + stock.font);
await store({ font: "" });

// ---- The line spacing ----
await store({ leading: 140 });
same("the line spacing is the multiple of the text size asked for", look(view, plain).spacing, 1.4);
same("for headings and code as well", [look(view, "replaced-body h1").spacing, look(view, "replaced-body pre").spacing], [1.4, 1.4]);
await store({ leading: 125 });
same("in steps of five hundredths", look(view, plain).spacing, 1.25);
await store({ font: "bundled:literata", leading: 150 });
await settle();
same("and does not depend on the typeface", look(view, plain).spacing, 1.5);
await store({ font: "", leading: 0 });
same("without it, Zotero's spacing is back", look(view, plain).spacing, stock.spacing);

// ---- The alignment ----
let aligns = () => ["p.ornament", "div.encadre", "div.encadre p", "p.signature", "td p", plain, "replaced-body h1"].map(selector => look(view, selector).align);
let book = aligns();
same("the book centres some text, sets some to the right, and justifies the rest", book, ["center", "center", "center", "right", "left", "justify", "center"]);
await store({ align: "start" });
same("aligned to the left, the running text is; what the book centres or sets to the right is not touched, nor a table",
  aligns(), ["center", "center", "center", "right", "left", "start", "center"]);
same("what was left alone carries a mark", ["p.ornament", "div.encadre", "div.encadre p", "p.signature", "td p", plain].map(selector => look(view, selector).kept),
  [true, true, true, true, false, false]);
await goTo(reader, "chapitre-01.xhtml");
let arrived = [look(view, "replaced-body p.epigraph"), look(view, plain)];
same("a chapter that comes into the page later is looked at when it arrives", arrived.map(text => [text.align, text.kept]), [["center", true], ["start", false]]);
same("each chapter in the page is looked at once", page.querySelectorAll(".section-container[data-zel-marked]").length, page.querySelectorAll(".section-container").length);
await store({ align: "justify" });
same("justified, the running text is, and the centred text stays centred", [look(view, plain).align, look(view, "replaced-body p.epigraph").align], ["justify", "center"]);
await store({ align: "book" });
same("as the book has it, everything is as before", [look(view, plain).align, look(view, "replaced-body p.epigraph").align, measure(view).styled], ["justify", "center", false]);

// ---- The cutting of words ----
await goTo(reader, "chapitre-06.xhtml");
same("a paragraph the book forbids to cut is not cut", look(view, "p.nocut").hyphens, "none");
await store({ hyphens: "limited" });
same("limited: no word under six letters, none within three letters of its ends", look(view, plain).limit, "6 3");
await store({ align: "justify" });
same("justified text is cut even where the book forbids it, or its spaces would grow", [look(view, "p.nocut").hyphens, look(view, "p.nocut").align], ["auto", "justify"]);
Zotero.Prefs.set(HYPHENATE, false);
await settle();
same("unless Zotero's own setting forbids all cutting", [look(view, "p.nocut").hyphens, look(view, plain).hyphens], ["none", "none"]);
Zotero.Prefs.set(HYPHENATE, true);
await settle();
await store({ align: "start" });
same("text aligned to the left keeps to what the book says", look(view, "p.nocut").hyphens, "none");

// ---- All together, and the split view ----
await store({ font: "bundled:literata", leading: 140, align: "justify", hyphens: "limited", paragraphs: "indented", side: 150, gap: 100 });
await until(() => fontOf(plain)?.includes("Literata"), 6000);
let all = look(view, plain);
same("every setting holds beside the others", [all.font, all.spacing, all.align, all.limit, measure(view).side], ['"EPUB Layout Literata", "Literata", serif', 1.4, "justify", "6 3", "150px"]);
let internal = reader._internalReader;
internal.toggleVerticalSplit(true);
await until(() => internal._secondaryView?._iframeDocument?.getElementById("epub-layout-style"), 8000);
await settle();
let second = internal._secondaryView;
let other = second && look(second, plain);
check("the second half of a split view gets the typeface and the rest", !!other && other.font === '"EPUB Layout Literata", "Literata", serif' && other.spacing === 1.4 && other.align === "justify"
  && faces(second._iframeDocument).length === 2, other);
internal.toggleVerticalSplit(false);
await settle();

await reset();
check("back at Zotero's values, nothing is left in the page but the typefaces it was given", !measure(view).styled && look(view, plain).font === stock.font && look(view, plain).align === "justify", look(view, plain));
same("no error was logged", errors(), []);
return results;
