#!/usr/bin/env python3
# SPDX-License-Identifier: AGPL-3.0-or-later
"""Write the small, made-up EPUBs that the runtime checks read.

Only the Python standard library is used, and the same bytes come out each
time. The text is invented for the occasion.

    python3 tests/runtime/make_epub.py /path/to/book.epub
    python3 tests/runtime/make_epub.py --fixed /path/to/fixed.epub
    python3 tests/runtime/make_epub.py --inline /path/to/inline.epub

The first is a book whose text flows. The two others declare their typefaces
in the pages themselves, where Zotero's reader does not find them: one is
laid out page by page, each line at its place, as a publisher's tool makes
them from a printed book; the other flows. Their typeface is one of those the
plugin comes with (Bitter, under the SIL Open Font License), copied as it is.

The runner (run.py) writes the three books in its temporary folder before it
starts Zotero, and the checks and their helpers (lib.js) find them in the
library by the titles given here: a title changed here must be changed there
too.
"""
import os, random, struct, sys, zipfile, zlib

# The folder of the typeface that the two other books hold, in the plugin's own.
FONTS = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))), "fonts", "bitter")

# The first book as Zotero's library names it; the checks look for this title.
TITLE = "Petit abécédaire des marées"
AUTHOR = "Auteur fictif"

# What every paragraph is drawn from. The sentences are in French so that the
# reader has words to cut at the end of a line, by the rules of a language
# that the pages declare.
SENTENCES = [
    "La marée ne se presse jamais, et c'est pour cela qu'elle arrive toujours à l'heure.",
    "On reconnaît un port à l'odeur de ses cordages bien avant d'en voir les quais.",
    "Le gardien du phare tenait un registre où chaque nuit n'occupait qu'une ligne.",
    "Entre deux coefficients, la grève se couvre de flaques où le ciel vient se ranger.",
    "Les anciens disaient que l'estran appartient à celui qui sait attendre.",
    "Un atlas ne sert à rien tant qu'on n'a pas décidé de se perdre dedans.",
    "À l'étale, tout semble suspendu, jusqu'au cri des goélands.",
    "La brume efface d'abord les clochers, puis les certitudes.",
    "Il faut une vie entière pour apprendre à lire une carte marine, et une seule tempête pour l'oublier.",
    "Les bibliothèques de bord sont petites, mais on y relit davantage qu'ailleurs.",
    "Chaque écluse est une leçon de patience donnée par l'eau elle-même.",
    "Le vent d'ouest apporte des nouvelles que personne n'a demandées.",
    "On mesure la marée en mètres et l'attente en cafés.",
    "Le sable garde la trace des pas juste assez longtemps pour qu'on se retourne.",
    "Dans le carnet du capitaine, les jours sans vent étaient notés d'un simple trait.",
    "La houle a ceci de commun avec la mémoire qu'elle revient sans prévenir.",
    "Un phare n'éclaire pas la mer, il indique seulement où elle finit.",
    "Les pêcheurs à pied connaissent des chemins que la carte ignore.",
    "À marée basse, le port ressemble à une chambre dont on aurait retiré les meubles.",
    "Rien ne vieillit plus vite qu'un annuaire des marées, sinon peut-être un horaire de train.",
    "Le courant ne discute pas, il emporte.",
    "On dit du marnage qu'il respire, et l'on n'a pas tort.",
    "Les balises ont des noms que seuls les enfants du pays prononcent correctement.",
    "Le soir, la digue devient un promenoir où chacun vient vérifier l'horizon.",
]

# The headings of the middle chapters, five to a chapter.
ENTRIES = [
    "Amarre", "Balise", "Coefficient", "Digue", "Estran", "Flot", "Grève", "Houle", "Îlot", "Jusant",
    "Laisse de mer", "Marnage", "Noroît", "Onde", "Phare", "Quai", "Ressac", "Suroît", "Tangage", "Vase",
]

# The one stylesheet of the first book. Each rule is there for a check: text
# that the book centres or sets to the right, with a class of its own or by
# inheriting it, and that the plugin must leave so; typefaces asked for by
# name, which a chosen typeface replaces or not; a paragraph that forbids
# cutting words; blocks that are paragraphs without being named so.
CSS = """body { font-family: serif; }
h1 { font-size: 1.6em; text-align: center; margin: 2em 0 1.5em; }
h2 { font-size: 1.25em; margin: 1.8em 0 0.8em; text-transform: uppercase; }
p { margin: 0; text-indent: 0; text-align: justify; hyphens: auto; }
p.epigraph { text-align: center; font-style: italic; margin: 1em 0 2em; }
img { display: block; margin: 1.5em auto; }
p.ornament { text-align: center; margin: 1em 0; }
div.encadre { text-align: center; margin: 1em 0; }
div.encadre p { text-align: inherit; }
p.signature { text-align: right; font-style: italic; margin-top: 1em; }
h2.affiche { font-family: "Courier New", monospace; }
pre { font-family: monospace; margin: 1em 0; }
td p { text-align: left; }
p.nocut { hyphens: none !important; }
div.para { margin: 0; text-indent: 1.2em; text-align: justify; }
div.strophe { margin: 1em 0 1em 2em; }
div.vers { margin: 0; }
div.centre { text-align: center; margin: 1em 0; }
span.lettrine { font-family: "Times New Roman", serif; }
div.depeche { font-family: "Courier New", monospace; margin: 1em 0; }
"""

# The file every EPUB starts from: it says where the description of the book is.
CONTAINER = """<?xml version="1.0" encoding="UTF-8"?>
<container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container">
  <rootfiles><rootfile full-path="OEBPS/content.opf" media-type="application/oebps-package+xml"/></rootfiles>
</container>
"""


def png(width, height):
    """A plain gradient, so that the book holds one picture.

    Returns the bytes of a PNG file of that many pixels, written by hand:
    nothing but the standard library is needed for it.
    """
    # The pixels row by row, three bytes each, every row after a byte that
    # says it is not filtered.
    rows = b""
    for y in range(height):
        row = b"\x00"
        for x in range(width):
            row += bytes((40 + 150 * x // width, 90 + 100 * y // height, 160))
        rows += row
    # One piece of the file: its length, its kind and data, and their checksum.
    def chunk(kind, data):
        body = kind + data
        return struct.pack(">I", len(data)) + body + struct.pack(">I", zlib.crc32(body) & 0xFFFFFFFF)
    return (b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", struct.pack(">IIBBBBB", width, height, 8, 2, 0, 0, 0))
            + chunk(b"IDAT", zlib.compress(rows, 9)) + chunk(b"IEND", b""))


def page(title, body):
    """A page of the first book: the body given, under the book's stylesheet."""
    return ("""<?xml version="1.0" encoding="UTF-8"?>
<html xmlns="http://www.w3.org/1999/xhtml" xml:lang="fr" lang="fr">
<head><title>%s</title><link rel="stylesheet" type="text/css" href="style.css"/></head>
<body>
%s
</body>
</html>
""" % (title, body))


def chapters():
    """The chapters of the first book, as a list of (title, body of the page).

    The checks name some of them by their place and by what they hold: an
    order or a text changed here may have to be changed in the checks.
    """
    # Chance with a fixed start: the same text comes out each time.
    rng = random.Random(1912)
    # A paragraph of so many sentences, between least and most.
    def paragraph(least, most):
        return "<p>%s</p>" % " ".join(rng.choice(SENTENCES) for _ in range(rng.randint(least, most)))
    # A foreword: an epigraph that the book centres, plain paragraphs, and the picture.
    out = [("Avant-propos", "<h1>Avant-propos</h1>\n<p class=\"epigraph\">« La mer est un livre qu'on ne referme pas. »</p>\n"
            + "\n".join(paragraph(4, 8) for _ in range(9)) + "\n<img src=\"carte.png\" alt=\"Dégradé tenant lieu de carte\"/>\n"
            + "\n".join(paragraph(4, 8) for _ in range(4)))]
    # Four chapters of plain text under headings, enough of it to fill many screens.
    for start in range(0, len(ENTRIES), 5):
        group = ENTRIES[start:start + 5]
        body = "<h1>%s – %s</h1>\n" % (group[0], group[-1])
        for entry in group:
            body += "<h2>%s</h2>\n" % entry + "\n".join(paragraph(2, 7) for _ in range(rng.randint(2, 5))) + "\n"
        out.append(("%s – %s" % (group[0], group[-1]), body))
    # What a book can hold besides plain paragraphs: text that is centred or
    # set to the right, emphasis, a heading in a typeface of its own, code,
    # and a table.
    out.append(("Annexe", "<h1>Annexe</h1>\n<p class=\"ornament\">* * *</p>\n"
                + "<p>On lira ces pages <em>à marée basse</em>, quand <strong>rien ne presse</strong> et que le vent tombe. "
                + " ".join(SENTENCES[:4]) + "</p>\n"
                + "<div class=\"encadre\"><p>Avis aux navigateurs : la balise du large a changé de couleur.</p></div>\n"
                + "<h2 class=\"affiche\">Carnet de bord</h2>\n"
                + "<pre><code>cap 270 — vitesse 6 nœuds — vent d'ouest</code></pre>\n"
                + "<table><tr><td><p>Pleine mer</p></td><td><p>06 h 12</p></td></tr></table>\n"
                + "<p>" + " ".join(SENTENCES[4:9]) + "</p>\n"
                + "<p class=\"nocut\">" + " ".join(SENTENCES[9:13]) + "</p>\n"
                + "<p class=\"signature\">— Le gardien du phare</p>"))
    # A book as some are made: its paragraphs are plain blocks, not
    # paragraphs by name; it holds verse, one block to a line, and text that
    # asks for a typeface the old way.
    def block(least, most):
        return "<div class=\"para\">%s</div>" % " ".join(rng.choice(SENTENCES) for _ in range(rng.randint(least, most)))
    out.append(("Journal", "<h1>Journal</h1>\n"
                + "<div class=\"para\"><span class=\"lettrine\">L</span>e journal du bord commence ici. " + " ".join(SENTENCES[13:18]) + "</div>\n"
                + "<div class=\"para\">— Rien à signaler, dit le second.</div>\n"
                + "\n".join(block(4, 7) for _ in range(5)) + "\n"
                + "<div class=\"strophe\"><div class=\"vers\">La mer monte,</div><div class=\"vers\">la mer descend,</div>"
                + "<div class=\"vers\">et le phare compte.</div></div>\n"
                + "<div class=\"centre\">* * *</div>\n"
                + "<div class=\"para\"><font face=\"Georgia\">" + " ".join(SENTENCES[18:21]) + "</font> " + " ".join(SENTENCES[21:24]) + "</div>\n"
                + "<div class=\"depeche\">ARRIVONS MARDI <span class=\"heure\">06 H 12</span> STOP PLEINE MER STOP</div>\n"
                + "\n".join(block(4, 7) for _ in range(6))))
    return out


def pack(target, files):
    """Write an EPUB at the path target, from a list of (name in the book, bytes).

    Every file is given the same fixed time, and the order is the one of the
    list: nothing in the archive depends on when or where it is written.
    """
    with zipfile.ZipFile(target, "w") as archive:
        first = zipfile.ZipInfo("mimetype", (2026, 12, 24, 0, 0, 0))
        archive.writestr(first, b"application/epub+zip")  # stored, and first, as the format asks
        for name, data in files:
            info = zipfile.ZipInfo(name, (2026, 12, 24, 0, 0, 0))
            info.compress_type = zipfile.ZIP_DEFLATED
            info.external_attr = 0o644 << 16
            archive.writestr(info, data)


def typefaces():
    """The two files both of the other books hold, under names that say nothing.

    Returns them as (name in the book, bytes): the upright and the italic of
    the same typeface. The names tell the plugin nothing about the typeface,
    as in the books that a tool makes: it has to go by what the pages declare.
    """
    out = []
    for name, source in (("t1.ttf", "Bitter-Roman.ttf"), ("t2.ttf", "Bitter-Italic.ttf")):
        with open(os.path.join(FONTS, source), "rb") as handle:
            out.append(("OEBPS/fonts/" + name, handle.read()))
    return out


def package(identifier, title, layout, names, folder):
    """The description of one of the two other books: what it holds, and in what order.

    identifier: the book's own number. layout: lines added to what is said of
    the book, where a book laid out page by page says so; empty otherwise.
    names: the files of its pages, in the order of reading. folder: where
    they are, beside this description.
    """
    manifest ="\n".join('    <item id="c%d" href="%s/%s" media-type="application/xhtml+xml"/>' % (i, folder, name) for i, name in enumerate(names))
    spine = "\n".join('    <itemref idref="c%d"/>' % i for i in range(len(names)))
    return """<?xml version="1.0" encoding="UTF-8"?>
<package xmlns="http://www.idpf.org/2007/opf" version="3.0" unique-identifier="id" prefix="rendition: http://www.idpf.org/vocab/rendition/#">
  <metadata xmlns:dc="http://purl.org/dc/elements/1.1/">
    <dc:identifier id="id">urn:uuid:%s</dc:identifier>
    <dc:title>%s</dc:title>
    <dc:creator>%s</dc:creator>
    <dc:language>fr</dc:language>
    <meta property="dcterms:modified">2026-12-28T00:00:00Z</meta>%s
  </metadata>
  <manifest>
    <item id="nav" href="nav.xhtml" media-type="application/xhtml+xml" properties="nav"/>
    <item id="t1" href="fonts/t1.ttf" media-type="font/ttf"/>
    <item id="t2" href="fonts/t2.ttf" media-type="font/ttf"/>
%s
  </manifest>
  <spine>
%s
  </spine>
</package>
""" % (identifier, title, AUTHOR, layout, manifest, spine)


def contents(names, folder, label):
    """The table of contents of one of the two other books: one entry for each page, "label 1", "label 2"…"""
    return ("""<?xml version="1.0" encoding="UTF-8"?>
<html xmlns="http://www.w3.org/1999/xhtml" xml:lang="fr" lang="fr">
<head><title>Sommaire</title></head>
<body>
<nav xmlns:epub="http://www.idpf.org/2007/ops" epub:type="toc"><h1>Sommaire</h1><ol>
%s
</ol></nav>
</body>
</html>
""" % "\n".join('<li><a href="%s/%s">%s %d</a></li>' % (folder, name, label, i + 1) for i, name in enumerate(names)))


# The book laid out page by page, as Zotero's library names it.
FIXED_TITLE = "Affiches du port"

# As the tools that turn a printed book into an EPUB write a page: its
# typefaces declared in the page, under names of the tool's own, and each
# line at a place given in pixels. The third typeface names a file that the
# book does not hold.
FIXED_STYLE = """@font-face {font-family:"zt1"; src:url(../fonts/t1.ttf)}
@font-face {font-family:"zt2"; src:url("../fonts/t2.ttf"); font-style:italic}
@font-face {font-family:"zt3"; src:url(../fonts/absent.ttf)}
body {margin:0; width:600px; height:800px; position:relative}
.li {position:absolute; left:60px; width:480px; white-space:nowrap; font-size:%dpx; line-height:1}
.r {font-family:"zt1", monospace}
.i {font-family:"zt2", monospace; font-style:italic}
.g {font-family:"zt3", monospace}
"""


def build_fixed(target):
    """Write the book laid out page by page: three pages of twelve short lines.

    Most lines are in the upright typeface, some in the italic, and the last
    of each page asks for the typeface whose file the book does not hold.
    """
    rng = random.Random(1947)
    names = ["p%d.xhtml" % (index + 1) for index in range(3)]
    # The book says of itself that its pages are laid out, and shown one at a time.
    files = [("META-INF/container.xml", CONTAINER.encode()),
             ("OEBPS/content.opf", package("5d0c9b7a-3e2f-4a61-8c1d-2f7e6a9b1947", FIXED_TITLE,
                                           '\n    <meta property="rendition:layout">pre-paginated</meta>\n    <meta property="rendition:spread">none</meta>',
                                           names, "pages").encode()),
             ("OEBPS/nav.xhtml", contents(names, "pages", "Affiche").encode())] + typefaces()
    for index, name in enumerate(names):
        lines = []
        for row in range(12):
            words = rng.choice(SENTENCES).split()[:5]
            kind = "g" if row == 11 else "i" if row % 4 == 3 else "r"
            lines.append('<div class="li %s" style="top:%dpx">%s</div>' % (kind, 80 + 50 * row, " ".join(words)))
        # Every page has a sheet of its own: the size of its letters is its own.
        body = """<?xml version="1.0" encoding="UTF-8"?>
<html xmlns="http://www.w3.org/1999/xhtml" xml:lang="fr" lang="fr">
<head><title>Affiche %d</title><meta name="viewport" content="width=600, height=800"/>
<style type="text/css">
%s</style></head>
<body>
%s
</body>
</html>
""" % (index + 1, FIXED_STYLE % (20 + index), "\n".join(lines))
        files.append(("OEBPS/pages/" + name, body.encode()))
    pack(target, files)


# The book whose text flows and whose pages declare their typeface, as
# Zotero's library names it.
INLINE_TITLE = "Carnet des vents"


def build_inline(target):
    """Write the book whose text flows under a typeface declared in each page.

    Two pages; the typeface is declared under one name, upright and italic,
    by addresses that climb out of the folder of the pages.
    """
    rng = random.Random(1953)
    names = ["vent-%d.xhtml" % (index + 1) for index in range(2)]
    files = [("META-INF/container.xml", CONTAINER.encode()),
             ("OEBPS/content.opf", package("8a1e4d2c-6b3f-4c75-9d0e-1a2b3c4d1953", INLINE_TITLE, "", names, "text").encode()),
             ("OEBPS/nav.xhtml", contents(names, "text", "Vent").encode())] + typefaces()
    for index, name in enumerate(names):
        paragraphs = "\n".join("<p>%s</p>" % " ".join(rng.choice(SENTENCES) for _ in range(rng.randint(4, 8))) for _ in range(14))
        body = """<?xml version="1.0" encoding="UTF-8"?>
<html xmlns="http://www.w3.org/1999/xhtml" xml:lang="fr" lang="fr">
<head><title>Vent %d</title>
<style type="text/css">
@font-face { font-family: "Carnet"; src: url("../fonts/t1.ttf"); }
@font-face { font-family: "Carnet"; src: url("../fonts/t2.ttf"); font-style: italic; }
body { font-family: "Carnet", monospace; }
h1 { font-size: 1.5em; margin: 1em 0; }
p { margin: 0 0 0.6em; }
</style></head>
<body>
<h1>Vent %d</h1>
<p><em>Noté au jour le jour, sans rien corriger.</em></p>
%s
</body>
</html>
""" % (index + 1, index + 1, paragraphs)
        files.append(("OEBPS/text/" + name, body.encode()))
    pack(target, files)


def build(target):
    """Write the first book: chapters of flowing text, one stylesheet, one picture."""
    parts = chapters()
    names = ["chapitre-%02d.xhtml" % (index + 1) for index in range(len(parts))]
    manifest = "\n".join('    <item id="c%d" href="%s" media-type="application/xhtml+xml"/>' % (i, name) for i, name in enumerate(names))
    spine = "\n".join('    <itemref idref="c%d"/>' % i for i in range(len(names)))
    opf = """<?xml version="1.0" encoding="UTF-8"?>
<package xmlns="http://www.idpf.org/2007/opf" version="3.0" unique-identifier="id">
  <metadata xmlns:dc="http://purl.org/dc/elements/1.1/">
    <dc:identifier id="id">urn:uuid:0f6a3c2e-5b1d-4c7e-9a41-7d2e8b5c1912</dc:identifier>
    <dc:title>%s</dc:title>
    <dc:creator>%s</dc:creator>
    <dc:language>fr</dc:language>
    <meta property="dcterms:modified">2026-12-24T00:00:00Z</meta>
  </metadata>
  <manifest>
    <item id="nav" href="nav.xhtml" media-type="application/xhtml+xml" properties="nav"/>
    <item id="css" href="style.css" media-type="text/css"/>
    <item id="carte" href="carte.png" media-type="image/png"/>
%s
  </manifest>
  <spine>
%s
  </spine>
</package>
""" % (TITLE, AUTHOR, manifest, spine)
    # The table of contents, one entry for each chapter, by its title.
    nav = page("Sommaire", '<nav xmlns:epub="http://www.idpf.org/2007/ops" epub:type="toc"><h1>Sommaire</h1><ol>\n%s\n</ol></nav>'
               % "\n".join('<li><a href="%s">%s</a></li>' % (name, title) for name, (title, _) in zip(names, parts)))
    files = [("META-INF/container.xml", CONTAINER.encode()), ("OEBPS/content.opf", opf.encode()), ("OEBPS/nav.xhtml", nav.encode()),
             ("OEBPS/style.css", CSS.encode()), ("OEBPS/carte.png", png(900, 500))]
    files += [("OEBPS/" + name, page(title, body).encode()) for name, (title, body) in zip(names, parts)]
    pack(target, files)


# Which book to write, and where: next to where the command is run when no
# path is given.
if __name__ == "__main__":
    arguments = sys.argv[1:]
    if arguments[:1] == ["--fixed"]:
        build_fixed(arguments[1] if len(arguments) > 1 else "fixed.epub")
    elif arguments[:1] == ["--inline"]:
        build_inline(arguments[1] if len(arguments) > 1 else "inline.epub")
    else:
        build(arguments[0] if arguments else "book.epub")
