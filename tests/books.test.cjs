// SPDX-License-Identifier: AGPL-3.0-or-later
// books.js: how a book is named, and how the settings that books have of
// their own are read from one line of text and written back to it.
const test = require("node:test");
const assert = require("node:assert/strict");
const Books = require("../books.js");
const Layout = require("../layout.js");

const normalize = raw => Layout.normalize(raw);

test("a book is named by its library and its key", () => {
  assert.equal(Books.key(1, "ABCD2345"), "1/ABCD2345");
  assert.equal(Books.key(0, "ABCD2345"), "");
  assert.equal(Books.key(1, ""), "");
  assert.equal(Books.key(undefined, undefined), "");
});

test("nothing stored, or something unreadable, is no book at all", () => {
  for (let text of ["", undefined, null, "{", "[]", "3", "null", '"text"']) assert.equal(Books.parse(text, normalize).size, 0, String(text));
});

test("what was stored comes back, each setting made trustworthy", () => {
  let text = JSON.stringify({
    "1/ABCD2345": { on: true, at: 1700000000000, s: { font: "bundled:literata", leading: 141, side: 9999, align: "sideways" } },
    "12/ZZZZ9999": { on: false, at: 5, s: { paragraphs: "spaced", size: "natural" } }
  });
  let books = Books.parse(text, normalize);
  assert.deepEqual([...books.keys()], ["1/ABCD2345", "12/ZZZZ9999"]);
  let first = books.get("1/ABCD2345");
  assert.equal(first.on, true);
  assert.equal(first.at, 1700000000000);
  assert.deepEqual(first.settings, { ...Layout.ORIGINAL, font: "bundled:literata", leading: 140, side: 400 });
  let second = books.get("12/ZZZZ9999");
  assert.equal(second.on, false);
  assert.deepEqual(second.settings, { ...Layout.ORIGINAL, paragraphs: "spaced", size: "natural" });
});

test("entries that are not books are left out, without losing the others", () => {
  let text = JSON.stringify({
    "1/ABCD2345": { on: true, at: 1, s: { leading: 150 } },
    "nonsense": { on: true, at: 1, s: { leading: 150 } },
    "1/abcd": { on: true, at: 1, s: {} },
    "2/EFGH": null,
    "3/IJKL": { on: true, at: 1 },
    "4/MNOP": { on: true, at: 1, s: "text" },
    "5/QRST": { at: "soon", s: {} }
  });
  let books = Books.parse(text, normalize);
  assert.deepEqual([...books.keys()], ["1/ABCD2345", "5/QRST"]);
  // In use unless said otherwise; a time that cannot be read is the oldest there is.
  assert.equal(books.get("5/QRST").on, true);
  assert.equal(books.get("5/QRST").at, 0);
});

test("what is stored reads back the same", () => {
  let books = new Map([
    ["1/ABCD2345", { settings: normalize({ font: "Charter", width: 30 }), on: true, at: 20 }],
    ["1/EFGH2345", { settings: normalize({ align: "justify" }), on: false, at: 10 }]
  ]);
  let again = Books.parse(Books.serialize(books), normalize);
  assert.deepEqual([...again], [...books]);
  assert.equal(Books.serialize(new Map()), "{}");
});

test("past the limit, the books changed longest ago are let go", () => {
  let books = new Map();
  for (let index = 0; index < Books.LIMIT + 25; index++) {
    books.set(`1/K${String(index).padStart(7, "0")}`, { settings: normalize({ side: 90 }), on: true, at: 1000 + index });
  }
  let kept = Books.parse(Books.serialize(books), normalize);
  assert.equal(kept.size, Books.LIMIT);
  assert.equal(kept.has("1/K0000000"), false);
  assert.equal(kept.has("1/K0000024"), false);
  assert.equal(kept.has("1/K0000025"), true);
  assert.equal(kept.has(`1/K${String(Books.LIMIT + 24).padStart(7, "0")}`), true);
});
