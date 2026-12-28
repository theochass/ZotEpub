// The finishing touches, each on or off by itself in Zotero's settings, and the preset that sets a page as a printed book is set.
errors();
let reader = await openBook();
let view = viewOf(reader);
await setMode(reader, "scrolled", 0);
await reset();
let french = Zotero.locale.startsWith("fr");
let page = view._iframeDocument, pageWindow = view._iframeWindow;
let styleOf = selector => pageWindow.getComputedStyle(page.querySelector(selector));
let plain = "replaced-body p:not([class])";
// They are chosen once, for all books: in the plugin's page of Zotero's settings, which stays open here beside the book.
Zotero.EpubLayout.openSettings();
check("the plugin's page of Zotero's settings opens", await paneReady());
let box = name => paneOf().querySelector(`checkbox[data-zel-setting="${name}"]`);
let boxes = () => ["headings", "figures", "rhythm"].map(name => box(name).checked);
same("it offers three finishing touches, none of them on", [boxes(), ["headings", "figures", "rhythm"].map(name => box(name).getAttribute("label"))],
  [[false, false, false], french ? ["Titres", "Chiffres", "Rythme"] : ["Headings", "Figures", "Rhythm"]]);
check("each says what it does, under its name", ["headings", "figures", "rhythm"].every(name =>
  paneOf().querySelector("#" + box(name).getAttribute("aria-describedby"))?.textContent.length > 40 && box(name).nextElementSibling.id === box(name).getAttribute("aria-describedby")));

// ---- Headings ----
let before = [styleOf("replaced-body h1").textWrap, styleOf("replaced-body h2").hyphens];
await usePane("headings");
same("the first is kept as a setting, and checked", [stored().headings, stored().figures, stored().rhythm, boxes()], ["balanced", "book", "book", [true, false, false]]);
same("the lines of a heading are then given like lengths, and none of its words is cut",
  [styleOf("replaced-body h1").textWrap, styleOf("replaced-body h2").textWrap, styleOf("replaced-body h2").hyphens], ["balance", "balance", "manual"]);
check("the running text is not touched by it", styleOf(plain).textWrap !== "balance" && styleOf(plain).hyphens === "auto", [styleOf(plain).textWrap, styleOf(plain).hyphens]);
await usePane("headings");
same("a second click takes it off again", [stored().headings, boxes()[0], styleOf("replaced-body h1").textWrap, styleOf("replaced-body h2").hyphens], ["book", false, ...before]);
check("and the page is then left to Zotero entirely", !measure(view).styled, measure(view));

// ---- Figures ----
await usePane("figures");
same("the figures of the text take the shapes of small letters, those of a table stay in line",
  [stored().figures, boxes()[1], styleOf(plain).fontVariantNumeric, styleOf("replaced-body h2").fontVariantNumeric, styleOf("replaced-body td p").fontVariantNumeric],
  ["oldstyle", true, "oldstyle-nums", "oldstyle-nums", "lining-nums tabular-nums"]);
await usePane("figures");
same("and go back to the book's", [stored().figures, styleOf(plain).fontVariantNumeric], ["book", "normal"]);

// ---- Rhythm ----
await usePane("rhythm");
await store({ paragraphs: "spaced" });
let line = parseFloat(styleOf("replaced-body").lineHeight);
let px = value => Math.round(parseFloat(value) * 100) / 100;
let whole = value => Math.round(line * value * 100) / 100;
same("with the rhythm, the page knows the height of one line of its text", [stored().rhythm, boxes()[2], px(styleOf("replaced-body").getPropertyValue("--zel-line"))], ["lines", true, px(line)]);
same("spaced paragraphs are one line apart", [px(styleOf(plain).marginBottom), px(styleOf(plain).marginTop)], [whole(1), 0]);
same("what stands apart from the text, here code and a table, has one line before and after",
  [px(styleOf("replaced-body pre").marginTop), px(styleOf("replaced-body pre").marginBottom), px(styleOf("replaced-body table").marginTop), px(styleOf("replaced-body table").marginBottom)],
  [whole(1), whole(1), whole(1), whole(1)]);
same("a heading within the text has two lines before it and one after", [px(styleOf("replaced-body h2").marginTop), px(styleOf("replaced-body h2").marginBottom)], [whole(2), whole(1)]);
let opening = styleOf("replaced-body h1");
check("a heading that opens its part of the book keeps the room the book gives it", px(opening.marginTop) === px(2 * parseFloat(opening.fontSize)) && px(opening.marginBottom) === px(1.5 * parseFloat(opening.fontSize)),
  [opening.marginTop, opening.marginBottom, opening.fontSize]);
// From one paragraph to the next, a whole number of lines.
let tops = [...page.querySelectorAll(plain)].slice(0, 8).map(node => node.getBoundingClientRect().top);
let steps = tops.slice(1).map((top, index) => (top - tops[index]) / line);
check("so that each paragraph starts a whole number of lines below the one before", steps.length === 7 && steps.every(step => step >= 2 && Math.abs(step - Math.round(step)) < 0.02), steps);
await usePane("rhythm");
same("without it, spaced paragraphs are three quarters of a letter apart, as before", [stored().rhythm, px(styleOf(plain).marginBottom)], ["book", px(0.75 * parseFloat(styleOf(plain).fontSize))]);
check("and the other blocks have the book's margins again", px(styleOf("replaced-body h2").marginTop) !== whole(2), styleOf("replaced-body h2").marginTop);
await reset();

// ---- The preset, for all books ----
await popupOf(reader);
let group = groupOf(reader);
same("the text presets are three", [...group.querySelectorAll('.zel-choice[data-setting="textPreset"] button')].map(button => button.textContent),
  french ? ["Zotero", "Conseillé", "Livre"] : ["Zotero", "Recommended", "Book"]);
Zotero.Prefs.set(HYPHENATE, false);
await press(reader, "textPreset", "book");
await until(() => look(view, plain).font.includes("Literata"), 8000);
same("the book preset sets the text as a printed book is set, and stores it", stored(),
  { ...ORIGINAL, font: "bundled:literata", leading: 135, align: "justify", hyphens: "limited", paragraphs: "indented", headings: "balanced", figures: "oldstyle", rhythm: "lines" });
same("it turns the cutting of words on, which justified lines need", Zotero.Prefs.get(HYPHENATE), true);
let printed = look(view, plain);
same("the book shows it: typeface, spacing, justified lines, words cut sparingly", [printed.font, printed.spacing, printed.align, printed.hyphens, printed.limit],
  ['"ZotEpub Literata", "Literata", serif', 1.35, "justify", "auto", "6 3"]);
let second = [...page.querySelectorAll(plain)][1];
same("paragraphs follow one another with no space, each with an indent", [px(pageWindow.getComputedStyle(second).marginBottom), px(pageWindow.getComputedStyle(second).textIndent)],
  [0, px(1.3 * parseFloat(pageWindow.getComputedStyle(second).fontSize))]);
same("the preset is marked, with what the popup shows of it", [active(reader).textPreset, active(reader).align, active(reader).paragraphs], ["book", "justify", "indented"]);
same("and the settings page, open all the while, shows the three finishing touches on, and words cut sparingly", [boxes(), paneShows().hyphenation], [[true, true, true], "limited"]);
same("it leaves the margins alone", active(reader).preset, "original");
await usePane("figures");
same("a finishing touch taken off in Zotero's settings leaves the preset marked, which goes by what the popup shows", [stored().figures, styleOf(plain).fontVariantNumeric, active(reader).textPreset], ["book", "normal", "book"]);
await press(reader, "textPreset", "original");
same("Zotero's preset gives the whole text back to Zotero: typeface, lines, paragraphs and finishing touches", stored(), ORIGINAL);
same("and is marked, with no finishing touch on", [active(reader).textPreset, boxes()], ["original", [false, false, false]]);
check("the page is then left to Zotero", !measure(view).styled, measure(view));

// ---- A book with settings of its own ----
// The finishing touches are for all books: a book with settings of its own has them as the others do.
let bookLine = () => Object.values(JSON.parse(Zotero.Prefs.get("epubLayout.books") || "{}"))[0]?.s;
await press(reader, "scope", "book");
await usePane("headings");
same("a finishing touch is for every book, the one with settings of its own included: it is kept among the shared settings, not with the book",
  [stored().headings, bookLine() && "headings" in bookLine(), styleOf("replaced-body h1").textWrap], ["balanced", false, "balance"]);
await press(reader, "textPreset", "book");
await until(() => look(view, plain).font.includes("Literata"), 8000);
same("for that book alone, the book preset sets what the book has of its own",
  [bookLine().font, bookLine().leading, bookLine().align, bookLine().paragraphs, active(reader).textPreset, look(view, plain).spacing], ["bundled:literata", 135, "justify", "indented", "book", 1.35]);
same("and leaves alone what all books share: their typeface, the cutting of words and the other finishing touches",
  [stored().font, stored().hyphens, stored().figures, stored().rhythm, boxes(), styleOf(plain).fontVariantNumeric], ["", "normal", "book", "book", [true, false, false], "normal"]);
check("its words say so", [...group.querySelectorAll('.zel-choice[data-setting="textPreset"] button')].every(button => button.title.includes(french ? "Pour ce livre seul" : "For this book alone")));
await press(reader, "scope", "all");
same("back with the others, the book has their typeface again, and the finishing touch still", [look(view, plain).font.includes("Literata"), active(reader).textPreset, styleOf("replaced-body h1").textWrap], [false, "original", "balance"]);
check("and the words of a preset are those for all books", [...group.querySelectorAll('.zel-choice[data-setting="textPreset"] button')].every(button => !button.title.includes(french ? "Pour ce livre seul" : "For this book alone")));

await closeSettings();
await popupOf(reader, false);
await reset();
await setMode(reader, "paginated", 1);
check("at the end the book is as Zotero lays it out", !measure(view).styled, measure(view));
same("no error was logged", errors(), []);
return results;
