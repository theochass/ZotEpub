/* SPDX-License-Identifier: AGPL-3.0-or-later */
// The files of a book that one of its pages names, and that Zotero's reader
// does not find. The reader hands each file of a book to the page under an
// address of its own, and puts that address wherever an attribute or a
// linked style sheet names the file. It does not do so inside the <style>
// of a page: a typeface declared there is looked for beside the reader
// itself, is never found, and the text is drawn in another one. In a book
// that its publisher laid out line by line, every line then comes apart.
// Nothing here touches Zotero, so that it can be tested alone.
//
// plugin.js is the one that asks the reader what it holds, reads the rules
// of the page and makes the typefaces. Here is only the reckoning between
// the two: index() takes what the reader holds, face() takes one rule, and
// gives what the page should be given in its place.
var EpubLayoutFiles = {
  // An address that leads somewhere as it is written: not to a file of the book.
  // It starts with a scheme ("https:", "data:", "blob:") or with two strokes.
  ELSEWHERE: /^(?:[a-z][a-z0-9+.-]*:|\/\/)/i,
  // Where the reader's own page is. An address the page made whole from
  // there names a file of the book all the same. This is where Zotero keeps
  // its reader today: were it moved, such an address would be taken for one
  // that leads out of the book, and left alone.
  READER: /^resource:\/\/zotero\/reader\//i,

  // What a rule that declares a typeface can say of it, beside its name and
  // its file: as a page takes them for a typeface it is given, and as the
  // rule names them.
  DESCRIPTORS: Object.freeze([
    ["style", "font-style"], ["weight", "font-weight"], ["stretch", "font-stretch"], ["unicodeRange", "unicode-range"],
    ["featureSettings", "font-feature-settings"], ["variationSettings", "font-variation-settings"], ["display", "font-display"],
    ["ascentOverride", "ascent-override"], ["descentOverride", "descent-override"], ["lineGapOverride", "line-gap-override"]
  ]),

  // An address as it reads, "%20" turned back into a space: a page and the
  // reader do not always write the same file the same way. Left as it is
  // when it cannot be read so.
  plain(text) {
    try {
      return decodeURIComponent(String(text));
    }
    catch (error) {
      return String(text);
    }
  },

  // What the reader holds of a book. paths: where each file is in the book,
  // from its root; addresses: what the reader hands each to the page as;
  // pages: where each page of the book is, for the folders that an address
  // written in a page can start from.
  // paths and addresses go together, one for one. Returns { files, names,
  // folders }: a map from a place in the book to the reader's address, a map
  // from a bare file name to its place, and the list of folders; find()
  // reads all three.
  index(paths, addresses, pages) {
    let files = new Map();
    // A name that only one file of the book has leads to it; null once two have it.
    let names = new Map();
    for (let i = 0; i < paths.length; i++) {
      let address = addresses[i];
      // Only a file the reader made a copy of for the page ("blob:") can be
      // handed to it; the reader leaves the others where they were.
      if (typeof address !== "string" || !/^blob:/i.test(address)) continue;
      let path = this.plain(paths[i]);
      if (!path.startsWith("/")) path = "/" + path;
      if (files.has(path)) continue;
      files.set(path, address);
      let name = path.slice(path.lastIndexOf("/") + 1);
      names.set(name, names.has(name) ? null : path);
    }
    // The folder of each page, once each, in the order of the pages.
    let folders = [];
    for (let page of pages) {
      let folder = this.plain(page || "").replace(/[^/]*$/, "");
      if (!folder.startsWith("/")) folder = "/" + folder;
      if (!folders.includes(folder)) folders.push(folder);
    }
    return { files, names, folders };
  },

  // Where an address leads, read from a folder of the book. Null when it
  // climbs out of the book.
  // folder: a place in the book, from its root. address: as a page writes
  // it, with "." and ".." in it or not; one that starts with a stroke is
  // read from the root of the book.
  join(folder, address) {
    let parts = address.startsWith("/") ? [] : folder.split("/").filter(Boolean);
    for (let part of address.split("/")) {
      if (!part || part === ".") continue;
      if (part === "..") {
        if (!parts.length) return null;
        parts.pop();
      }
      else parts.push(this.plain(part));
    }
    return "/" + parts.join("/");
  },

  // The reader's address for the file that an address written in a page
  // names, or null: when the address leads out of the book, or to nothing
  // the reader holds.
  // index: what index() gave. A rule does not say which page it was written
  // in, so the address is read from the folder of every page in turn, and
  // the first file found is taken.
  find(address, index) {
    // Without what follows a "?" or a "#": that names a part of the file, not the file.
    let text = String(address || "").trim().replace(/[?#].*$/, "");
    if (this.READER.test(text)) text = text.replace(this.READER, "");
    else if (this.ELSEWHERE.test(text)) return null;
    if (!text) return null;
    for (let folder of index.folders) {
      let path = this.join(folder, text);
      if (path !== null && index.files.has(path)) return index.files.get(path);
    }
    // The page could not say which folder it read the address from: a name
    // that a single file of the book has is that file.
    let named = index.names.get(this.plain(text.slice(text.lastIndexOf("/") + 1)));
    return named ? index.files.get(named) : null;
  },

  // The files a rule gives for a typeface, with the reader's own address in
  // place of each one written as the book has it. Null when there was none
  // to put: the rule is then fine as it is, or beyond help.
  // source: what the rule says under "src", one or several url(…), each with
  // or without quotes. Whatever else it says (format(…), local(…), an
  // address that leads elsewhere) is kept as it was written.
  mend(source, index) {
    let changed = false;
    let mended = String(source || "").replace(/url\(\s*(?:"((?:[^"\\]|\\.)*)"|'((?:[^'\\]|\\.)*)'|([^)\s]*))\s*\)/gi, (whole, double, single, bare) => {
      // The address without the backslashes that a style sheet puts before some signs.
      let address = (double ?? single ?? bare ?? "").replace(/\\(.)/g, "$1");
      let found = this.find(address, index);
      if (!found) return whole;
      changed = true;
      return `url("${found}")`;
    });
    return changed ? mended : null;
  },

  // The typeface to give a page in place of one a rule declares and the
  // reader did not find, or null. read: what the rule says under a name.
  // Returns { key, family, source, descriptors }: the three things a page
  // asks for to make a typeface, and a text that is the same for two rules
  // that say the same, so that no typeface is made twice.
  face(read, index) {
    let family = String(read("font-family") || "").trim();
    let source = this.mend(read("src"), index);
    if (!family || !source) return null;
    let descriptors = {};
    for (let [key, name] of this.DESCRIPTORS) {
      let value = String(read(name) || "").trim();
      if (value) descriptors[key] = value;
    }
    return { key: JSON.stringify([family, source, descriptors]), family, source, descriptors };
  }
};

// Under Node, for the tests: in Zotero the object is found by its name.
if (typeof module !== "undefined") module.exports = EpubLayoutFiles;
