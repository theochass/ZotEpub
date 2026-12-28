// SPDX-License-Identifier: AGPL-3.0-or-later
const test = require("node:test");
const assert = require("node:assert/strict");
const Colours = require("../colours.js");
const Strings = require("../strings.js");

// The themes Zotero's reader has of its own, as its code gives them.
const ZOTERO = [["#FFFFFF", "#121212"], ["#2E3440", "#D8DEE9"], ["#000000", "#FFFFFF"], ["#ECEFF4", "#3B4252"], ["#F4ECD8", "#5B4636"]];

test("the contrast between two colours is counted as the accessibility guidelines count it", () => {
  assert.equal(Colours.contrast("#000000", "#FFFFFF"), 21);
  assert.equal(Colours.contrast("#FFFFFF", "#000000"), 21);
  assert.equal(Colours.contrast("#777777", "#777777"), 1);
  // The value the guidelines give as the least for text: grey #767676 on white.
  assert.ok(Math.abs(Colours.contrast("#767676", "#FFFFFF") - 4.54) < 0.01);
  // And the ones printed in the study the peach comes from.
  assert.ok(Math.abs(Colours.contrast("#EDD1B0", "#000000") - 14.35) < 0.01);
  assert.ok(Math.abs(Colours.contrast("#DBE1F1", "#000000") - 16.05) < 0.01);
});

test("every pair offered is written as a colour, and keeps the contrast asked for the readers who need it most", () => {
  assert.equal(Colours.MINIMUM, 7);
  for (let pair of Colours.PAIRS) {
    assert.match(pair.background, /^#[0-9A-F]{6}$/, pair.name);
    assert.match(pair.foreground, /^#[0-9A-F]{6}$/, pair.name);
    assert.ok(Colours.contrast(pair.background, pair.foreground) >= Colours.MINIMUM, pair.name);
  }
});

test("the pairs differ from one another and from Zotero's own themes", () => {
  let seen = ZOTERO.map(([background, foreground]) => background + foreground);
  for (let pair of Colours.PAIRS) {
    let key = pair.background + pair.foreground;
    assert.equal(seen.includes(key), false, pair.name);
    seen.push(key);
  }
  assert.equal(new Set(Colours.PAIRS.map(pair => pair.name)).size, Colours.PAIRS.length);
  assert.equal(new Set(Colours.PAIRS.map(pair => pair.background)).size, Colours.PAIRS.length);
});

test("there are pairs for the day and for the night, and no dark one is pure black with pure white", () => {
  let dark = Colours.PAIRS.filter(pair => Colours.luminance(pair.background) < Colours.luminance(pair.foreground));
  assert.ok(dark.length >= 2 && Colours.PAIRS.length - dark.length >= 3);
  for (let pair of dark) {
    assert.notEqual(pair.background, "#000000", pair.name);
    assert.notEqual(pair.foreground, "#FFFFFF", pair.name);
  }
});

test("a pair is kept under a name Zotero takes for a theme of the user's own, and is known again by it", () => {
  for (let pair of Colours.PAIRS) {
    let id = Colours.id(pair.name);
    assert.match(id, /^custom-zotepub-[a-z]+(-[a-z]+)*$/, pair.name);
    assert.equal(Colours.named(id), pair.name);
  }
  assert.equal(Colours.id("warmNight"), "custom-zotepub-warm-night");
  for (let id of ["", "dark", "sepia", "custom1", "custom-zotepub-", "custom-zotepub-unknown", "false"]) assert.equal(Colours.named(id), null, id);
});

test("a pair becomes a theme as Zotero's reader keeps them", () => {
  let theme = Colours.theme(Colours.PAIRS[0], "Papier");
  assert.deepEqual(theme, { id: "custom-zotepub-paper", label: "Papier", background: "#FAF4E8", foreground: "#121212" });
  // The reader takes a colour only as a hash and six figures.
  for (let pair of Colours.PAIRS) {
    let made = Colours.theme(pair, "x");
    assert.match(made.background, /^#[0-9a-fA-F]{6}$/);
    assert.match(made.foreground, /^#[0-9a-fA-F]{6}$/);
    assert.deepEqual(Object.keys(made), ["id", "label", "background", "foreground"]);
  }
});

test("adding a theme keeps those that were there, and leaves alone one already added", () => {
  let mine = { id: "custom1", label: "Mine", background: "#101010", foreground: "#F0F0F0", invertImages: true };
  let theme = Colours.theme(Colours.PAIRS[1], "Crème");
  let next = Colours.added([mine], theme);
  assert.deepEqual(next, [mine, theme]);
  // What was stored is not changed itself.
  assert.notEqual(next[0], mine);
  // Added once: a second time changes nothing, even if its colours were changed in between.
  assert.equal(Colours.added(next, theme), null);
  assert.equal(Colours.added([{ ...theme, background: "#FFFFFF" }], theme), null);
  // Zotero's reader fails on anything but a list: whatever was stored, a list comes out.
  for (let stored of [undefined, null, "", {}, 3]) assert.deepEqual(Colours.added(stored, theme), [theme]);
  assert.deepEqual(Colours.added([null, "x", mine], theme), [mine, theme]);
});

test("every pair has a name and a few words in both languages", () => {
  for (let language of ["en", "fr"]) {
    let text = Strings[language];
    for (let pair of Colours.PAIRS) {
      assert.ok(text.colours[pair.name], pair.name);
      assert.ok(text.colourTips[pair.name].length > 30, pair.name);
    }
    assert.deepEqual(Object.keys(text.colours), Colours.PAIRS.map(pair => pair.name));
    assert.match(text.colourContrast, /\{n\}/);
    assert.ok(text.coloursLabel && text.coloursNote && text.tabs.colours);
  }
});
