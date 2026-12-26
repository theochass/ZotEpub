/* SPDX-License-Identifier: AGPL-3.0-or-later */
// The words of the interface, in the two languages it speaks.
var EpubLayoutStrings = {
  en: {
    tabs: { text: "Text", margins: "Margins" },
    tabsLabel: "ZotEpub settings",
    scope: "Settings for",
    scopes: { all: "All books", book: "This book" },
    scopeTips: {
      all: "The settings every book shares",
      book: "Settings of its own for this book, kept with it. Going back to “All books” keeps them aside."
    },

    presetsLabel: "Presets",
    presets: { original: "Zotero", airy: "Airy", wide: "Wide" },
    presetTips: { original: "Zotero's own margins", airy: "Wider margins and shorter lines", wide: "Wide margins and short lines" },
    side: "Side margins",
    block: "Top and bottom margins",
    gap: "Space between columns",
    width: "Maximum line width",
    widthTip: "Typographers advise 45 to 75 characters a line",
    pixels: "{n} px",
    characters: "≈ {n} char.",
    auto: "Auto",
    onlyPaged: "Used when the book is read page by page",
    onlyColumns: "Used when the book is shown in two columns",

    textPresets: { original: "Zotero", recommended: "Recommended" },
    textPresetTips: {
      original: "Zotero's own typeface, line spacing, alignment and hyphenation",
      recommended: "Literata, a line spacing of 1.4, and fewer hyphens: what typographers advise for long reading on a screen"
    },
    font: "Typeface",
    fontDefault: "Default",
    fontDefaultTip: "The book's typeface, or the one chosen in Zotero's settings",
    fontSearch: "Search typefaces",
    fontKinds: { serif: "Included · with serifs", sans: "Included · without serifs", legible: "Included · easier to make out" },
    fontComputer: "On this computer",
    fontFound: "Typefaces found",
    fontNone: "No typeface has this name",
    fontNotes: {
      "literata": "Drawn for e-books; the typeface of Google Play Books",
      "source-serif-4": "Plain and even; its drawing adapts to the size of the text",
      "merriweather": "Drawn for reading on screens: sturdy, with large lowercase letters",
      "libre-baskerville": "A Baskerville redrawn for running text on screens",
      "crimson-pro": "A present-day old-style face, made for book-length texts",
      "eb-garamond": "The Garamond of 1592: light and classical, best read a little larger",
      "bitter": "A slab serif drawn for screens and e-readers",
      "source-sans-3": "Without serifs: open, calm letterforms",
      "atkinson-hyperlegible-next": "By the Braille Institute for readers with low vision: letters that cannot be mistaken for one another",
      "luciole": "Drawn in France for readers with low vision, and tested with them",
      "lexend": "Wide and openly spaced, meant to ease visual crowding; it has no italic"
    },
    fontFailed: "“{name}” could not be loaded: the text keeps its own typeface. Choosing it again tries once more.",
    fontAbsent: "“{name}” is not installed on this computer.",
    fontCopy: "The copy of “{name}” installed on this computer is used: the plugin's own could not be loaded.",
    size: "Letter size",
    sizeChoices: { even: "Even", natural: "Natural" },
    sizeTips: {
      even: "Every typeface is drawn with small letters of the same height: choosing another does not change how large the text looks",
      natural: "Each typeface keeps its own size: some look smaller than others"
    },
    sizeNoFont: "Used once a typeface is chosen",
    leading: "Line spacing",
    leadingTip: "In multiples of the text size. Typographers advise 1.2 to 1.5 for running text.",
    leadingZotero: "Zotero",
    leadingReset: "Use Zotero's line spacing",
    align: "Alignment",
    alignChoices: { book: "Book", start: "Left", justify: "Justified" },
    alignTips: {
      book: "As the book sets it; Zotero justifies the text when the book says nothing",
      start: "Lines of uneven length, with even spaces between words",
      justify: "Lines of the same length; best with hyphenation"
    },
    hyphens: "Hyphenation",
    hyphenChoices: { none: "Off", normal: "Normal", limited: "Limited" },
    hyphenTips: {
      none: "No word is cut at the end of a line. This is Zotero's own setting.",
      normal: "Words are cut as Zotero does",
      limited: "Words shorter than six letters are not cut, nor any word within three letters of its start or end"
    },
    paragraphs: "Paragraphs",
    paragraphChoices: { book: "Book", spaced: "Spaced", indented: "Indented" },
    paragraphTips: { book: "As the book sets them", spaced: "A space between paragraphs, no indent", indented: "An indent at the start of each paragraph, no space" },

    unsupported: "ZotEpub cannot work with this version of Zotero: its reader lacks {what}."
  },
  fr: {
    tabs: { text: "Texte", margins: "Marges" },
    tabsLabel: "Réglages de ZotEpub",
    scope: "Réglages pour",
    scopes: { all: "Tous les livres", book: "Ce livre" },
    scopeTips: {
      all: "Les réglages communs à tous les livres",
      book: "Des réglages propres à ce livre, gardés avec lui. Revenir à « Tous les livres » les met de côté."
    },

    presetsLabel: "Préréglages",
    presets: { original: "Zotero", airy: "Aéré", wide: "Large" },
    presetTips: { original: "Les marges d'origine de Zotero", airy: "Marges plus larges et lignes plus courtes", wide: "Grandes marges et lignes courtes" },
    side: "Marges latérales",
    block: "Marges haut et bas",
    gap: "Espace entre les colonnes",
    width: "Largeur maximale des lignes",
    widthTip: "Les typographes conseillent 45 à 75 caractères par ligne",
    pixels: "{n} px",
    characters: "≈ {n} car.",
    auto: "Auto",
    onlyPaged: "Sert quand le livre est lu page par page",
    onlyColumns: "Sert quand le livre est affiché sur deux colonnes",

    textPresets: { original: "Zotero", recommended: "Conseillé" },
    textPresetTips: {
      original: "La police, l'interligne, l'alignement et la césure d'origine de Zotero",
      recommended: "Literata, un interligne de 1,4 et des césures plus rares : ce que les typographes conseillent pour une lecture longue à l'écran"
    },
    font: "Police",
    fontDefault: "Par défaut",
    fontDefaultTip: "La police du livre, ou celle choisie dans les réglages de Zotero",
    fontSearch: "Chercher une police",
    fontKinds: { serif: "Fournies · avec empattements", sans: "Fournies · sans empattements", legible: "Fournies · lisibilité renforcée" },
    fontComputer: "Sur cet ordinateur",
    fontFound: "Polices trouvées",
    fontNone: "Aucune police ne porte ce nom",
    fontNotes: {
      "literata": "Dessinée pour les livres numériques ; la police de Google Play Livres",
      "source-serif-4": "Sobre et régulière ; son dessin s'adapte à la taille du texte",
      "merriweather": "Dessinée pour la lecture à l'écran : robuste, avec de grandes minuscules",
      "libre-baskerville": "Un Baskerville redessiné pour le texte courant à l'écran",
      "crimson-pro": "Une garalde d'aujourd'hui, faite pour les textes longs",
      "eb-garamond": "Le Garamond de 1592 : clair et classique, à lire un peu plus gros",
      "bitter": "Une égyptienne, aux empattements carrés, dessinée pour les écrans et les liseuses",
      "source-sans-3": "Sans empattements : des lettres ouvertes et calmes",
      "atkinson-hyperlegible-next": "Du Braille Institute, pour les lecteurs malvoyants : des lettres qu'on ne confond pas entre elles",
      "luciole": "Conçue en France pour les lecteurs malvoyants, et testée avec eux",
      "lexend": "Large et très espacée, pour limiter l'encombrement visuel ; elle n'a pas d'italique"
    },
    fontFailed: "« {name} » n'a pas pu être chargée : le texte garde sa police. La choisir à nouveau relance un essai.",
    fontAbsent: "« {name} » n'est pas installée sur cet ordinateur.",
    fontCopy: "La copie de « {name} » installée sur cet ordinateur est utilisée : celle de l'extension n'a pas pu être chargée.",
    size: "Taille des lettres",
    sizeChoices: { even: "Égalisée", natural: "Naturelle" },
    sizeTips: {
      even: "Toutes les polices sont affichées avec la même hauteur de minuscules : changer de police ne change pas la taille apparente du texte",
      natural: "Chaque police garde sa taille propre : certaines paraissent plus petites que d'autres"
    },
    sizeNoFont: "Sert dès qu'une police est choisie",
    leading: "Interligne",
    leadingTip: "En multiples de la taille du texte. Les typographes conseillent 1,2 à 1,5 pour le texte courant.",
    leadingZotero: "Zotero",
    leadingReset: "Reprendre l'interligne de Zotero",
    align: "Alignement",
    alignChoices: { book: "Du livre", start: "À gauche", justify: "Justifié" },
    alignTips: {
      book: "Tel que le livre le prévoit ; Zotero justifie le texte quand le livre ne dit rien",
      start: "Lignes de longueur inégale, espaces réguliers entre les mots",
      justify: "Lignes de même longueur ; à employer avec la césure"
    },
    hyphens: "Césure",
    hyphenChoices: { none: "Sans", normal: "Normale", limited: "Limitée" },
    hyphenTips: {
      none: "Aucun mot n'est coupé en fin de ligne. C'est le réglage de Zotero lui-même.",
      normal: "Les mots sont coupés comme Zotero le fait",
      limited: "Les mots de moins de six lettres ne sont pas coupés, et aucun mot à moins de trois lettres de son début ou de sa fin"
    },
    paragraphs: "Paragraphes",
    paragraphChoices: { book: "Du livre", spaced: "Espacés", indented: "En retrait" },
    paragraphTips: { book: "Tels que le livre les a prévus", spaced: "Un espace entre les paragraphes, sans retrait", indented: "Un retrait au début de chaque paragraphe, sans espace" },

    unsupported: "ZotEpub ne peut pas fonctionner avec cette version de Zotero : il manque à son lecteur {what}."
  }
};

if (typeof module !== "undefined") module.exports = EpubLayoutStrings;
