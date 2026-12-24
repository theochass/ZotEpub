// One column, and a book that scrolls.
errors();
let reader = await openBook();
let view = viewOf(reader);
await store(ORIGINAL);
await setMode(reader, "paginated", 0);
let stock = measure(view);
await store({ side: 150, block: 80 });
let one = measure(view);
same("in one column, with no line width set, the page keeps the width chosen in Zotero", one.columns.filter(column => !column.startsWith("-"))[0], "300+800");
same("and the top and bottom margins are those asked for", one.block, "80px");
await store({ side: 350 });
same("side margins that leave less room than that width narrow the page", measure(view).columns.filter(column => !column.startsWith("-"))[0], "350+700");
await store({ side: 150, width: 26 });
same("a line width takes the place of Zotero's page width", measure(view).columns.filter(column => !column.startsWith("-"))[0], "475+450");
let turned = new Set();
for (let i = 0; i < 6; i++) {
  view.navigateToNextPage();
  await sleep(150);
  turned.add(measure(view).columns.filter(column => !column.startsWith("-")).join(" | "));
}
same("pages turn with one column in sight, always in the same place", [...turned], ["475+450"]);

await setMode(reader, "scrolled");
let page = view._iframeDocument, pageWindow = view._iframeWindow;
let container = () => {
  let box = page.body.querySelector(".section-container:not(.hidden)").getBoundingClientRect();
  return Math.round(box.left) + "+" + Math.round(box.width);
};
same("a book that scrolls takes the side margins and the line width", container(), "475+450");
check("and still scrolls", pageWindow.getComputedStyle(page.documentElement).overflow === "visible"
  && pageWindow.getComputedStyle(page.body).overflow === "visible" && page.documentElement.scrollHeight > pageWindow.innerHeight);
await store({ width: 0 });
same("without a line width, it keeps Zotero's page width between the margins", container(), "300+800");

await setMode(reader, "paginated", 1);
same("back to two columns, the layout is the one of the settings", [measure(view).side, measure(view).count], ["150px", "2"]);
await store(ORIGINAL);
same("no error was logged", errors(), []);
return results;
