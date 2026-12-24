/* SPDX-License-Identifier: AGPL-3.0-or-later */
// The words of the interface, in the two languages it speaks.
var EpubLayoutStrings = {
  en: {
    title: "Margins",
    presets: { original: "Zotero", airy: "Airy", wide: "Wide" },
    presetTips: { original: "Zotero's own margins", airy: "Wider margins and shorter lines", wide: "Wide margins and short lines" },
    side: "Side margins",
    block: "Top and bottom margins",
    gap: "Space between columns",
    width: "Maximum line width",
    paragraphs: "Paragraphs",
    paragraphChoices: { book: "Book", spaced: "Spaced", indented: "Indented" },
    paragraphTips: { book: "As the book sets them", spaced: "A space between paragraphs, no indent", indented: "An indent at the start of each paragraph, no space" },
    pixels: "{n} px",
    characters: "≈ {n} char.",
    auto: "Auto",
    onlyPaged: "Used when the book is read page by page",
    onlyColumns: "Used when the book is shown in two columns",
    unsupported: "EPUB Layout cannot work with this version of Zotero: its reader lacks {what}."
  },
  fr: {
    title: "Marges",
    presets: { original: "Zotero", airy: "Aéré", wide: "Large" },
    presetTips: { original: "Les marges d'origine de Zotero", airy: "Marges plus larges et lignes plus courtes", wide: "Grandes marges et lignes courtes" },
    side: "Marges latérales",
    block: "Marges haut et bas",
    gap: "Espace entre les colonnes",
    width: "Largeur maximale des lignes",
    paragraphs: "Paragraphes",
    paragraphChoices: { book: "Du livre", spaced: "Espacés", indented: "En retrait" },
    paragraphTips: { book: "Tels que le livre les a prévus", spaced: "Un espace entre les paragraphes, sans retrait", indented: "Un retrait au début de chaque paragraphe, sans espace" },
    pixels: "{n} px",
    characters: "≈ {n} car.",
    auto: "Auto",
    onlyPaged: "Sert quand le livre est lu page par page",
    onlyColumns: "Sert quand le livre est affiché sur deux colonnes",
    unsupported: "EPUB Layout ne peut pas fonctionner avec cette version de Zotero : il manque à son lecteur {what}."
  }
};

if (typeof module !== "undefined") module.exports = EpubLayoutStrings;
