/* SPDX-License-Identifier: AGPL-3.0-or-later */
var plugin;

function install() {}

function uninstall() {}

async function startup({ id, rootURI }) {
  let scope = { Zotero, Services };
  // layout.js looks for the typefaces of fonts.js: the order matters.
  for (let file of ["strings.js", "fonts.js", "layout.js", "books.js", "files.js", "colours.js", "plugin.js"]) {
    Services.scriptloader.loadSubScript(rootURI + file, scope);
  }
  plugin = new scope.EpubLayoutPlugin({
    Zotero, Components, ChromeUtils, pluginID: id, rootURI, layout: scope.EpubLayout, books: scope.EpubLayoutBooks, files: scope.EpubLayoutFiles, colours: scope.EpubLayoutColours,
    strings: scope.EpubLayoutStrings
  });
  let lacking = plugin.missing();
  if (lacking.length) {
    // Said once, in the log: the reader simply stays as Zotero makes it.
    Zotero.logError(new Error(plugin.text.unsupported.replace("{what}", lacking.join(", "))));
    plugin = null;
    return;
  }
  plugin.start();
  // Within reach of Zotero's own console, and of the checks: to see what the plugin holds.
  Zotero.EpubLayout = plugin;
}

function shutdown(data, reason) {
  // Zotero is closing: nothing is worth undoing.
  if (reason === APP_SHUTDOWN) return;
  plugin?.stop();
  if (Zotero.EpubLayout === plugin) delete Zotero.EpubLayout;
  plugin = null;
}
