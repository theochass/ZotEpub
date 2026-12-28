/* SPDX-License-Identifier: AGPL-3.0-or-later */
// What Zotero calls when the plugin is installed, started, stopped or
// removed. Zotero runs this file by itself, with Zotero, Services,
// Components, ChromeUtils and APP_SHUTDOWN within its reach. Nothing is done
// here but to load the other files, each of which defines one object, and to
// hand those objects to the plugin proper (plugin.js), which is the only one
// to touch Zotero. The values the settings start with are in prefs.js, which
// Zotero reads without being asked. Two more files are Zotero's to load, when
// its settings window shows the plugin's page: pane.xhtml and pane.js, which
// plugin.js names to it.

// The plugin while it runs; null before it starts, after it stops, and when
// this version of Zotero cannot run it.
var plugin;

// Called by Zotero when the plugin is installed: there is nothing to prepare.
function install() {}

// Called by Zotero when the plugin is removed. Nothing is undone: the stored
// settings stay, and so do the themes added to Zotero's reader.
function uninstall() {}

// Called by Zotero each time the plugin starts: with Zotero, and when the
// plugin is installed, updated or switched on while Zotero runs. id is the
// name the manifest gives the plugin; rootURI is the address of its files,
// ending with a slash.
async function startup({ id, rootURI }) {
  // Every file is run with this one object as its outermost scope: what a
  // file declares with var lands on it, where the files after it, and the
  // lines below, find it.
  let scope = { Zotero, Services };
  // layout.js looks for the typefaces of fonts.js: the order matters.
  for (let file of ["strings.js", "fonts.js", "layout.js", "books.js", "files.js", "colours.js", "plugin.js"]) {
    Services.scriptloader.loadSubScript(rootURI + file, scope);
  }
  plugin = new scope.EpubLayoutPlugin({
    Zotero, Components, ChromeUtils, pluginID: id, rootURI, layout: scope.EpubLayout, books: scope.EpubLayoutBooks, files: scope.EpubLayoutFiles, colours: scope.EpubLayoutColours,
    strings: scope.EpubLayoutStrings
  });
  // The plugin is built on two things that a later Zotero may no longer
  // have. Without them it is not started at all, rather than started by half.
  let lacking = plugin.missing();
  if (lacking.length) {
    // Said once, in the log: the reader simply stays as Zotero makes it.
    Zotero.logError(new Error(plugin.text.unsupported.replace("{what}", lacking.join(", "))));
    plugin = null;
    return;
  }
  plugin.start();
  // Within reach of Zotero's own console and of the checks, to see what the
  // plugin holds; and of the page of Zotero's settings, which hands itself
  // to the plugin by this name (pane.js).
  Zotero.EpubLayout = plugin;
}

// Zotero calls these for each main window that opens or closes, and logs an error for a plugin
// that has neither. Zotero 11 opens such a window for every document shown in a window of its
// own. The plugin has nothing to do there: it follows readers, wherever they are.
function onMainWindowLoad() {}

function onMainWindowUnload() {}

// Called by Zotero when the plugin stops: switched off, updated or removed,
// or Zotero closing. reason says which; data is not used.
function shutdown(data, reason) {
  // Zotero is closing: nothing is worth undoing.
  if (reason === APP_SHUTDOWN) return;
  // Every open book goes back to Zotero's own layout, and the controls leave
  // the reader. A plugin that never started has nothing to undo.
  plugin?.stop();
  if (Zotero.EpubLayout === plugin) delete Zotero.EpubLayout;
  plugin = null;
}
