/* SPDX-License-Identifier: AGPL-3.0-or-later */
// The settings a book has of its own, and how they are kept: one line of
// text for all of them. Nothing here touches Zotero, so that it can be
// tested alone.
var EpubLayoutBooks = {
  // How many books are remembered: past that, those whose settings were
  // changed longest ago are let go.
  LIMIT: 300,

  // What names a book: its library and its key there, which stay the same
  // on every computer the library is synced to.
  key(libraryID, itemKey) {
    return libraryID && itemKey ? `${libraryID}/${itemKey}` : "";
  },

  // What was stored, as a map from a book to { settings, on, at }: its own
  // settings, whether they are in use, and when they were last changed.
  // Whatever cannot be read is left out.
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
      if (!/^\d+\/[A-Z0-9]+$/.test(key) || !entry || typeof entry !== "object" || !entry.s || typeof entry.s !== "object") continue;
      let at = Number(entry.at);
      books.set(key, { settings: normalize(entry.s), on: entry.on !== false, at: Number.isFinite(at) && at > 0 ? at : 0 });
    }
    return books;
  },

  // The text to store for these books, the most recently changed first.
  serialize(books) {
    let kept = [...books].sort((a, b) => b[1].at - a[1].at || (a[0] < b[0] ? -1 : 1)).slice(0, this.LIMIT);
    let stored = {};
    for (let [key, entry] of kept) stored[key] = { on: !!entry.on, at: entry.at, s: entry.settings };
    return JSON.stringify(stored);
  }
};

if (typeof module !== "undefined") module.exports = EpubLayoutBooks;
