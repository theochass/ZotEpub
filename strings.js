/* SPDX-License-Identifier: AGPL-3.0-or-later */
// The words of the interface, in the two languages it speaks.
//
// plugin.js takes the set whose name is the first two letters of Zotero's
// language, and English for any other. The two sets must have the same
// entries: a test compares them. Where words go with a choice or a typeface,
// they are filed under the name that choice has in layout.js, colours.js or
// fonts.js, so that a control finds its words by the value it stands for.
// {n}, {name} and {what} are filled in by plugin.js when the words are shown.
var EpubLayoutStrings = {
  en: {
    scope: "Settings for",
    scopes: { all: "All books", book: "This book" },
    scopeTips: {
      all: "The settings every book shares",
      book: "A typeface, a line spacing, an alignment, paragraphs and margins of its own for this book, kept with it. Going back to “All books” keeps them aside."
    },

    margins: "Margins",
    presets: { original: "Zotero", airy: "Airy", wide: "Wide" },
    presetTips: { original: "Zotero's own margins", airy: "Wider margins and shorter lines", wide: "Wide margins and short lines" },
    custom: "Custom",
    customTip: "The margins, the space between columns and the width of the lines, one by one",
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

    preset: "Preset",
    textPresets: { original: "Zotero", recommended: "Recommended", book: "Book" },
    textPresetTips: {
      original: "The text as Zotero shows it: its own typeface, line spacing, alignment, hyphenation and paragraphs, and no finishing touch",
      recommended: "Literata, a line spacing of 1.4, and fewer hyphens: what typographers advise for long reading on a screen",
      book: "The text set as in a printed book: Literata, justified, few hyphens, paragraphs indented with no space between them, a line spacing of 1.35, and the three finishing touches"
    },
    presetOwn: "For this book alone, a preset leaves hyphenation and the finishing touches as all books have them.",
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
    finish: "Finishing touches",
    finishChoices: { headings: "Headings", figures: "Figures", rhythm: "Rhythm" },
    finishTips: {
      headings: "The lines of a heading are given like lengths, with no word left alone on the last one, and no word of a heading is cut.",
      figures: "Old-style figures, which rise and fall like small letters and blend into the text, where the typeface has them. Tables keep figures that line up.",
      rhythm: "Spaces are a whole number of lines: one line between spaced paragraphs and around a quotation, a list, a table or a figure; two lines before a heading within the text, one after."
    },

    coloursLabel: "Colours",
    colours: { paper: "Paper", cream: "Cream", peach: "Peach", grey: "Grey", night: "Night", warmNight: "Warm night" },
    colourTips: {
      paper: "A warm off-white with text that is nearly black: less glare than pure white, as readability guides advise (British Dyslexia Association).",
      cream: "Black on cream: the pair read with the shortest fixations by readers with dyslexia in an eye-tracking study (Rello and Baeza-Yates, 2012).",
      peach: "Black on peach: the background read fastest, of ten colours, with or without dyslexia (Rello and Bigham, 2017; white was not tested).",
      grey: "A light grey with no tint: less light for those who find white too bright (the grey of Firefox's Reader View).",
      night: "A very dark grey and a light grey, not pure black and white, as the guides for dark themes advise (Material Design).",
      warmNight: "A dark theme in warm tones, for the evening (the colours of Gruvbox)."
    },
    colourContrast: "Contrast: {n} to 1.",
    coloursNote: "A click adds the pair to the themes of Zotero's reader and puts it to use for everything the reader shows, PDFs included. Zotero's own themes, just below, bring white back or remove a pair.",

    fixedLayout: "This book has a fixed layout: each page is drawn as its publisher composed it. Text, margin and colour settings do not apply to it.",
    fixedMended: {
      one: "ZotEpub gave it back one typeface that Zotero's reader could not find.",
      many: "ZotEpub gave it back {n} typefaces that Zotero's reader could not find."
    },

    // The way to the page of Zotero's settings, at the foot of the controls.
    more: "More settings…",
    moreTip: "Letter size, hyphenation, finishing touches and the typefaces of books: in Zotero's settings, for all books",
    // That page: what it says above its controls, and under each of them.
    pane: {
      intro: "These settings are the same for all books. Those one changes while reading (typeface, line spacing, alignment, paragraphs, margins and colours) are in the “Aa” panel of the reader.",
      sizeHelp: "“Even”: every typeface is drawn with small letters of the same height, so that choosing another does not change how large the text looks. “Natural”: each typeface keeps its own size. This has no effect until a typeface is chosen in the reader's panel.",
      hyphensHelp: "How words are cut at the end of a line. “Off”: not at all; this is Zotero's own setting. “Normal”: as Zotero does. “Limited”: no word shorter than six letters is cut, and at least three letters stay on each side of the cut.",
      repairTitle: "Typefaces of books",
      repair: "Give books back the typefaces that the reader does not find",
      repairHelp: "Some books declare their typefaces in each of their pages: Zotero's reader then does not find their files, and draws the text with a substitute. ZotEpub finds those files in the book and gives the typefaces back to the page. The EPUB file is not changed."
    },

    // For Zotero's log, not for the interface: what a reader lacks that the
    // plugin goes on without, a reader left alone after the same error came
    // again and again, themes that Zotero keeps in a form not known here,
    // and a Zotero that gives no way to its settings window.
    unsupported: "ZotEpub cannot work with this version of Zotero: its reader lacks {what}.",
    lacking: "ZotEpub: the reader of this version of Zotero lacks {what}. What depends on it is left out for this book.",
    leftAlone: "ZotEpub: the same error came {n} times from a reader. Its book is left as it is until it is opened again.",
    themesUnknown: "ZotEpub: Zotero's reader keeps its themes in a form that this version does not know. Nothing was added to them.",
    noPane: "ZotEpub: this version of Zotero lacks {what}. Letter size, hyphenation, finishing touches and the repair of typefaces can only be changed in Zotero's configuration editor.",
    noLink: "ZotEpub: this version of Zotero lacks {what}. The reader's popup has no link to the plugin's page of Zotero's settings; the page itself is there."
  },
  fr: {
    scope: "Réglages pour",
    scopes: { all: "Tous les livres", book: "Ce livre" },
    scopeTips: {
      all: "Les réglages communs à tous les livres",
      book: "Une police, un interligne, un alignement, des paragraphes et des marges propres à ce livre, gardés avec lui. Revenir à « Tous les livres » les met de côté."
    },

    margins: "Marges",
    presets: { original: "Zotero", airy: "Aéré", wide: "Large" },
    presetTips: { original: "Les marges d'origine de Zotero", airy: "Marges plus larges et lignes plus courtes", wide: "Grandes marges et lignes courtes" },
    custom: "Sur mesure",
    customTip: "Les marges, l'espace entre les colonnes et la largeur des lignes, une à une",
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

    preset: "Préréglage",
    textPresets: { original: "Zotero", recommended: "Conseillé", book: "Livre" },
    textPresetTips: {
      original: "Le texte tel que Zotero le présente : sa police, son interligne, son alignement, sa césure et ses paragraphes, sans aucune finition",
      recommended: "Literata, un interligne de 1,4 et des césures plus rares : ce que les typographes conseillent pour une lecture longue à l'écran",
      book: "Le texte composé comme dans un livre imprimé : Literata, justifié, césures rares, paragraphes en retrait et sans espace, interligne de 1,35, et les trois finitions"
    },
    presetOwn: "Pour ce livre seul, un préréglage laisse la césure et les finitions telles que tous les livres les ont.",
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
    finish: "Finitions",
    finishChoices: { headings: "Titres", figures: "Chiffres", rhythm: "Rythme" },
    finishTips: {
      headings: "Les lignes d'un titre ont des longueurs voisines, sans mot isolé sur la dernière, et aucun mot d'un titre n'est coupé.",
      figures: "Des chiffres elzéviriens, qui montent et descendent comme les minuscules et se fondent dans le texte, quand la police en possède. Les tableaux gardent des chiffres alignés.",
      rhythm: "Les espaces valent un nombre entier de lignes : une ligne entre deux paragraphes espacés et autour d'une citation, d'une liste, d'un tableau ou d'une figure ; deux lignes avant un titre dans le texte, une après."
    },

    coloursLabel: "Couleurs",
    colours: { paper: "Papier", cream: "Crème", peach: "Pêche", grey: "Gris", night: "Nuit", warmNight: "Nuit chaude" },
    colourTips: {
      paper: "Un blanc cassé chaud et un texte presque noir : moins éblouissant que le blanc pur, comme le conseillent les guides de lisibilité (British Dyslexia Association).",
      cream: "Noir sur crème : l'association lue avec les fixations les plus courtes par des lecteurs dyslexiques, dans une étude d'oculométrie (Rello et Baeza-Yates, 2012).",
      peach: "Noir sur pêche : le fond lu le plus vite, parmi dix couleurs, avec ou sans dyslexie (Rello et Bigham, 2017 ; le blanc n'était pas testé).",
      grey: "Un gris clair sans teinte : moins de lumière pour qui trouve le blanc trop vif (le gris du mode lecture de Firefox).",
      night: "Un gris très sombre et un gris clair, plutôt que le noir et le blanc purs, comme le conseillent les guides des thèmes sombres (Material Design).",
      warmNight: "Un thème sombre aux tons chauds, pour le soir (les couleurs de Gruvbox)."
    },
    colourContrast: "Contraste : {n} pour 1.",
    coloursNote: "Un clic ajoute l'association aux thèmes du lecteur de Zotero et l'applique à tout ce que le lecteur affiche, PDF compris. Les thèmes de Zotero, juste en dessous, permettent de revenir au blanc ou de retirer une association.",

    fixedLayout: "Ce livre est en mise en page fixe : chaque page est dessinée telle que son éditeur l'a composée. Les réglages de texte, de marges et de couleurs ne s'y appliquent pas.",
    fixedMended: {
      one: "ZotEpub lui a rendu une police que le lecteur de Zotero ne trouvait pas.",
      many: "ZotEpub lui a rendu {n} polices que le lecteur de Zotero ne trouvait pas."
    },

    more: "Autres réglages…",
    moreTip: "Taille des lettres, césure, finitions et polices des livres : dans les paramètres de Zotero, pour tous les livres",
    pane: {
      intro: "Ces réglages sont les mêmes pour tous les livres. Ceux qu'on change en lisant (police, interligne, alignement, paragraphes, marges et couleurs) se trouvent dans le panneau « Aa » du lecteur.",
      sizeHelp: "« Égalisée » : toutes les polices sont affichées avec la même hauteur de minuscules, pour que changer de police ne change pas la taille apparente du texte. « Naturelle » : chaque police garde sa taille propre. Sans effet tant qu'aucune police n'est choisie dans le panneau du lecteur.",
      hyphensHelp: "Coupure des mots en fin de ligne. « Sans » : aucune ; c'est le réglage de Zotero lui-même. « Normale » : celle de Zotero. « Limitée » : aucun mot de moins de six lettres n'est coupé, et il reste au moins trois lettres de chaque côté de la coupure.",
      repairTitle: "Polices des livres",
      repair: "Rendre aux livres les polices que le lecteur ne trouve pas",
      repairHelp: "Certains livres déclarent leurs polices dans chacune de leurs pages : le lecteur de Zotero ne retrouve alors pas leurs fichiers, et dessine le texte avec une police de remplacement. ZotEpub retrouve ces fichiers dans le livre et rend les polices à la page. Le fichier EPUB n'est pas modifié."
    },

    unsupported: "ZotEpub ne peut pas fonctionner avec cette version de Zotero : il manque à son lecteur {what}.",
    lacking: "ZotEpub : il manque au lecteur de cette version de Zotero {what}. Ce qui en dépend est laissé de côté pour ce livre.",
    leftAlone: "ZotEpub : la même erreur est revenue {n} fois dans un lecteur. Son livre est laissé tel quel jusqu'à sa prochaine ouverture.",
    themesUnknown: "ZotEpub : le lecteur de Zotero garde ses thèmes sous une forme que cette version ne connaît pas. Rien n'y a été ajouté.",
    noPane: "ZotEpub : il manque à cette version de Zotero {what}. La taille des lettres, la césure, les finitions et la réparation des polices ne peuvent être changées que dans l'éditeur de configuration de Zotero.",
    noLink: "ZotEpub : il manque à cette version de Zotero {what}. Le panneau du lecteur n'a pas de lien vers la page de l'extension dans les paramètres de Zotero ; la page elle-même existe."
  }
};

// Under Node, for the tests: in Zotero the object is found by its name.
if (typeof module !== "undefined") module.exports = EpubLayoutStrings;
