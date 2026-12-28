/* SPDX-License-Identifier: AGPL-3.0-or-later */
// The ZotEpub page of Zotero's settings window, as far as it is run by that
// window: the markup is pane.xhtml, and everything it does is in plugin.js.
//
// Zotero runs this file when the page is first shown in a settings window,
// in a scope of the page's own, with that window's document and Zotero
// within reach but none of the plugin's own names. It runs it before the
// page is there: once the page is in the window, Zotero sends each of its
// outermost elements an event named "load". That event does not go up from
// the element to the document, hence a listener on its way down; and it is
// the page that is known by its name, since other things load in that
// window too.
//
// The plugin is reached where bootstrap.js leaves it while it runs. Nothing
// is kept here: what follows the page, and lets go of it when its window
// closes, belongs to the plugin, and outlives this scope, which Zotero does
// away with when the window closes. Should Zotero no longer send the event,
// the page would stay without its words.
document.addEventListener("load", event => {
  if (event.target?.id === "zotepub-pane") Zotero.EpubLayout?.pane(event.target);
}, true);
