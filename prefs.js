/* SPDX-License-Identifier: AGPL-3.0-or-later */
// The settings as they are stored, each with the value it has until it is
// changed. Zotero reads this file by itself when the plugin starts; plugin.js
// then reads and writes the settings under these names, less the
// "extensions.zotero." that Zotero adds. The layout settings must keep the
// values of ORIGINAL in layout.js, each on a line written this way: a test
// reads this file to compare them.
//
// Zotero's own values: until one is changed, the reader is left as it is.
pref("extensions.zotero.epubLayout.side", 40);
pref("extensions.zotero.epubLayout.block", 40);
pref("extensions.zotero.epubLayout.gap", 60);
pref("extensions.zotero.epubLayout.width", 0);
pref("extensions.zotero.epubLayout.font", "");
pref("extensions.zotero.epubLayout.leading", 0);
pref("extensions.zotero.epubLayout.align", "book");
pref("extensions.zotero.epubLayout.hyphens", "normal");
pref("extensions.zotero.epubLayout.paragraphs", "book");
pref("extensions.zotero.epubLayout.size", "even");
pref("extensions.zotero.epubLayout.headings", "book");
pref("extensions.zotero.epubLayout.figures", "book");
pref("extensions.zotero.epubLayout.rhythm", "book");
// Whether a page is given the typefaces of its book that Zotero's reader does not find.
// Its control is in the plugin's page of Zotero's settings, with those of the
// letter size, the cutting of words and the finishing touches.
pref("extensions.zotero.epubLayout.repair", true);
// The books that have settings of their own, as one line of text: books.js
// says how it is written.
pref("extensions.zotero.epubLayout.books", "");
// Whether the sliders of the margins are shown in the reader's popup, under
// the three presets.
pref("extensions.zotero.epubLayout.customMargins", false);
