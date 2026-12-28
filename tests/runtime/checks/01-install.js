// The built plugin installs, and leaves the reader alone until a setting is changed.
errors();
win.resizeTo(1400, 900);
const { AddonManager } = ChromeUtils.importESModule("resource://gre/modules/AddonManager.sys.mjs");
let install = await AddonManager.getInstallForFile(Zotero.File.pathToFile(XPI));
await install.install();
await sleep(500);
let addon = await AddonManager.getAddonByID(PLUGIN_ID);
check("the plugin is installed and active", addon?.isActive);
same("its version is the one of the manifest", addon?.version, VERSION);
// Its icon, as the list of plugins shows it.
let icon = await new Promise(resolve => {
  let image = new win.Image();
  image.onload = () => resolve([image.naturalWidth, image.naturalHeight]);
  image.onerror = () => resolve(null);
  image.src = addon?.icons?.[48] || "";
});
same("its icon is in the package and can be drawn", [/icons\/icon-48\.png$/.test(addon?.icons?.[48] || ""), icon], [true, [48, 48]]);
same("the settings start at Zotero's own values", stored(), ORIGINAL);

let reader = await openBook();
check("the made-up book opens in Zotero's reader", reader?._type === "epub" && !!viewOf(reader)?.flow);
await setMode(reader, "paginated", 1);
let page = measure(viewOf(reader));
check("with Zotero's values nothing is added to the page", !page.styled && !page.clipped, page);
let bookPage = viewOf(reader)._iframeDocument;
same("neither a typeface nor a mark", [faces(bookPage), bookPage.querySelectorAll("[data-zel-align], [data-zel-par], [data-zel-mono], [data-zel-break], [data-zel-marked]").length], [[], 0]);
same("and the text is as Zotero sets it", [look(viewOf(reader), "replaced-body p:not([class])").align, look(viewOf(reader), "replaced-body p.epigraph").align], ["justify", "center"]);
same("and the page has Zotero's margins and spacing", [page.side, page.block, page.gap], ["40px", "40px", "60px"]);
same("no error was logged", errors(), []);
return results;
