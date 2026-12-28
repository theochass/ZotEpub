<img src="icons/icon.svg" width="96" height="96" align="right" alt="Logo de ZotEpub : un paragraphe qui s'ouvre sur une lettrine">

# ZotEpub

*Anciennement « EPUB Layout » : seul le nom change. L'extension se met à jour d'elle-même, et les réglages sont conservés.*

Extension pour Zotero 10 et 11 qui ajoute au lecteur d'EPUB des réglages de typographie et de mise en page : police, interligne, alignement, césure, paragraphes, finitions, marges, espace entre les colonnes, largeur des lignes et couleurs de la page.

Le lecteur de Zotero affiche les EPUB avec des marges fixes de 40 pixels, un interligne très ouvert et, sur un grand écran, des lignes très longues. Cette extension rend ces valeurs réglables dans le panneau « Aa » du lecteur, et propose onze polices choisies pour la lecture à l'écran, ainsi que six associations de couleurs pour la page et le texte. Les réglages valent pour tous les livres, ou pour un seul.

Elle rend aussi leurs polices aux [livres que le lecteur de Zotero affiche avec une police de remplacement](#livres-dont-les-polices-napparaissent-pas), faute de trouver leurs fichiers.

| Mise en page de Zotero | Avec ZotEpub |
| --- | --- |
| ![Un livre sur deux colonnes dans le lecteur de Zotero : le texte va presque d'un bord à l'autre de la fenêtre](docs/images/avant.png) | ![Le même livre en Literata, avec un interligne plus serré, des marges larges, des lignes plus courtes et des paragraphes en retrait](docs/images/apres.png) |

À droite : préréglages « Conseillé » (texte) et « Large » (marges), paragraphes « En retrait ». Les captures montrent un livre fictif, dans un profil Zotero de test.

## Installation

Il faut Zotero 10 ou Zotero 11.

1. Télécharger le fichier `.xpi` de la dernière version depuis la page [Releases](https://github.com/theochass/ZotEpub/releases) du dépôt, ou le construire : `python3 scripts/build.py` l'écrit dans `dist/`.
2. Dans Zotero : **Outils → Extensions**, roue dentée, **Install Plugin From File…**, puis choisir le fichier.

Tant qu'aucun réglage n'est modifié, l'extension ne change rien au lecteur.

**Mises à jour.** L'extension indique à Zotero où trouver la dernière version publiée sur GitHub : Zotero propose ensuite les nouvelles versions de lui-même, comme pour ses autres extensions.

**Installer une nouvelle version à la main.** Installer le nouveau fichier par-dessus l'ancien, sans cliquer **Remove** avant. Dans Zotero 10.0.11, retirer une extension puis l'installer de nouveau dans la même fenêtre des extensions la fait disparaître au redémarrage suivant : le retrait reste en attente, et Zotero l'applique à la version qui vient d'être installée. Après un **Remove**, cliquer **Undo** ou fermer la fenêtre des extensions avant d'installer.

## Utilisation

Les réglages sont à deux endroits :

- **dans le panneau « Aa » du lecteur**, ceux qu'on change en lisant : police, interligne, alignement, paragraphes, marges et couleurs ;
- **dans les paramètres de Zotero**, page **ZotEpub**, ceux qu'on choisit une fois, pour tous les livres : taille des lettres, césure, finitions et polices des livres.

Le livre suit chaque réglage pendant qu'on le change, sans perdre la page en cours. Les réglages valent dans les onglets, les fenêtres de lecture séparées et les deux moitiés d'une vue scindée. Ils sont conservés d'une session à l'autre.

### Dans le panneau « Aa »

Ouvrir un EPUB, puis le bouton « Aa » de la barre du lecteur. Les réglages de ZotEpub se trouvent sous ceux de Zotero pour le texte, en une seule vue : une ligne par réglage.

| Le panneau | Liste des polices | Marges sur mesure | Une association de couleurs |
| --- | --- | --- | --- |
| ![Le panneau « Aa » : sous les réglages de Zotero, l'en-tête ZotEpub avec le choix « Tous les livres » ou « Ce livre », puis une ligne par réglage : préréglage, police, interligne, alignement, paragraphes, marges et couleurs, et le lien « Autres réglages… »](docs/images/reglages-panneau.png) | ![Le même panneau avec la liste des polices ouverte : un champ de recherche, puis les polices fournies avec empattements, chacune écrite dans son propre dessin](docs/images/reglages-polices.png) | ![Le même panneau, « Sur mesure » déplié sous les préréglages de marges : quatre curseurs](docs/images/reglages-marges.png) | ![Le même panneau : la pastille « Papier » est encadrée, et l'association figure aussi dans la rangée de thèmes de Zotero](docs/images/reglages-couleurs.png) |

| Ligne | Effet | Valeurs |
| --- | --- | --- |
| ZotEpub | À qui s'appliquent les réglages du panneau : à tous les livres, ou à celui-ci seulement. Voir [plus bas](#pour-tous-les-livres-ou-pour-celui-ci). | Tous les livres, Ce livre |
| Préréglage | « Conseillé » choisit Literata, un interligne de 1,40 et la césure limitée. « Livre » compose le texte comme une page imprimée : Literata, interligne de 1,35, texte justifié, césure limitée, paragraphes en retrait et les trois finitions. « Zotero » rend tout le texte à Zotero : police, interligne, alignement, césure, paragraphes et finitions. | Zotero, Conseillé, Livre |
| Police | Police du texte courant. La liste propose les onze polices fournies, classées par genre, puis des polices de lecture trouvées sur l'ordinateur. Le champ de recherche donne accès à toutes les polices installées. Une infobulle dit en une ligne à quoi sert chaque police fournie. | Par défaut, ou une police |
| Interligne | Distance entre les lignes, en multiples de la taille du texte. La flèche à droite du curseur rend l'interligne à Zotero. | 1,00 à 2,00 |
| Alignement | Tel que le livre le prévoit, aligné à gauche avec des espaces réguliers, ou justifié. | Du livre, À gauche, Justifié |
| Paragraphes | Tels que le livre les a prévus, séparés par un espace, ou marqués par un retrait. | Du livre, Espacés, En retrait |
| Marges | Un préréglage règle d'un clic les marges, l'espace entre les colonnes et la largeur des lignes. « Zotero » rétablit les marges d'origine. **Sur mesure** déplie quatre curseurs pour les régler un à un. | Zotero, Aéré, Large |
| Couleurs | Six associations d'une couleur de page et d'une couleur de texte. Voir [Couleurs](#couleurs). | Six pastilles |
| Autres réglages… | Ouvre la page ZotEpub des paramètres de Zotero. | |

Le préréglage marqué est celui qui correspond à ce que le panneau montre : police, interligne, alignement et paragraphes. La césure et les finitions, qui se règlent dans les paramètres de Zotero, n'entrent pas en compte.

Les quatre curseurs de « Sur mesure » :

| Curseur | Effet | Valeurs |
| --- | --- | --- |
| Marges latérales | Espace à gauche et à droite du texte. | 0 à 400 px |
| Marges haut et bas | Espace au-dessus et au-dessous du texte, en lecture page par page. | 0 à 200 px |
| Espace entre les colonnes | Espace entre les deux colonnes, quand le livre est affiché sur deux colonnes. | 20 à 300 px |
| Largeur maximale des lignes | Limite la longueur des lignes ; la page est alors centrée. À fond à droite, « Auto » : pas de limite. | environ 45 à 110 caractères, ou Auto |

Un curseur grisé n'a pas d'effet dans le mode de lecture actuel. Le panneau se souvient si les curseurs étaient dépliés.

| Le préréglage « Livre », avec les marges « Large » | Ces choix dans le panneau |
| --- | --- |
| ![Un livre sur deux colonnes, composé comme une page imprimée : texte justifié, paragraphes en retrait, titres précédés de deux lignes de blanc](docs/images/livre.png) | ![Le panneau « Aa » : le préréglage Livre est marqué, ainsi que Justifié, En retrait et les marges Large](docs/images/reglages-livre.png) |

### Dans les paramètres de Zotero

Ouvrir les paramètres de Zotero (menu **Zotero** sous macOS, **Édition** ailleurs), page **ZotEpub**. Le lien **Autres réglages…**, au bas du panneau « Aa », y mène directement. Ces réglages sont les mêmes pour tous les livres, et les livres ouverts les suivent aussitôt.

![La page ZotEpub des paramètres de Zotero : taille des lettres, césure, finitions et polices des livres, chacune avec une ligne d'explication](docs/images/parametres.png)

| Réglage | Effet | Valeurs |
| --- | --- | --- |
| Taille des lettres | « Égalisée » : toutes les polices sont affichées avec la même hauteur de minuscules, pour que changer de police ne change pas la taille apparente du texte. « Naturelle » : chaque police garde sa taille propre. Sans effet tant qu'aucune police n'est choisie dans le panneau. | Égalisée, Naturelle |
| Césure | Coupure des mots en fin de ligne : aucune, celle de Zotero, ou plus rare. | Sans, Normale, Limitée |
| Finitions | Trois cases indépendantes. **Titres** : les lignes d'un titre ont des longueurs voisines, et aucun de ses mots n'est coupé. **Chiffres** : dans le texte, des chiffres elzéviriens, à la hauteur des minuscules ; les tableaux gardent des chiffres alignés. **Rythme** : les espaces entre les blocs se comptent en lignes entières, soit une ligne autour d'une citation, d'une liste, d'un tableau ou d'une figure, et deux lignes avant un titre, une après. | Chacune cochée ou non |
| Polices des livres | « Rendre aux livres les polices que le lecteur ne trouve pas » : la réparation décrite [plus bas](#livres-dont-les-polices-napparaissent-pas). Cochée au départ. | Cochée ou non |

### Pour tous les livres, ou pour celui-ci

En tête des réglages du panneau, à côté du nom **ZotEpub**, un choix dit à qui ils s'appliquent :

- **Tous les livres** : les réglages communs, ceux de tout livre qui n'a pas les siens.
- **Ce livre** : le livre ouvert reçoit ses propres réglages, qui partent de ceux qu'il avait. Ce qu'on change ensuite dans le panneau ne vaut que pour lui, et lui reste attaché d'une session à l'autre.

Revenir à « Tous les livres » ne perd rien : les réglages du livre sont mis de côté, et retrouvés en choisissant de nouveau « Ce livre ».

Un livre peut avoir en propre sa police, son interligne, son alignement, ses paragraphes et ses marges. La taille des lettres, la césure et les finitions sont les mêmes pour tous les livres. En conséquence :

- pour « Tous les livres », un préréglage règle tout ce qu'il annonce, césure et finitions comprises ;
- pour « Ce livre », il ne règle que ce que le livre a en propre (police, interligne, alignement, paragraphes), et laisse la césure et les finitions telles que tous les livres les ont ;
- les couleurs sont des thèmes de Zotero : elles valent pour tout ce que le lecteur affiche, quel que soit ce choix.

Jusqu'à la version 0.5, un livre pouvait aussi avoir sa propre taille des lettres, sa césure et ses finitions. Ce qu'une version précédente a gardé sur ces points pour un livre n'est plus utilisé : le livre suit désormais les réglages communs.

| Un livre avec ses propres réglages | Le même panneau en thème sombre |
| --- | --- |
| ![Le panneau « Aa » : « Ce livre » est choisi, et la police de ce livre est Luciole](docs/images/reglages-ce-livre.png) | ![Le lecteur en thème sombre, un livre affiché en Luciole avec ses propres réglages](docs/images/sombre.png) |

### Couleurs

Six associations d'une couleur de page et d'une couleur de texte, sur la ligne **Couleurs** du panneau. Un clic sur une pastille ajoute l'association aux thèmes du lecteur de Zotero et l'applique à tout ce que le lecteur affiche, PDF compris ; la pastille de celle qui est en cours est encadrée. Les thèmes de Zotero, plus bas dans le panneau, permettent de revenir au blanc ou de retirer une association. L'infobulle d'une pastille donne son nom, d'où elle vient et son contraste.

![Le même passage sur sept fonds : le blanc de Zotero, puis Papier, Crème, Pêche, Gris, Nuit et Nuit chaude](docs/images/couleurs.png)

| Association | Page | Texte | Contraste | D'où elle vient |
| --- | --- | --- | --- | --- |
| **Papier** | `#FAF4E8` | `#121212` | 17,1 | Le mode sépia de Readium CSS, la feuille de style de référence des applications de lecture Readium : un fond clair, mais pas blanc, comme le conseille la British Dyslexia Association. |
| **Crème** | `#FAFAC8` | `#000000` | 19,6 | Le noir sur crème de l'étude de Rello et Baeza-Yates (2012) : parmi huit associations, celle que les lecteurs dyslexiques ont lue le plus vite, et la deuxième pour les autres lecteurs. |
| **Pêche** | `#EDD1B0` | `#000000` | 14,3 | Le fond « pêche » de l'étude de Rello et Bigham (2017, 341 lecteurs) : parmi dix fonds, le temps de lecture moyen le plus court, avec ou sans dyslexie. |
| **Gris** | `#D7D7DB` | `#15141A` | 12,8 | Le thème gris du mode lecture de Firefox : moins lumineux que le blanc, sans teinte. |
| **Nuit** | `#121212` | `#E0E0E0` | 14,2 | Les repères de Material Design pour un thème sombre : un gris très foncé plutôt que du noir, et un texte blanc atténué. |
| **Nuit chaude** | `#282828` | `#EBDBB2` | 10,7 | Les couleurs du thème sombre Gruvbox : fond gris-brun, texte crème. |

Le contraste est celui des règles d'accessibilité du Web (WCAG) : de 1 pour deux couleurs identiques à 21 pour du noir sur blanc.

**Ce sont des thèmes de Zotero.** L'association choisie devient un thème du lecteur, comme ceux qu'on ajoute par le bouton « + » de Zotero. En conséquence :

- elle apparaît dans la rangée de thèmes de Zotero, où un clic droit permet de la modifier ou de la supprimer ; une association dont les couleurs ont été modifiées ainsi garde ses nouvelles couleurs ;
- comme tout thème de Zotero, elle vaut pour tous les documents du lecteur, PDF compris, et non pour un seul livre ;
- elle est synchronisée avec le compte Zotero, comme les autres thèmes personnels, et reste en place si l'extension est désactivée ou désinstallée ;
- elle est appliquée au mode en cours, clair ou sombre : Zotero garde un thème pour chacun.

**Ce que disent les sources, et ce qu'elles ne disent pas.**

- Les six associations dépassent le contraste de 7 pour 1 que les WCAG demandent au niveau le plus exigeant (AAA).
- Deux reposent sur des mesures de lecture : Crème et Pêche. Leurs auteurs restent prudents. L'étude de 2012 porte sur des textes de 22 syllabes, « trop courts pour en tirer des conclusions fermes ». Celle de 2017 n'a pas comparé ses fonds au blanc, et précise que ses résultats « ne signifient pas nécessairement que les couleurs chaudes sont à recommander ».
- Les quatre autres viennent de recommandations (British Dyslexia Association, Material Design) ou de la pratique de logiciels de lecture (Readium, Firefox, Gruvbox) : des usages établis, pas des résultats d'essais.
- La recherche faite pour cette extension n'a trouvé aucune étude qui compare un fond sépia au blanc pour le confort de lecture, et l'idée qu'un fond chaud ou sombre « protège les yeux » n'est pas établie. Pour une vue normale, un texte sombre sur fond clair reste ce qui se lit le mieux d'après le Nielsen Norman Group, qui conseille de laisser le choix au lecteur.

C'est le parti pris ici : quelques associations éprouvées, à choisir selon son confort et la lumière ambiante.

Sources : [Readium CSS, mode sépia](https://github.com/readium/css/blob/v1.2.0/css/src/modules/ReadiumCSS-sepia_mode.css) ; [guide de style de la British Dyslexia Association](https://www.bdadyslexia.org.uk/advice/employers/creating-a-dyslexia-friendly-workplace/dyslexia-friendly-style-guide) ; [Rello et Baeza-Yates, *Optimal Colors to Improve Readability for People with Dyslexia*, 2012](https://www.w3.org/WAI/RD/2012/text-customization/r11) ; [Rello et Bigham, *Good Background Colors for Readers*, 2017](https://doi.org/10.1145/3132525.3132546) ; [Material Design, thème sombre](https://m2.material.io/design/color/dark-theme.html) ; [Gruvbox](https://github.com/morhetz/gruvbox) ; [WCAG 2.2, contraste](https://www.w3.org/TR/WCAG22/#contrast-enhanced) ; [Nielsen Norman Group, *Dark Mode vs. Light Mode*](https://www.nngroup.com/articles/dark-mode/). Le gris de Firefox se lit dans le code de son mode lecture (`aboutReader.css`).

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

<img src="docs/images/reglages-polices-2.png" width="330" alt="La suite de la liste : les polices fournies sans empattements et à lisibilité renforcée, puis des polices trouvées sur l'ordinateur">

Sources : [polices libres recommandées par Readium](https://readium.org/css/docs/CSS10-libre_fonts.html), avec ses notes de rendu ; [polices libres citées par Matthew Butterick](https://practicaltypography.com/free-fonts.html) ; [Literata](https://en.wikipedia.org/wiki/Literata) ; [Atkinson Hyperlegible](https://www.brailleinstitute.org/freefont/) ; [Luciole](https://www.luciole-vision.com/) ; [Lexend](https://design.google/library/lexend-readability) et [l'accessibilité en typographie](https://fonts.google.com/knowledge/readability_and_accessibility/introducing_accessibility_in_typography) chez Google ; les présentations de [Merriweather](https://github.com/google/fonts/blob/main/ofl/merriweather/DESCRIPTION.en_us.html), [Libre Baskerville](https://github.com/google/fonts/blob/main/ofl/librebaskerville/DESCRIPTION.en_us.html), [Crimson Pro](https://github.com/google/fonts/blob/main/ofl/crimsonpro/DESCRIPTION.en_us.html), [EB Garamond](https://github.com/google/fonts/blob/main/ofl/ebgaramond/DESCRIPTION.en_us.html) et [Bitter](https://github.com/google/fonts/blob/main/ofl/bitter/DESCRIPTION.en_us.html) par leurs dessinateurs.

Ces polices sont distribuées dans les fichiers publiés par leurs auteurs, sans modification : dix sous la licence SIL Open Font License 1.1, et Luciole sous la licence Creative Commons Attribution 4.0 (© Laurent Bourcellier & Jonathan Fabreguettes). Leur provenance, leurs versions et leurs licences sont décrites dans [fonts/README.md](fonts/README.md).

### Taille des lettres

À taille de texte égale, les polices n'ont pas des lettres de même hauteur : un Garamond a des minuscules d'un cinquième plus petites que Literata. Avec « Égalisée », le réglage par défaut, chaque police choisie est affichée de façon que ses minuscules aient la même hauteur. Ce réglage se trouve dans les paramètres de Zotero, page ZotEpub. On choisit alors une police pour son dessin, et la taille avec le zoom du lecteur. L'interligne, compté sur la taille du texte, ne change pas.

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

## Livres dont les polices n'apparaissent pas

Certains livres déclarent leurs polices dans chacune de leurs pages, et non dans une feuille de style à part. Le lecteur de Zotero (10.0.11) ne retrouve alors pas les fichiers de ces polices, pourtant présents dans le livre, et dessine le texte avec une police de remplacement. C'est surtout gênant pour un livre à mise en page fixe, où chaque ligne est placée et dimensionnée pour sa police : avec une autre, les lignes débordent ou se resserrent, et la page n'est plus celle de l'éditeur.

ZotEpub retrouve ces fichiers dans le livre et rend les polices à la page. Le fichier EPUB n'est pas modifié.

| Dans Zotero seul | Avec ZotEpub |
| --- | --- |
| ![Une page d'un livre à mise en page fixe : toutes les lignes sont dessinées avec une police de remplacement à chasse fixe](docs/images/fixe-avant.png) | ![La même page avec les polices du livre, un romain et un italique à empattements ; la dernière ligne, dont le livre ne contient pas la police, garde la police de remplacement](docs/images/fixe-apres.png) |

- **Livres à mise en page fixe.** C'est le seul changement que l'extension leur apporte : ils gardent la composition de leur éditeur, et les réglages de texte, de marges et de couleurs ne s'y appliquent pas. Le panneau « Aa » le dit, et indique combien de polices ont été rendues au livre.
- **Livres à texte continu.** Zotero les affiche avec sa propre police tant que son interrupteur « Utiliser la police d'origine » est éteint : la réparation ne se voit qu'une fois cet interrupteur allumé. Une police choisie dans ZotEpub remplace celle du livre, comme pour tout livre.
- **Polices absentes.** Une police que le livre déclare sans en contenir le fichier ne peut pas être rendue : son texte garde la police de remplacement.
- **Couper la réparation.** Dans les paramètres de Zotero, page ZotEpub, décocher « Rendre aux livres les polices que le lecteur ne trouve pas ». Les livres ouverts retrouvent aussitôt la police de remplacement.

<img src="docs/images/reglages-fixe.png" width="330" alt="Le panneau « Aa » d'un livre à mise en page fixe : un message dit que les réglages ne s'y appliquent pas et que ZotEpub lui a rendu 2 polices">

Les captures montrent un livre fictif, écrit pour les tests.

## Ce que conseillent les typographes

Les réglages et les préréglages suivent des repères classiques, tirés notamment de Robert Bringhurst (*The Elements of Typographic Style*), de Matthew Butterick (*Practical Typography*) et, pour le rythme vertical et le préréglage « Livre », de l'article d'Oskar Wickström [*The Proportional Web*](https://owickstrom.github.io/the-proportional-web/).

| Repère | Dans l'extension |
| --- | --- |
| **Longueur des lignes** : 45 à 75 caractères, 66 étant souvent cité comme idéal. | « Largeur maximale des lignes » ; les préréglages Aéré et Large donnent environ 75 et 65 caractères. |
| **Interligne** : 120 à 145 % de la taille du texte. Celui de Zotero vaut environ 160 % avec sa police par défaut. | « Interligne » ; le préréglage Conseillé le fixe à 1,40. |
| **Paragraphes** : un retrait ou un espace, jamais les deux, et pas de retrait après un titre. | « Espacés » ou « En retrait ». |
| **Texte justifié** : seulement avec la césure, sinon les espaces entre les mots se creusent. | « Justifié » autorise la césure du texte courant, sauf si elle est coupée dans Zotero. |
| **Césure** : laisser au moins deux lettres en fin de ligne et en reporter au moins trois ; ne pas couper les mots courts. | « Limitée » : aucun mot de moins de six lettres n'est coupé, et il reste au moins trois lettres de chaque côté de la coupure. |
| **Police** : dessinée pour le texte courant, avec un vrai italique. | Les onze polices fournies ; toutes ont un vrai italique, sauf Lexend. |
| **Taille** : se juge à la hauteur des minuscules, pas au nombre de points. | « Taille des lettres : Égalisée ». |
| **Rythme vertical** : les espaces entre les blocs sont des multiples de la hauteur d'une ligne ; deux lignes avant un titre, une après. | Finition « Rythme ». |
| **Titres** : pas de mot coupé, et des lignes équilibrées plutôt qu'un mot seul sur la dernière. | Finition « Titres ». |
| **Chiffres** : dans le texte courant, des chiffres elzéviriens, qui se fondent dans les minuscules ; dans un tableau, des chiffres alignés. | Finition « Chiffres ». |

Le préréglage « Livre » réunit ce que conseille *The Proportional Web* et qui peut s'appliquer à un livre déjà écrit : un texte justifié avec césure, des paragraphes en retrait sans espace entre eux, des chiffres elzéviriens et des espaces verticaux comptés en lignes. Avec les marges « Large », la ligne compte environ 65 caractères, proche des 66 que retient l'article. L'extension ne le suit pas sur trois points : une seule police pour tout le document (un titre garde celle que le livre lui donne), une grille stricte où chaque ligne tombe sur un multiple de la hauteur de ligne, et le noir sur blanc comme seule couleur.

## Précisions

- **Police.** Elle s'applique au texte courant, y compris à une lettrine ou à un passage auxquels le livre donne une autre police. Un titre auquel le livre donne sa propre police la garde. Le code reste en chasse fixe, comme tout passage que le livre compose ainsi (dépêche, listing).
- **Alignement.** Ce que le livre centre ou aligne à droite (épigraphes, signatures, ornements) n'est pas touché, ni les tableaux et les figures.
- **Césure.** « Sans » est le réglage de césure de Zotero lui-même, que ce choix modifie : il reste en place quand l'extension est désactivée. Les mots sont coupés selon la langue déclarée par le livre.
- **Réglages de Zotero remplacés.** Tant qu'un interligne est choisi ici, le curseur « Hauteur de ligne » de Zotero n'a plus d'effet ; tant qu'une police est choisie ici, l'interrupteur « Utiliser la police d'origine » non plus. Ils sont alors estompés dans le panneau.
- **Largeur des lignes.** Elle est comptée en multiples de la taille du texte : elle suit donc le zoom du lecteur. Le nombre de caractères affiché est une estimation, mesurée sur de la prose française avec la police par défaut.
- **Une colonne.** Sans largeur maximale, la page garde la « Largeur de page » réglée dans Zotero. Avec une largeur maximale, celle-ci la remplace.
- **Petites fenêtres.** Une marge latérale ne dépasse jamais un quart de la largeur de la fenêtre, ni l'espace entre colonnes 15 %, pour qu'il reste du texte.
- **Paragraphes.** Certains livres ne balisent pas leurs paragraphes comme tels (`<p>`), mais comme de simples blocs. L'extension repère ces blocs de prose, chapitre par chapitre, pour leur appliquer l'alignement, la césure et le choix des paragraphes. Les ensembles de lignes courtes (vers, entrées d'une table des matières) ne sont pas pris pour des paragraphes.
- **Finitions.** « Chiffres » n'a d'effet qu'avec une police qui possède des chiffres elzéviriens. Parmi les polices fournies : Literata, Source Serif 4, Merriweather, Crimson Pro, EB Garamond, Bitter, Source Sans 3 et Luciole ; pas Libre Baskerville, Atkinson Hyperlegible Next ni Lexend. « Rythme » ne touche pas au titre qui ouvre un chapitre : il garde l'espace que lui donne le lecteur.
- **Thèmes.** Les réglages s'affichent dans le thème clair comme dans le thème sombre.

## Limites

- Seuls les EPUB sont concernés : ni les PDF, ni les captures de pages web.
- Les livres à mise en page fixe gardent la composition de leur éditeur : l'extension leur rend seulement leurs polices. Les livres écrits verticalement gardent la mise en page de Zotero ; ce cas n'a pas été essayé, faute de livre de ce type.
- « Rythme » règle les espaces entre les blocs, pas une grille stricte : un titre plus grand que le texte, une image ou un tableau n'occupent pas un nombre entier de lignes, et le texte qui suit peut être décalé d'une fraction de ligne.
- Les associations de couleurs sont des thèmes de Zotero : elles valent pour tous les documents du lecteur, pas pour un seul livre. Leur nom est écrit dans la langue de Zotero au moment du premier clic.
- La réparation des polices s'appuie sur la façon dont le lecteur de Zotero range les fichiers d'un livre. Si une version de Zotero corrige le défaut, elle n'a plus rien à faire.
- Les réglages de texte et de marges ne sont pas synchronisés entre ordinateurs. Ceux qui sont propres à un livre sont gardés pour 300 livres au plus : au-delà, les plus anciennement modifiés sont oubliés.
- Les polices fournies couvrent l'alphabet latin ; six couvrent aussi le cyrillique et quatre le grec ([détail](fonts/README.md)). Les autres écritures s'affichent dans une police de l'ordinateur.
- Huit des onze polices n'ont pas l'espace fine insécable du français (devant « ; », « ? » ou « ! ») : elle est alors dessinée par une police de l'ordinateur, avec sa largeur d'espace fine. Source Serif 4, Merriweather et Source Sans 3 l'ont.
- Lexend n'a pas d'italique : un passage en italique y est affiché en romain incliné.
- La césure « Limitée » règle le nombre de lettres autour d'une coupure, pas le nombre de lignes coupées de suite : le lecteur de Zotero ne le permet pas.
- Le repérage des paragraphes codés comme de simples blocs repose sur leur longueur : un chapitre fait uniquement de lignes très courtes n'est pas modifié.
- « Espacés » et « En retrait » gardent l'espace qu'un livre met au-dessus d'un paragraphe pour le détacher du précédent (un changement de scène, une signature), mais pas celui qu'il mettrait sous le paragraphe d'avant. Un paragraphe que le livre centre ou aligne à droite ne reçoit pas le retrait, pas plus qu'un paragraphe dans une liste, une cellule de tableau ou une légende.
- La taille égalisée s'applique à tout le texte du livre, y compris aux titres et au code qui gardent leur propre police : leur taille peut donc changer un peu. Elle est arrondie au pixel.
- Avec ses polices, le fichier de l'extension pèse environ 3,8 Mo.
- L'extension s'appuie sur des éléments internes du lecteur de Zotero, qu'une mise à jour de Zotero peut changer. Dans ce cas, le lecteur retrouve simplement sa mise en page d'origine, en tout ou en partie, et l'extension écrit une fois dans le journal d'erreurs de Zotero ce qu'elle n'a pas trouvé.
- Elle a été essayée avec Zotero 10.0.11 et Zotero 11.0, sous macOS uniquement, sur trois livres fictifs (les seuls relus avec Zotero 11), sur un roman du domaine public et sur un livre du commerce à mise en page fixe. L'impression n'a pas été essayée, ni l'effet d'une association de couleurs sur un PDF.

## Fonctionnement

L'extension ajoute une feuille de style à la page de chaque EPUB ouvert, et la met à jour par le mécanisme que le lecteur utilise lui-même pour changer de mise en page sans perdre la position de lecture. Avec les valeurs d'origine, cette feuille de style est retirée.

Les polices fournies sont lues dans le fichier de l'extension et données directement à la page du livre : aucune requête ne sort de l'ordinateur. L'extension demande ensuite au moteur d'affichage quelle police dessine réellement le texte, pour ne pas annoncer une police qui n'est pas à l'écran.

Pour un livre qui déclare ses polices dans ses pages, elle lit ces déclarations, retrouve chaque fichier parmi ceux que le lecteur a extraits du livre, et donne la police à la page par le même moyen que les polices fournies.

À l'arrivée de chaque chapitre, elle repère ce que le livre centre ou aligne à droite, les blocs qu'il utilise comme paragraphes et ce qu'il compose en chasse fixe, afin de traiter chacun comme il convient.

Zotero masque les pages voisines en gardant l'espace entre colonnes plus large que la marge. Pour que la marge puisse être la plus large, le texte et les surlignages sont découpés au bord de la page.

| Fichier | Rôle |
| --- | --- |
| `layout.js` | Les réglages, leurs limites et les règles de style qu'ils produisent. Sans dépendance à Zotero. |
| `fonts.js` | Les polices fournies, les polices de lecture cherchées sur l'ordinateur et la recherche dans la liste. Sans dépendance à Zotero. |
| `fonts/` | Les fichiers des onze polices fournies, avec leurs licences. |
| `icons/` | Le logo : le dessin (`icon.svg`) et les deux tailles que Zotero affiche dans la liste des extensions. |
| `books.js` | Les réglages propres à un livre et la façon dont ils sont gardés. Sans dépendance à Zotero. |
| `files.js` | Les polices qu'un livre déclare dans ses pages : où trouver leurs fichiers dans le livre. Sans dépendance à Zotero. |
| `colours.js` | Les six associations de couleurs, leur contraste et leur forme de thème de Zotero. Sans dépendance à Zotero. |
| `plugin.js` | Application des règles aux livres ouverts, réglages dans le panneau « Aa » et page des paramètres de Zotero. |
| `pane.xhtml`, `pane.js` | La page ZotEpub des paramètres de Zotero : ce qu'elle contient, et le script qui la confie à `plugin.js`. |
| `strings.js` | Textes de l'interface, en français et en anglais selon la langue de Zotero. |
| `prefs.js` | Valeurs par défaut : celles de Zotero. |

## Tests

```sh
node --test tests/*.test.cjs      # règles de mise en page, polices et couleurs, sans Zotero
python3 tests/runtime/run.py      # contrôles dans un vrai Zotero
```

Le second lance Zotero sans fenêtre, sur un profil et une bibliothèque temporaires créés pour l'occasion et supprimés ensuite : votre bibliothèque n'est ni lue ni modifiée, et aucune requête ne sort de l'ordinateur. Il y ouvre trois petits livres fictifs, écrits par `tests/runtime/make_epub.py` : un livre courant, un livre à mise en page fixe et un livre à texte continu, ces deux derniers déclarant leurs polices dans leurs pages. Options : `--locale en-US`, `--zotero /chemin/vers/zotero`, `--keep`.

## Licence

Le code est sous licence [AGPL-3.0-or-later](LICENSE). Les polices du dossier `fonts/` gardent chacune la leur, dont le texte ou la référence se trouve dans son dossier : la [SIL Open Font License 1.1](fonts/README.md) pour dix d'entre elles, la licence Creative Commons Attribution 4.0 pour Luciole. Le logo suit la licence du code ; sa lettrine est un A de Literata.
