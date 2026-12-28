<img src="icons/icon.svg" width="96" height="96" align="right" alt="Logo de ZotEpub : un paragraphe qui s'ouvre sur une lettrine">

# ZotEpub

*Anciennement « EPUB Layout » : seul le nom change. L'extension se met à jour d'elle-même, et les réglages sont conservés.*

Extension pour Zotero 10 qui ajoute au lecteur d'EPUB des réglages de typographie et de mise en page : police, interligne, alignement, césure, paragraphes, marges, espace entre les colonnes et largeur des lignes.

Le lecteur de Zotero affiche les EPUB avec des marges fixes de 40 pixels, un interligne très ouvert et, sur un grand écran, des lignes très longues. Cette extension rend ces valeurs réglables dans le panneau « Aa » du lecteur, et propose onze polices choisies pour la lecture à l'écran. Les réglages valent pour tous les livres, ou pour un seul.

| Mise en page de Zotero | Avec ZotEpub |
| --- | --- |
| ![Un livre sur deux colonnes dans le lecteur de Zotero : le texte va presque d'un bord à l'autre de la fenêtre](docs/images/avant.png) | ![Le même livre en Literata, avec un interligne plus serré, des marges larges, des lignes plus courtes et des paragraphes en retrait](docs/images/apres.png) |

À droite : préréglages « Conseillé » (texte) et « Large » (marges), paragraphes « En retrait ». Les captures montrent un livre fictif, dans un profil Zotero de test.

## Installation

Il faut Zotero 10.

1. Télécharger le fichier `.xpi` de la dernière version depuis la page [Releases](https://github.com/theochass/ZotEpub/releases) du dépôt, ou le construire : `python3 scripts/build.py` l'écrit dans `dist/`.
2. Dans Zotero : **Outils → Extensions**, roue dentée, **Install Plugin From File…**, puis choisir le fichier.

Tant qu'aucun réglage n'est modifié, l'extension ne change rien au lecteur.

**Mises à jour.** L'extension indique à Zotero où trouver la dernière version publiée sur GitHub : Zotero propose ensuite les nouvelles versions de lui-même, comme pour ses autres extensions.

**Installer une nouvelle version à la main.** Installer le nouveau fichier par-dessus l'ancien, sans cliquer **Remove** avant. Dans Zotero 10.0.11, retirer une extension puis l'installer de nouveau dans la même fenêtre des extensions la fait disparaître au redémarrage suivant : le retrait reste en attente, et Zotero l'applique à la version qui vient d'être installée. Après un **Remove**, cliquer **Undo** ou fermer la fenêtre des extensions avant d'installer.

## Utilisation

Ouvrir un EPUB, puis le bouton « Aa » de la barre du lecteur. Les nouveaux réglages se trouvent sous ceux de Zotero pour le texte, dans deux onglets : **Texte** et **Marges**.

| Onglet Texte | Liste des polices | Suite de la liste | Onglet Marges |
| --- | --- | --- | --- |
| ![Le panneau « Aa » avec l'onglet Texte : préréglages, police, interligne, alignement, césure et paragraphes](docs/images/reglages-texte.png) | ![Le même panneau avec la liste des polices ouverte : un champ de recherche, puis les polices fournies avec empattements, chacune écrite dans son propre dessin](docs/images/reglages-polices.png) | ![La suite de la liste : les polices fournies sans empattements et à lisibilité renforcée, puis des polices trouvées sur l'ordinateur](docs/images/reglages-polices-2.png) | ![Le panneau « Aa » avec l'onglet Marges : préréglages et quatre curseurs](docs/images/reglages-marges.png) |

Le livre suit chaque réglage pendant qu'on le change, sans perdre la page en cours. Les réglages valent dans les onglets, les fenêtres de lecture séparées et les deux moitiés d'une vue scindée. Ils sont conservés d'une session à l'autre.

### Pour tous les livres, ou pour celui-ci

En haut des réglages, **Réglages pour** dit à qui ils s'appliquent :

- **Tous les livres** : les réglages communs, ceux de tout livre qui n'a pas les siens.
- **Ce livre** : le livre ouvert reçoit ses propres réglages, qui partent de ceux qu'il avait. Ce qu'on change ensuite ne vaut que pour lui, et lui reste attaché d'une session à l'autre.

Revenir à « Tous les livres » ne perd rien : les réglages du livre sont mis de côté, et retrouvés en choisissant de nouveau « Ce livre ».

| Un livre avec ses propres réglages | Le même panneau en thème sombre |
| --- | --- |
| ![Le panneau « Aa » : « Ce livre » est choisi, et la police de ce livre est Luciole](docs/images/reglages-ce-livre.png) | ![Le lecteur en thème sombre, un livre affiché en Luciole avec ses propres réglages](docs/images/sombre.png) |

### Onglet Texte

| Réglage | Effet | Valeurs |
| --- | --- | --- |
| Préréglages | « Conseillé » choisit Literata, un interligne de 1,40 et la césure limitée. « Zotero » rend la police, l'interligne, l'alignement et la césure à Zotero. | Zotero, Conseillé |
| Police | Police du texte courant. La liste propose les onze polices fournies, classées par genre, puis des polices de lecture trouvées sur l'ordinateur. Le champ de recherche donne accès à toutes les polices installées. Une infobulle dit en une ligne à quoi sert chaque police fournie. | Par défaut, ou une police |
| Taille des lettres | « Égalisée » : toutes les polices sont affichées avec la même hauteur de minuscules, pour que changer de police ne change pas la taille apparente du texte. « Naturelle » : chaque police garde sa taille propre. | Égalisée, Naturelle |
| Interligne | Distance entre les lignes, en multiples de la taille du texte. La flèche à droite du curseur rend l'interligne à Zotero. | 1,00 à 2,00 |
| Alignement | Tel que le livre le prévoit, aligné à gauche avec des espaces réguliers, ou justifié. | Du livre, À gauche, Justifié |
| Césure | Coupure des mots en fin de ligne : aucune, celle de Zotero, ou plus rare. | Sans, Normale, Limitée |
| Paragraphes | Tels que le livre les a prévus, séparés par un espace, ou marqués par un retrait. | Du livre, Espacés, En retrait |

### Onglet Marges

| Réglage | Effet | Valeurs |
| --- | --- | --- |
| Préréglages | Règle d'un clic les quatre curseurs. « Zotero » rétablit les marges d'origine. | Zotero, Aéré, Large |
| Marges latérales | Espace à gauche et à droite du texte. | 0 à 400 px |
| Marges haut et bas | Espace au-dessus et au-dessous du texte, en lecture page par page. | 0 à 200 px |
| Espace entre les colonnes | Espace entre les deux colonnes, quand le livre est affiché sur deux colonnes. | 20 à 300 px |
| Largeur maximale des lignes | Limite la longueur des lignes ; la page est alors centrée. À fond à droite, « Auto » : pas de limite. | environ 45 à 110 caractères, ou Auto |

Un curseur grisé n'a pas d'effet dans le mode de lecture actuel.

## Polices fournies

Onze familles sont livrées avec l'extension : le résultat est le même sur tous les ordinateurs, sans rien installer ni télécharger. Elles ont été retenues parce que des logiciels de lecture, des typographes ou leurs propres dessinateurs les destinent à la lecture suivie à l'écran.

| Police | Pourquoi elle est proposée | Le même passage, interligne 1,40, taille égalisée |
| --- | --- | --- |
| **Literata**<br>TypeTogether, pour Google | Dessinée pour les livres numériques : c'est la police de Google Play Livres. Elle figure dans les polices libres que recommande Readium. | ![Un paragraphe composé en Literata](docs/images/police-literata.png) |
| **Source Serif 4**<br>Frank Grießhammer, pour Adobe | Sobre et régulière. L'une des rares polices libres que cite Matthew Butterick. | ![Le même paragraphe en Source Serif 4](docs/images/police-source-serif-4.png) |
| **Merriweather**<br>Eben Sorkin | Dessinée pour être « agréable à lire à l'écran » : robuste, avec de grandes minuscules. Readium juge son rendu sous Windows « excellent ». | ![Le même paragraphe en Merriweather](docs/images/police-merriweather.png) |
| **Libre Baskerville**<br>Pablo Impallari et Rodrigo Fuenzalida | Un Baskerville redessiné pour le texte courant à l'écran : minuscules plus hautes, contraste adouci. Large : elle demande des lignes un peu plus longues. | ![Le même paragraphe en Libre Baskerville](docs/images/police-libre-baskerville.png) |
| **Crimson Pro**<br>Jacques Le Bailly | Une garalde d'aujourd'hui, que ses auteurs destinent aux textes de la longueur d'un livre. Petite de nature : la taille égalisée la remet à la hauteur des autres. | ![Le même paragraphe en Crimson Pro](docs/images/police-crimson-pro.png) |
| **EB Garamond**<br>Georg Duffner et Octavio Pardo | Le romain de Garamont et l'italique de Granjon, d'après un spécimen de 1592. Claire et fine, petite de nature : de préférence sur un écran net. | ![Le même paragraphe en EB Garamond](docs/images/police-eb-garamond.png) |
| **Bitter**<br>Sol Matas | Une égyptienne, aux empattements carrés, conçue pour lire confortablement sur ordinateur et sur liseuse. Readium juge son rendu sous Windows « bon ». | ![Le même paragraphe en Bitter](docs/images/police-bitter.png) |
| **Source Sans 3**<br>Paul D. Hunt, pour Adobe | Sans empattements, aux lettres ouvertes. Recommandée par Readium sous son ancien nom, Source Sans Pro. | ![Le même paragraphe en Source Sans 3](docs/images/police-source-sans-3.png) |
| **Atkinson Hyperlegible Next**<br>Braille Institute | Conçue pour les lecteurs malvoyants : les lettres qui se ressemblent y sont bien distinctes. Citée par Readium parmi les polices d'accessibilité. | ![Le même paragraphe en Atkinson Hyperlegible Next](docs/images/police-atkinson-hyperlegible-next.png) |
| **Luciole**<br>Laurent Bourcellier et Jonathan Fabreguettes, avec le CTRDV | Conçue en France pour les lecteurs malvoyants, et testée avec eux. Citée par Readium parmi les polices d'accessibilité. | ![Le même paragraphe en Luciole](docs/images/police-luciole.png) |
| **Lexend**<br>Bonnie Shaver-Troup et Thomas Jockin | Large et très espacée, pour limiter l'encombrement visuel. Citée par Google Fonts parmi les polices conçues pour être plus faciles à lire ; les preuves de son effet viennent surtout de ses auteurs. Elle n'a pas d'italique. | ![Le même paragraphe en Lexend](docs/images/police-lexend.png) |
| *Police par défaut de Zotero, pour comparaison* | | ![Le même paragraphe dans la police par défaut de Zotero](docs/images/police-zotero.png) |

Dans la liste, elles sont rangées en trois genres : avec empattements, sans empattements, lisibilité renforcée.

Sources : [polices libres recommandées par Readium](https://readium.org/css/docs/CSS10-libre_fonts.html), avec ses notes de rendu ; [polices libres citées par Matthew Butterick](https://practicaltypography.com/free-fonts.html) ; [Literata](https://en.wikipedia.org/wiki/Literata) ; [Atkinson Hyperlegible](https://www.brailleinstitute.org/freefont/) ; [Luciole](https://www.luciole-vision.com/) ; [Lexend](https://design.google/library/lexend-readability) et [l'accessibilité en typographie](https://fonts.google.com/knowledge/readability_and_accessibility/introducing_accessibility_in_typography) chez Google ; les présentations de [Merriweather](https://github.com/google/fonts/blob/main/ofl/merriweather/DESCRIPTION.en_us.html), [Libre Baskerville](https://github.com/google/fonts/blob/main/ofl/librebaskerville/DESCRIPTION.en_us.html), [Crimson Pro](https://github.com/google/fonts/blob/main/ofl/crimsonpro/DESCRIPTION.en_us.html), [EB Garamond](https://github.com/google/fonts/blob/main/ofl/ebgaramond/DESCRIPTION.en_us.html) et [Bitter](https://github.com/google/fonts/blob/main/ofl/bitter/DESCRIPTION.en_us.html) par leurs dessinateurs.

Ces polices sont distribuées dans les fichiers publiés par leurs auteurs, sans modification : dix sous la licence SIL Open Font License 1.1, et Luciole sous la licence Creative Commons Attribution 4.0 (© Laurent Bourcellier & Jonathan Fabreguettes). Leur provenance, leurs versions et leurs licences sont décrites dans [fonts/README.md](fonts/README.md).

### Taille des lettres

À taille de texte égale, les polices n'ont pas des lettres de même hauteur : un Garamond a des minuscules d'un cinquième plus petites que Literata. Avec « Égalisée », le réglage par défaut, chaque police choisie est affichée de façon que ses minuscules aient la même hauteur. On choisit alors une police pour son dessin, et la taille avec le zoom du lecteur. L'interligne, compté sur la taille du texte, ne change pas.

| EB Garamond, taille naturelle | EB Garamond, taille égalisée |
| --- | --- |
| ![Un paragraphe en EB Garamond à sa taille propre : les lettres sont petites](docs/images/taille-naturelle.png) | ![Le même paragraphe, les lettres agrandies à la hauteur commune](docs/images/taille-egalisee.png) |

### Polices de l'ordinateur

L'extension n'installe rien sur l'ordinateur. Sous les polices fournies, la liste propose celles des polices suivantes qui y sont déjà installées :

- **avec empattements** : Bookerly, IBM Plex Serif, Charis, Vollkorn, Newsreader, Lora, Spectral, Alegreya, Faustina, PT Serif, Charter, Iowan Old Style, Athelas, Palatino, Georgia et quelques autres ;
- **sans empattements** : IBM Plex Sans, Fira Sans, Libre Franklin, Inter, Lato, Seravek, Avenir Next, Verdana et quelques autres ;
- **lisibilité renforcée** : Atkinson Hyperlegible, Andika, OpenDyslexic, Accessible DfA, iA Writer Duospace.

Toute autre police installée se trouve par le champ de recherche. La liste des polices installées est lue sur l'ordinateur et n'en sort pas.

Deux polices souvent conseillées ne sont pas fournies, mais la liste les propose quand elles sont installées :

- **Charter**, le premier choix de Matthew Butterick parmi les polices gratuites, est livrée avec macOS : sur un Mac, la liste la propose d'office.
- **OpenDyslexic** : les études contrôlées n'ont pas mesuré de gain de vitesse ni d'exactitude de lecture (par exemple Wery et Diliberto, *Annals of Dyslexia*, 2017), et les fichiers disponibles sont des versions de développement (0.95 et 0.99).

### Si une police ne s'affiche pas

L'extension vérifie que la page du livre dessine bien le texte avec la police choisie. Si ce n'est pas le cas :

1. elle essaie une seconde façon de donner la police à la page, puis recommence jusqu'à trois fois ;
2. si une copie de la même police est installée sur l'ordinateur, c'est elle qui sert, et un message gris le signale sous le nom de la police ;
3. sinon, le texte garde la police de Zotero, les autres réglages restent appliqués, et un message orange s'affiche sous le nom de la police.

![Le panneau « Aa » avec, sous le nom de la police, le message : « Literata » n'a pas pu être chargée : le texte garde sa police. La choisir à nouveau relance un essai.](docs/images/reglages-avertissement.png)

Choisir de nouveau la police relance un essai. La cause est donnée par l'infobulle du message, et inscrite dans la console d'erreurs de Zotero (menu Outils, Développeur) sous le nom « ZotEpub ». La capture ci-dessus vient d'une panne provoquée exprès dans un Zotero de test.

## Ce que conseillent les typographes

Les réglages et les préréglages suivent des repères classiques, tirés notamment de Robert Bringhurst (*The Elements of Typographic Style*) et de Matthew Butterick (*Practical Typography*).

| Repère | Dans l'extension |
| --- | --- |
| **Longueur des lignes** : 45 à 75 caractères, 66 étant souvent cité comme idéal. | « Largeur maximale des lignes » ; les préréglages Aéré et Large donnent environ 75 et 65 caractères. |
| **Interligne** : 120 à 145 % de la taille du texte. Celui de Zotero vaut environ 160 % avec sa police par défaut. | « Interligne » ; le préréglage Conseillé le fixe à 1,40. |
| **Paragraphes** : un retrait ou un espace, jamais les deux, et pas de retrait après un titre. | « Espacés » ou « En retrait ». |
| **Texte justifié** : seulement avec la césure, sinon les espaces entre les mots se creusent. | « Justifié » autorise la césure du texte courant, sauf si elle est coupée dans Zotero. |
| **Césure** : laisser au moins deux lettres en fin de ligne et en reporter au moins trois ; ne pas couper les mots courts. | « Limitée » : aucun mot de moins de six lettres n'est coupé, et il reste au moins trois lettres de chaque côté de la coupure. |
| **Police** : dessinée pour le texte courant, avec un vrai italique. | Les onze polices fournies ; toutes ont un vrai italique, sauf Lexend. |
| **Taille** : se juge à la hauteur des minuscules, pas au nombre de points. | « Taille des lettres : Égalisée ». |

## Précisions

- **Police.** Elle s'applique au texte courant, y compris à une lettrine ou à un passage auxquels le livre donne une autre police. Un titre auquel le livre donne sa propre police la garde. Le code reste en chasse fixe, comme tout passage que le livre compose ainsi (dépêche, listing).
- **Alignement.** Ce que le livre centre ou aligne à droite (épigraphes, signatures, ornements) n'est pas touché, ni les tableaux et les figures.
- **Césure.** « Sans » est le réglage de césure de Zotero lui-même, que le bouton modifie : il vaut pour tous les livres, même depuis un livre qui a ses propres réglages, et aussi quand l'extension est désactivée. Les mots sont coupés selon la langue déclarée par le livre.
- **Réglages de Zotero remplacés.** Tant qu'un interligne est choisi ici, le curseur « Hauteur de ligne » de Zotero n'a plus d'effet ; tant qu'une police est choisie ici, l'interrupteur « Utiliser la police d'origine » non plus. Ils sont alors estompés dans le panneau.
- **Largeur des lignes.** Elle est comptée en multiples de la taille du texte : elle suit donc le zoom du lecteur. Le nombre de caractères affiché est une estimation, mesurée sur de la prose française avec la police par défaut.
- **Une colonne.** Sans largeur maximale, la page garde la « Largeur de page » réglée dans Zotero. Avec une largeur maximale, celle-ci la remplace.
- **Petites fenêtres.** Une marge latérale ne dépasse jamais un quart de la largeur de la fenêtre, ni l'espace entre colonnes 15 %, pour qu'il reste du texte.
- **Paragraphes.** Certains livres ne balisent pas leurs paragraphes comme tels (`<p>`), mais comme de simples blocs. L'extension repère ces blocs de prose, chapitre par chapitre, pour leur appliquer l'alignement, la césure et le choix des paragraphes. Les ensembles de lignes courtes (vers, entrées d'une table des matières) ne sont pas pris pour des paragraphes.
- **Thèmes.** Les réglages s'affichent dans le thème clair comme dans le thème sombre.

## Limites

- Seuls les EPUB sont concernés : ni les PDF, ni les captures de pages web.
- Les livres à mise en page fixe et ceux écrits verticalement gardent la mise en page de Zotero. Ce cas n'a pas été essayé, faute de livre de ce type.
- Les réglages ne sont pas synchronisés entre ordinateurs. Ceux qui sont propres à un livre sont gardés pour 300 livres au plus : au-delà, les plus anciennement modifiés sont oubliés.
- Les polices fournies couvrent l'alphabet latin ; six couvrent aussi le cyrillique et quatre le grec ([détail](fonts/README.md)). Les autres écritures s'affichent dans une police de l'ordinateur.
- Huit des onze polices n'ont pas l'espace fine insécable du français (devant « ; », « ? » ou « ! ») : elle est alors dessinée par une police de l'ordinateur, avec sa largeur d'espace fine. Source Serif 4, Merriweather et Source Sans 3 l'ont.
- Lexend n'a pas d'italique : un passage en italique y est affiché en romain incliné.
- La césure « Limitée » règle le nombre de lettres autour d'une coupure, pas le nombre de lignes coupées de suite : le lecteur de Zotero ne le permet pas.
- Le repérage des paragraphes codés comme de simples blocs repose sur leur longueur : un chapitre fait uniquement de lignes très courtes n'est pas modifié. Un paragraphe `<p>` centré reçoit lui aussi le retrait.
- La taille égalisée s'applique à tout le texte du livre, y compris aux titres et au code qui gardent leur propre police : leur taille peut donc changer un peu. Elle est arrondie au pixel.
- Avec ses polices, le fichier de l'extension pèse environ 3,8 Mo.
- L'extension s'appuie sur des éléments internes du lecteur de Zotero, qu'une mise à jour de Zotero peut changer. Dans ce cas, le lecteur retrouve simplement sa mise en page d'origine.
- Elle a été essayée avec Zotero 10.0.11 sous macOS uniquement, sur un livre fictif et sur un roman du domaine public. L'impression n'a pas été essayée.

## Fonctionnement

L'extension ajoute une feuille de style à la page de chaque EPUB ouvert, et la met à jour par le mécanisme que le lecteur utilise lui-même pour changer de mise en page sans perdre la position de lecture. Avec les valeurs d'origine, cette feuille de style est retirée.

Les polices fournies sont lues dans le fichier de l'extension et données directement à la page du livre : aucune requête ne sort de l'ordinateur. L'extension demande ensuite au moteur d'affichage quelle police dessine réellement le texte, pour ne pas annoncer une police qui n'est pas à l'écran.

À l'arrivée de chaque chapitre, elle repère ce que le livre centre ou aligne à droite, les blocs qu'il utilise comme paragraphes et ce qu'il compose en chasse fixe, afin de traiter chacun comme il convient.

Zotero masque les pages voisines en gardant l'espace entre colonnes plus large que la marge. Pour que la marge puisse être la plus large, le texte et les surlignages sont découpés au bord de la page.

| Fichier | Rôle |
| --- | --- |
| `layout.js` | Les réglages, leurs limites et les règles de style qu'ils produisent. Sans dépendance à Zotero. |
| `fonts.js` | Les polices fournies, les polices de lecture cherchées sur l'ordinateur et la recherche dans la liste. Sans dépendance à Zotero. |
| `fonts/` | Les fichiers des onze polices fournies, avec leurs licences. |
| `icons/` | Le logo : le dessin (`icon.svg`) et les deux tailles que Zotero affiche dans la liste des extensions. |
| `books.js` | Les réglages propres à un livre et la façon dont ils sont gardés. Sans dépendance à Zotero. |
| `plugin.js` | Application des règles aux livres ouverts et réglages dans le panneau « Aa ». |
| `strings.js` | Textes de l'interface, en français et en anglais selon la langue de Zotero. |
| `prefs.js` | Valeurs par défaut : celles de Zotero. |

## Tests

```sh
node --test tests/*.test.cjs      # règles de mise en page et polices, sans Zotero
python3 tests/runtime/run.py      # contrôles dans un vrai Zotero
```

Le second lance Zotero sans fenêtre, sur un profil et une bibliothèque temporaires créés pour l'occasion et supprimés ensuite : votre bibliothèque n'est ni lue ni modifiée, et aucune requête ne sort de l'ordinateur. Il y ouvre un petit livre fictif, écrit par `tests/runtime/make_epub.py`. Options : `--locale en-US`, `--zotero /chemin/vers/zotero`, `--keep`.

## Licence

Le code est sous licence [AGPL-3.0-or-later](LICENSE). Les polices du dossier `fonts/` gardent chacune la leur, dont le texte ou la référence se trouve dans son dossier : la [SIL Open Font License 1.1](fonts/README.md) pour dix d'entre elles, la licence Creative Commons Attribution 4.0 pour Luciole. Le logo suit la licence du code ; sa lettrine est un A de Literata.
