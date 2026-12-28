/* SPDX-License-Identifier: AGPL-3.0-or-later */
// The settings a book has of its own, and how they are kept: one line of
// text for all of them. Nothing here touches Zotero, so that it can be
// tested alone.
//
// plugin.js keeps that line in one of Zotero's preferences (see prefs.js),
// reads it with parse() and writes it with serialize(). What the settings
// themselves are is the business of layout.js: parse() is handed the means
// to check them, and to leave out those that no book has of its own (the
// COMMON ones of layout.js, which a line written by an earlier version
// still holds for each book).
var EpubLayoutBooks = {
  // How many books are remembered: past that, those whose settings were
  // changed longest ago are let go.
  LIMIT: 300,

  // What names a book: its library and its key there, which stay the same
  // on every computer the library is synced to. Empty when either is
  // missing: such a book cannot have settings of its own.
  key(libraryID, itemKey) {
    return libraryID && itemKey ? `${libraryID}/${itemKey}` : "";
  },

  // What was stored, as a map from a book to { settings, on, at }: its own
  // settings, whether they are in use, and when they were last changed.
  // Whatever cannot be read is left out.
  // text: the line as it was stored, or nothing. normalize: a function that
  // turns settings as they were stored into settings that can be trusted
  // (the normalize() of layout.js).
  parse(text, normalize) {
    let books = new Map();
    let stored;
    try {
      stored = JSON.parse(text || "{}");
    }
    catch (error) {
      return books;
    }
    if (!stored || typeof stored !== "object" || Array.isArray(stored)) return books;
    for (let [key, entry] of Object.entries(stored)) {
      // A book is named as key() names it: the number of a library, a
      // stroke, and a key of capitals and figures. Its entry is { on, at, s },
      // as serialize() writes it.
      if (!/^\d+\/[A-Z0-9]+$/.test(key) || !entry || typeof entry !== "object" || !entry.s || typeof entry.s !== "object") continue;
      let at = Number(entry.at);
      // In use unless said otherwise; a time that is no time counts as the oldest.
      books.set(key, { settings: normalize(entry.s), on: entry.on !== false, at: Number.isFinite(at) && at > 0 ? at : 0 });
    }
    return books;
  },

  // The text to store for these books, the most recently changed first.
  // books: a map as parse() gives it. No more than LIMIT books are written:
  // the others are forgotten the next time the line is read. Two books
  // changed at the same moment are told apart by their names, so that the
  // same books always give the same line.
  serialize(books) {
    let kept = [...books].sort((a, b) => b[1].at - a[1].at || (a[0] < b[0] ? -1 : 1)).slice(0, this.LIMIT);
    let stored = {};
    for (let [key, entry] of kept) stored[key] = { on: !!entry.on, at: entry.at, s: entry.settings };
    return JSON.stringify(stored);
  }
};

// Under Node, for the tests: in Zotero the object is found by its name.
if (typeof module !== "undefined") module.exports = EpubLayoutBooks;
