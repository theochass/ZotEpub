#!/usr/bin/env python3
# SPDX-License-Identifier: AGPL-3.0-or-later
"""Write the small, made-up EPUB that the runtime checks read.

Only the Python standard library is used, and the same bytes come out each
time. The text is invented for the occasion.

    python3 tests/runtime/make_epub.py /path/to/book.epub
"""
import random, struct, sys, zipfile, zlib

TITLE = "Petit abécédaire des marées"
AUTHOR = "Auteur fictif"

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

ENTRIES = [
    "Amarre", "Balise", "Coefficient", "Digue", "Estran", "Flot", "Grève", "Houle", "Îlot", "Jusant",
    "Laisse de mer", "Marnage", "Noroît", "Onde", "Phare", "Quai", "Ressac", "Suroît", "Tangage", "Vase",
]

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

CONTAINER = """<?xml version="1.0" encoding="UTF-8"?>
<container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container">
  <rootfiles><rootfile full-path="OEBPS/content.opf" media-type="application/oebps-package+xml"/></rootfiles>
</container>
"""


def png(width, height):
    """A plain gradient, so that the book holds one picture."""
    rows = b""
    for y in range(height):
        row = b"\x00"
        for x in range(width):
            row += bytes((40 + 150 * x // width, 90 + 100 * y // height, 160))
        rows += row
    def chunk(kind, data):
        body = kind + data
        return struct.pack(">I", len(data)) + body + struct.pack(">I", zlib.crc32(body) & 0xFFFFFFFF)
    return (b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", struct.pack(">IIBBBBB", width, height, 8, 2, 0, 0, 0))
            + chunk(b"IDAT", zlib.compress(rows, 9)) + chunk(b"IEND", b""))


def page(title, body):
    return ("""<?xml version="1.0" encoding="UTF-8"?>
<html xmlns="http://www.w3.org/1999/xhtml" xml:lang="fr" lang="fr">
<head><title>%s</title><link rel="stylesheet" type="text/css" href="style.css"/></head>
<body>
%s
</body>
</html>
""" % (title, body))


def chapters():
    rng = random.Random(1912)
    def paragraph(least, most):
        return "<p>%s</p>" % " ".join(rng.choice(SENTENCES) for _ in range(rng.randint(least, most)))
    out = [("Avant-propos", "<h1>Avant-propos</h1>\n<p class=\"epigraph\">« La mer est un livre qu'on ne referme pas. »</p>\n"
            + "\n".join(paragraph(4, 8) for _ in range(9)) + "\n<img src=\"carte.png\" alt=\"Dégradé tenant lieu de carte\"/>\n"
            + "\n".join(paragraph(4, 8) for _ in range(4)))]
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


def build(target):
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
    nav = page("Sommaire", '<nav xmlns:epub="http://www.idpf.org/2007/ops" epub:type="toc"><h1>Sommaire</h1><ol>\n%s\n</ol></nav>'
               % "\n".join('<li><a href="%s">%s</a></li>' % (name, title) for name, (title, _) in zip(names, parts)))
    files = [("META-INF/container.xml", CONTAINER.encode()), ("OEBPS/content.opf", opf.encode()), ("OEBPS/nav.xhtml", nav.encode()),
             ("OEBPS/style.css", CSS.encode()), ("OEBPS/carte.png", png(900, 500))]
    files += [("OEBPS/" + name, page(title, body).encode()) for name, (title, body) in zip(names, parts)]
    with zipfile.ZipFile(target, "w") as archive:
        first = zipfile.ZipInfo("mimetype", (2026, 12, 24, 0, 0, 0))
        archive.writestr(first, b"application/epub+zip")  # stored, and first, as the format asks
        for name, data in files:
            info = zipfile.ZipInfo(name, (2026, 12, 24, 0, 0, 0))
            info.compress_type = zipfile.ZIP_DEFLATED
            info.external_attr = 0o644 << 16
            archive.writestr(info, data)


if __name__ == "__main__":
    build(sys.argv[1] if len(sys.argv) > 1 else "book.epub")
