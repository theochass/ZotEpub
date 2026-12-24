/* SPDX-License-Identifier: AGPL-3.0-or-later */
var plugin;

function install() {}

function uninstall() {}

async function startup({ id, rootURI }) {
  let scope = { Zotero, Services };
  for (let file of ["strings.js", "layout.js", "plugin.js"]) {
    Services.scriptloader.loadSubScript(rootURI + file, scope);
  }
  plugin = new scope.EpubLayoutPlugin({
    Zotero, Cu: Components.utils, pluginID: id, layout: scope.EpubLayout, strings: scope.EpubLayoutStrings
  });
  let lacking = plugin.missing();
  if (lacking.length) {
    // Said once, in the log: the reader simply stays as Zotero makes it.
    Zotero.logError(new Error(plugin.text.unsupported.replace("{what}", lacking.join(", "))));
    plugin = null;
    return;
  }
  plugin.start();
}

function shutdown(data, reason) {
  // Zotero is closing: nothing is worth undoing.
  if (reason === APP_SHUTDOWN) return;
  plugin?.stop();
  plugin = null;
}
