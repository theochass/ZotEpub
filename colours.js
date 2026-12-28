/* SPDX-License-Identifier: AGPL-3.0-or-later */
// Pairs of colours for a page and its text, offered beside the themes that
// Zotero's reader has of its own (white, Dark, Black, Snow and Sepia). Each
// is taken as it stands from a study, a guideline or a reader that publishes
// its colours, and all keep the contrast that the accessibility guidelines
// ask of text for the readers who need it most (WCAG 2.2, level AAA: 7 to 1).
// Chosen once, a pair becomes one of the reader's themes, as if added by hand.
// Nothing here touches Zotero, so that it can be tested alone.
var EpubLayoutColours = {
  // Where Zotero keeps the themes added to its reader, and what starts the
  // name ours are kept under: Zotero takes any name that starts with
  // "custom" for a theme of the user's own.
  SETTING: "readerCustomThemes",
  PREFIX: "custom-zotepub-",

  // The least contrast between a page and its text.
  MINIMUM: 7,

  PAIRS: Object.freeze([
    // An off-white, warm, with text nearly black: the "sepia" of Readium CSS.
    // It follows the British Dyslexia Association's style guide, "dark
    // coloured text on a light (not white) background".
    Object.freeze({ name: "paper", background: "#FAF4E8", foreground: "#121212" }),
    // Black on cream: the pair read with the shortest fixations by readers
    // with dyslexia, and the second shortest by the others, in an
    // eye-tracking study of eight pairs (Rello and Baeza-Yates, 2012).
    Object.freeze({ name: "cream", background: "#FAFAC8", foreground: "#000000" }),
    // Black on peach: the background read fastest, of ten, by readers with
    // and without dyslexia (Rello and Bigham, 2017). White was not among them.
    Object.freeze({ name: "peach", background: "#EDD1B0", foreground: "#000000" }),
    // A light grey with no tint, for whom white is too bright: the "gray"
    // of Firefox's Reader View.
    Object.freeze({ name: "grey", background: "#D7D7DB", foreground: "#15141A" }),
    // A very dark grey and a light grey, neither black nor white: what
    // Material Design sets for a dark theme (its surface, and white at 87 %).
    Object.freeze({ name: "night", background: "#121212", foreground: "#E0E0E0" }),
    // A dark theme in warm tones: the dark colours of Gruvbox.
    Object.freeze({ name: "warmNight", background: "#282828", foreground: "#EBDBB2" })
  ]),

  // How light a colour is, as the accessibility guidelines count it.
  luminance(colour) {
    let parts = [1, 3, 5].map(at => parseInt(String(colour).slice(at, at + 2), 16) / 255)
      .map(part => part <= 0.04045 ? part / 12.92 : ((part + 0.055) / 1.055) ** 2.4);
    return 0.2126 * parts[0] + 0.7152 * parts[1] + 0.0722 * parts[2];
  },

  // The contrast between two colours: from 1, the same colour, to 21, black and white.
  contrast(one, other) {
    let [light, dark] = [this.luminance(one), this.luminance(other)].sort((a, b) => b - a);
    return (light + 0.05) / (dark + 0.05);
  },

  // The name a pair is kept under among the reader's themes.
  id(name) {
    return this.PREFIX + String(name).replace(/[A-Z]/g, letter => "-" + letter.toLowerCase());
  },

  // The name of the pair that a theme of the reader is, if it is one of ours.
  named(id) {
    return this.PAIRS.find(pair => this.id(pair.name) === id)?.name ?? null;
  },

  // A pair as Zotero's reader keeps a theme.
  theme(pair, label) {
    return { id: this.id(pair.name), label: String(label), background: pair.background, foreground: pair.foreground };
  },

  // The themes to keep once this one is added, or null when one of its name
  // is there already: it is left as it is, were its colours changed since.
  added(stored, theme) {
    let themes = Array.isArray(stored) ? stored.filter(one => one && typeof one === "object") : [];
    if (themes.some(one => one.id === theme.id)) return null;
    return [...themes.map(one => ({ ...one })), theme];
  }
};

if (typeof module !== "undefined") module.exports = EpubLayoutColours;
