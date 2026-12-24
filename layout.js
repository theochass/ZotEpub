/* SPDX-License-Identifier: AGPL-3.0-or-later */
// What the layout settings are, and the style rules they become in the page
// of an EPUB. Nothing here touches Zotero, so that it can be tested alone.
var EpubLayout = {
  // The values Zotero's reader is built with. With exactly these, the plugin
  // adds nothing to the page.
  ORIGINAL: Object.freeze({ side: 40, block: 40, gap: 60, width: 0, paragraphs: "book" }),

  // [least, most, step]. Margins and the gap are in pixels. The width of a
  // line is in multiples of the text size, so that it follows the zoom; 0
  // leaves the width to Zotero.
  LIMITS: Object.freeze({
    side: Object.freeze([0, 400, 10]),
    block: Object.freeze([0, 200, 10]),
    gap: Object.freeze([20, 300, 10]),
    width: Object.freeze([20, 50, 2])
  }),

  PARAGRAPHS: Object.freeze(["book", "spaced", "indented"]),

  // Margins at one click. A preset leaves the paragraphs as they are.
  PRESETS: Object.freeze({
    original: Object.freeze({ side: 40, block: 40, gap: 60, width: 0 }),
    airy: Object.freeze({ side: 90, block: 60, gap: 90, width: 34 }),
    wide: Object.freeze({ side: 150, block: 80, gap: 120, width: 30 })
  }),

  // The one rule put inside the layer where the reader draws highlights. It
  // does nothing by itself: the cut it names exists only while the rules of
  // css() are in the page, and the book is read page by page.
  OVERLAY_CSS: ".annotation-container { clip-path: var(--zel-clip, none); }",

  // Letters and spaces that fit in a line one text size wide, on average, in
  // the reader's default typeface. Measured on French prose; a guide, no more.
  CHARACTERS_PER_UNIT: 2.2,

  // Settings that can be trusted, whatever was stored or typed.
  normalize(raw) {
    let source = raw && typeof raw === "object" ? raw : {};
    let number = (key) => {
      let [least, most, step] = this.LIMITS[key];
      let value = Number(source[key]);
      if (!Number.isFinite(value)) return this.ORIGINAL[key];
      if (key === "width" && value <= 0) return 0;
      return Math.min(most, Math.max(least, Math.round(value / step) * step));
    };
    return {
      side: number("side"),
      block: number("block"),
      gap: number("gap"),
      width: number("width"),
      paragraphs: this.PARAGRAPHS.includes(source.paragraphs) ? source.paragraphs : this.ORIGINAL.paragraphs
    };
  },

  isOriginal(settings) {
    return Object.keys(this.ORIGINAL).every(key => settings[key] === this.ORIGINAL[key]);
  },

  // The name of the preset whose margins these are, if any.
  presetOf(settings) {
    for (let [name, preset] of Object.entries(this.PRESETS)) {
      if (Object.keys(preset).every(key => settings[key] === preset[key])) return name;
    }
    return null;
  },

  // About how many characters a line of that width holds.
  characters(width) {
    return Math.round(width * this.CHARACTERS_PER_UNIT / 5) * 5;
  },

  // The rules for these settings: empty for Zotero's own values, so that the
  // reader is then left exactly as it is.
  css(raw) {
    let settings = this.normalize(raw);
    if (this.isOriginal(settings)) return "";
    let paged = ":root:root:root body.flow-mode-paginated:not(.fixed-layout)";
    let scrolled = ":root:root:root body.flow-mode-scrolled:not(.fixed-layout)";
    let text = "body:not(.fixed-layout) replaced-body";
    let rules = [
      // A margin never takes more than a share of the window, so that some
      // text is left in a small one. Whole pixels throughout: the reader
      // turns pages by the width it measures, and a fraction lost at each
      // page would add up.
      `:root {
  --zel-side: round(down, min(${settings.side}px, 25vw), 1px);
  --zel-block: round(down, min(${settings.block}px, 25vh), 1px);
  --zel-gap: round(down, min(${settings.gap}px, 15vw), 1px);${settings.width ? `\n  --zel-max: ${settings.width}rem;` : ""}
}`,
      // The width Zotero's own setting gives a single column.
      `:root[data-page-width=narrow] { --zel-page: 650px; }
:root[data-page-width=normal] { --zel-page: 800px; }
:root[data-page-width=full] { --zel-page: 100000px; }`,
      // Zotero hides the neighbouring pages by keeping the gap between columns
      // wider than the margin. Here either can be the wider one, so the text
      // is cut at the edge of the page instead. For the cut to be the page's
      // and not the window's, the window must have its own.
      //
      // Highlights are drawn on a layer of their own, out of reach of these
      // rules: --zel-clip is the cut that OVERLAY_CSS gives that layer. It
      // starts only where a neighbouring page could show, so that what Zotero
      // draws in the margin beside the text stays.
      `:root:root:has(> body.flow-mode-paginated:not(.fixed-layout)) { overflow: hidden !important; }`,
      `${paged} {
  --block-margin: var(--zel-block) !important;
  --zel-inline: var(--zel-side);
  --zel-between: 9999px;
  --zel-cut: max(0px, var(--zel-inline) - var(--zel-between) + 4px);
  --zel-clip: rect(0px calc(100vw - var(--zel-cut)) 100vh var(--zel-cut));
  margin-inline: var(--zel-inline) !important;
  overflow: clip !important;
}`,
      // A page narrower than the room left by the margins is centred: the
      // margins grow to meet it.
      `${paged}:has(> .sections.spread-mode-none) {
  --zel-inline: round(up, max(var(--zel-side), calc((100vw - var(--zel-max, var(--zel-page, 800px))) / 2)), 1px);
}`,
      `${paged}:has(> .sections.spread-mode-odd) {
  --zel-inline: round(up, max(var(--zel-side), calc((100vw - 2 * var(--zel-max, 100000px) - var(--zel-gap)) / 2)), 1px);
  --zel-between: var(--zel-gap);
}`,
      `${paged} > .sections.spread-mode-none {
  max-width: none;
  max-inline-size: none;
  column-gap: 9999px;
  column-width: calc(100vw - 2 * var(--zel-inline));
  --media-max-width: calc(100vw - 2 * var(--zel-inline));
}`,
      `${paged} > .sections.spread-mode-odd {
  max-width: none;
  max-inline-size: none;
  column-gap: var(--zel-gap);
  column-width: auto;
  column-count: 2;
  --media-max-width: calc((100vw - 2 * var(--zel-inline) - var(--zel-gap)) / 2);
}`,
      `${scrolled} > .sections { margin-inline: var(--zel-side); }`,
      `${scrolled} replaced-body :is(img, svg, audio, video) { max-inline-size: min(100vw - 2 * var(--zel-side), 100%) !important; }`
    ];
    if (settings.width) {
      rules.push(`${scrolled} > .sections > .section-container { max-inline-size: round(down, var(--zel-max), 1px); }`);
    }
    if (settings.paragraphs === "spaced") {
      rules.push(`${text} :is(p, [role=paragraph]) { margin-block: 0 0.75em !important; text-indent: 0 !important; }`);
    }
    else if (settings.paragraphs === "indented") {
      rules.push(`${text} :is(p, [role=paragraph]) { margin-block: 0 !important; text-indent: 1.3em !important; }`);
      rules.push(`${text} :is(h1, h2, h3, h4, h5, h6, [role=heading], hr, blockquote, figure) + :is(p, [role=paragraph]) { text-indent: 0 !important; }`);
    }
    return `@media screen {\n${rules.join("\n")}\n}\n`;
  }
};

if (typeof module !== "undefined") module.exports = EpubLayout;
