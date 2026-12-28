// SPDX-License-Identifier: AGPL-3.0-or-later
// files.js: finding, among the files the reader holds of a book, the one
// that an address written in a page names, and what a rule that declares a
// typeface becomes once its files are found.
const test = require("node:test");
const assert = require("node:assert/strict");
const Files = require("../files.js");

// A book with its pages in two folders, as the reader holds it.
const held = () => Files.index(
  ["/OEBPS/fonts/body.ttf", "/OEBPS/fonts/My Font.otf", "/OEBPS/images/cover.jpg", "/extra/cover.jpg", "/OEBPS/styles/main.css", "OEBPS/fonts/bare.woff"],
  ["blob:reader/1", "blob:reader/2", "blob:reader/3", "blob:reader/4", "blob:reader/5", "blob:reader/6"],
  ["/OEBPS/text/chapter1.xhtml", "/OEBPS/chapter2.xhtml", "/OEBPS/"]
);

test("the files of a book are known by their place in it, and its folders by its pages", () => {
  let index = held();
  assert.equal(index.files.size, 6);
  assert.equal(index.files.get("/OEBPS/fonts/body.ttf"), "blob:reader/1");
  // A place written without its leading stroke is the same place.
  assert.equal(index.files.get("/OEBPS/fonts/bare.woff"), "blob:reader/6");
  assert.deepEqual(index.folders, ["/OEBPS/text/", "/OEBPS/"]);
  // A name two files have leads to neither.
  assert.equal(index.names.get("cover.jpg"), null);
  assert.equal(index.names.get("body.ttf"), "/OEBPS/fonts/body.ttf");
});

test("a file the reader holds under no address of its own is not known", () => {
  let index = Files.index(["/a.ttf", "/b.ttf", "/c.ttf"], ["blob:reader/1", null, "https://elsewhere.example/c.ttf"], ["/"]);
  assert.deepEqual([...index.files.keys()], ["/a.ttf"]);
});

test("an address written in a page is read from the folders of the book", () => {
  let index = held();
  // From the page in the folder of the texts, and from the one beside the fonts.
  assert.equal(Files.find("../fonts/body.ttf", index), "blob:reader/1");
  assert.equal(Files.find("fonts/body.ttf", index), "blob:reader/1");
  assert.equal(Files.find("./fonts/body.ttf", index), "blob:reader/1");
  // From the root of the book.
  assert.equal(Files.find("/OEBPS/images/cover.jpg", index), "blob:reader/3");
  // Written with its spaces coded, and with what follows a file's name.
  assert.equal(Files.find("fonts/My%20Font.otf", index), "blob:reader/2");
  assert.equal(Files.find("fonts/body.ttf?v=2#iefix", index), "blob:reader/1");
  // As the page made it whole, from where the reader itself is.
  assert.equal(Files.find("resource://zotero/reader/fonts/body.ttf", index), "blob:reader/1");
});

test("a name only one file has is enough, where the folder cannot be told", () => {
  let index = held();
  assert.equal(Files.find("body.ttf", index), "blob:reader/1");
  assert.equal(Files.find("../../../../body.ttf", index), "blob:reader/1");
  assert.equal(Files.find("elsewhere/My%20Font.otf", index), "blob:reader/2");
  // Two files of that name: neither is taken for the other.
  assert.equal(Files.find("cover.jpg", index), null);
});

test("an address that leads out of the book, or nowhere, is left alone", () => {
  let index = held();
  for (let address of ["https://fonts.example/body.ttf", "http://fonts.example/body.ttf", "//fonts.example/body.ttf", "data:font/ttf;base64,AAEAAAA=",
    "blob:reader/1", "file:///fonts/body.ttf", "chrome://x/body.ttf", "missing.ttf", "fonts/", "", null, undefined]) {
    assert.equal(Files.find(address, index), null, String(address));
  }
});

test("the files of a typeface rule get the reader's addresses, whatever the way they are written", () => {
  let index = held();
  assert.equal(Files.mend('url("fonts/body.ttf")', index), 'url("blob:reader/1")');
  assert.equal(Files.mend("url('fonts/body.ttf')", index), 'url("blob:reader/1")');
  assert.equal(Files.mend("url(fonts/body.ttf)", index), 'url("blob:reader/1")');
  assert.equal(Files.mend("url( fonts/body.ttf )", index), 'url("blob:reader/1")');
  assert.equal(Files.mend('url("fonts/My\\ Font.otf")', index), 'url("blob:reader/2")');
  // What is not an address of the book stays: a typeface of the computer, what says the kind of file, a file elsewhere.
  assert.equal(
    Files.mend('local("Body"), url("fonts/body.ttf") format("truetype"), url("https://fonts.example/body.woff") format("woff")', index),
    'local("Body"), url("blob:reader/1") format("truetype"), url("https://fonts.example/body.woff") format("woff")'
  );
  // Of two files only one of which is in the book, that one is given.
  assert.equal(Files.mend('url("fonts/gone.woff2"), url("fonts/body.ttf")', index), 'url("fonts/gone.woff2"), url("blob:reader/1")');
});

test("a rule with nothing to mend is left out", () => {
  let index = held();
  for (let source of ['url("blob:reader/1")', 'url("data:font/ttf;base64,AAEAAAA=")', 'local("Georgia")', 'url("fonts/gone.woff2")', "", null]) {
    assert.equal(Files.mend(source, index), null, String(source));
  }
});

test("the typeface made for a rule says of itself what the rule said", () => {
  let index = held();
  let rule = { "font-family": '"Body Text"', src: 'url("fonts/body.ttf")', "font-style": "italic", "font-weight": "700", "unicode-range": "U+0-FF", "font-display": "swap" };
  let face = Files.face(name => rule[name] || "", index);
  assert.equal(face.family, '"Body Text"');
  assert.equal(face.source, 'url("blob:reader/1")');
  assert.deepEqual(face.descriptors, { style: "italic", weight: "700", unicodeRange: "U+0-FF", display: "swap" });
  // Two rules that say the same make one typeface; one that differs in a single point makes another.
  assert.equal(Files.face(name => ({ ...rule })[name] || "", index).key, face.key);
  assert.notEqual(Files.face(name => ({ ...rule, "font-style": "normal" })[name] || "", index).key, face.key);
  // No name, or no file of the book: nothing to make.
  assert.equal(Files.face(name => ({ ...rule, "font-family": "" })[name] || "", index), null);
  assert.equal(Files.face(name => ({ ...rule, src: 'url("https://fonts.example/a.ttf")' })[name] || "", index), null);
});

test("what a rule can say of a typeface is named as a page takes it", () => {
  for (let [key, name] of Files.DESCRIPTORS) {
    assert.match(key, /^[a-z][A-Za-z]+$/);
    assert.match(name, /^[a-z]+(-[a-z]+)+$/);
    assert.equal(name.replace(/^font-/, "").replace(/-([a-z])/g, (whole, letter) => letter.toUpperCase()), key);
  }
});
