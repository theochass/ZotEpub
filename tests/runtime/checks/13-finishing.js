// The finishing touches, each on or off by itself, and the preset that sets a page as a printed book is set.
errors();
let reader = await openBook();
let view = viewOf(reader);
await setMode(reader, "scrolled", 0);
await reset();
let french = Zotero.locale.startsWith("fr");
let page = view._iframeDocument, pageWindow = view._iframeWindow;
let styleOf = selector => pageWindow.getComputedStyle(page.querySelector(selector));
let plain = "replaced-body p:not([class])";
await popupOf(reader);
let group = groupOf(reader);
await showTab(reader, "text");
let toggles = () => Object.fromEntries([...group.querySelectorAll(".zel-toggles button")].map(button =>
  [button.dataset.value, button.classList.contains("active") + "/" + button.getAttribute("aria-pressed")]));
same("the text tab ends with three finishing touches, none of them on", [group.querySelector(".zel-toggles").closest(".zel-pick").querySelector("label").textContent, toggles(),
  [...group.querySelectorAll(".zel-toggles button")].map(button => button.textContent)],
  [french ? "Finitions" : "Finishing touches", { headings: "false/false", figures: "false/false", rhythm: "false/false" },
    french ? ["Titres", "Chiffres", "Rythme"] : ["Headings", "Figures", "Rhythm"]]);
check("each says what it does", [...group.querySelectorAll(".zel-toggles button")].every(button => button.title.length > 40));

// ---- Headings ----
let before = [styleOf("replaced-body h1").textWrap, styleOf("replaced-body h2").hyphens];
await press(reader, "finish", "headings");
same("the first is kept as a setting, and marked", [stored().headings, stored().figures, stored().rhythm, toggles().headings], ["balanced", "book", "book", "true/true"]);
same("the lines of a heading are then given like lengths, and none of its words is cut",
  [styleOf("replaced-body h1").textWrap, styleOf("replaced-body h2").textWrap, styleOf("replaced-body h2").hyphens], ["balance", "balance", "manual"]);
check("the running text is not touched by it", styleOf(plain).textWrap !== "balance" && styleOf(plain).hyphens === "auto", [styleOf(plain).textWrap, styleOf(plain).hyphens]);
await press(reader, "finish", "headings");
same("a second click takes it off again", [stored().headings, toggles().headings, styleOf("replaced-body h1").textWrap, styleOf("replaced-body h2").hyphens], ["book", "false/false", ...before]);
check("and the page is then left to Zotero entirely", !measure(view).styled, measure(view));

// ---- Figures ----
await press(reader, "finish", "figures");
same("the figures of the text take the shapes of small letters, those of a table stay in line",
  [stored().figures, toggles().figures, styleOf(plain).fontVariantNumeric, styleOf("replaced-body h2").fontVariantNumeric, styleOf("replaced-body td p").fontVariantNumeric],
  ["oldstyle", "true/true", "oldstyle-nums", "oldstyle-nums", "lining-nums tabular-nums"]);
await press(reader, "finish", "figures");
same("and go back to the book's", [stored().figures, styleOf(plain).fontVariantNumeric], ["book", "normal"]);

// ---- Rhythm ----
await press(reader, "finish", "rhythm");
await press(reader, "paragraphs", "spaced");
let line = parseFloat(styleOf("replaced-body").lineHeight);
let px = value => Math.round(parseFloat(value) * 100) / 100;
let whole = value => Math.round(line * value * 100) / 100;
same("with the rhythm, the page knows the height of one line of its text", [stored().rhythm, toggles().rhythm, px(styleOf("replaced-body").getPropertyValue("--zel-line"))], ["lines", "true/true", px(line)]);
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
await press(reader, "finish", "rhythm");
same("without it, spaced paragraphs are three quarters of a letter apart, as before", [stored().rhythm, px(styleOf(plain).marginBottom)], ["book", px(0.75 * parseFloat(styleOf(plain).fontSize))]);
check("and the other blocks have the book's margins again", px(styleOf("replaced-body h2").marginTop) !== whole(2), styleOf("replaced-body h2").marginTop);
await reset();

// ---- The preset ----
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
same("and the three finishing touches are on, and the preset marked", [toggles(), active(reader).textPreset, active(reader).align, active(reader).paragraphs],
  [{ headings: "true/true", figures: "true/true", rhythm: "true/true" }, "book", "justify", "indented"]);
same("it leaves the margins alone", active(reader).preset, "original");
await press(reader, "finish", "figures");
same("with one finishing touch off it is no longer the book preset", [active(reader).textPreset, toggles().figures], [null, "false/false"]);
await press(reader, "textPreset", "original");
same("Zotero's preset gives the whole text back to Zotero: typeface, lines, paragraphs and finishing touches", stored(), ORIGINAL);
same("and is marked, with no finishing touch on", [active(reader).textPreset, toggles()], ["original", { headings: "false/false", figures: "false/false", rhythm: "false/false" }]);
check("the page is then left to Zotero", !measure(view).styled, measure(view));

// The settings a book has of its own hold the finishing touches too.
await press(reader, "scope", "book");
await press(reader, "finish", "headings");
same("for a book with settings of its own, a finishing touch is kept with that book", [stored().headings, JSON.parse(Zotero.Prefs.get("epubLayout.books") || "{}")[Object.keys(JSON.parse(Zotero.Prefs.get("epubLayout.books") || "{}"))[0]]?.s?.headings,
  styleOf("replaced-body h1").textWrap], ["book", "balanced", "balance"]);
await press(reader, "scope", "all");
same("and set aside when the book follows the others again", [styleOf("replaced-body h1").textWrap, toggles().headings], [before[0], "false/false"]);

await popupOf(reader, false);
await reset();
await setMode(reader, "paginated", 1);
check("at the end the book is as Zotero lays it out", !measure(view).styled, measure(view));
same("no error was logged", errors(), []);
return results;
