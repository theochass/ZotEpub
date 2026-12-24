# EPUB Layout

Extension pour Zotero 10 qui ajoute des réglages de mise en page au lecteur d'EPUB : marges, espace entre les colonnes, largeur des lignes et séparation des paragraphes.

Le lecteur de Zotero affiche les EPUB avec des marges fixes de 40 pixels et, sur deux colonnes, un espace de 60 pixels entre elles. Sur un grand écran, le texte touche presque les bords et les lignes deviennent très longues. Cette extension rend ces valeurs réglables, dans le panneau « Aa » du lecteur.

| Mise en page de Zotero | Préréglage « Large » |
| --- | --- |
| ![Un livre sur deux colonnes dans le lecteur de Zotero : le texte va presque d'un bord à l'autre de la fenêtre](docs/images/avant.png) | ![Le même livre avec de grandes marges, des colonnes plus étroites et plus d'espace entre elles](docs/images/apres.png) |

Les captures montrent un livre fictif, dans un profil Zotero de test.

## Installation

Il faut Zotero 10.

1. Télécharger `ZoteroEpubLayout-0.1.0.xpi` depuis la page [Releases](https://github.com/theochass/ZoteroEpubLayout/releases) du dépôt, ou le construire : `python3 scripts/build.py` l'écrit dans `dist/`.
2. Dans Zotero : **Outils → Extensions**, roue dentée, **Install Plugin From File…**, puis choisir le fichier.

Tant qu'aucun réglage n'est modifié, l'extension ne change rien au lecteur.

**Mises à jour.** L'extension indique à Zotero où trouver la dernière version publiée sur GitHub : Zotero propose ensuite les nouvelles versions de lui-même, comme pour ses autres extensions.

## Utilisation

Ouvrir un EPUB, puis le bouton « Aa » de la barre du lecteur. Les nouveaux réglages se trouvent sous ceux de Zotero pour le texte, sous le titre « Marges ».

![Le panneau « Aa » du lecteur avec les réglages ajoutés : préréglages, quatre curseurs et choix des paragraphes](docs/images/reglages.png)

| Réglage | Effet | Valeurs |
| --- | --- | --- |
| Marges (préréglages) | Règle d'un clic les quatre curseurs. « Zotero » rétablit la mise en page d'origine. | Zotero, Aéré, Large |
| Marges latérales | Espace à gauche et à droite du texte. | 0 à 400 px |
| Marges haut et bas | Espace au-dessus et au-dessous du texte, en lecture page par page. | 0 à 200 px |
| Espace entre les colonnes | Espace entre les deux colonnes, quand le livre est affiché sur deux colonnes. | 20 à 300 px |
| Largeur maximale des lignes | Limite la longueur des lignes ; la page est alors centrée. À fond à droite, « Auto » : pas de limite. | environ 45 à 110 caractères, ou Auto |
| Paragraphes | Tels que le livre les a prévus, séparés par un espace, ou marqués par un retrait. | Du livre, Espacés, En retrait |

Le livre suit le curseur pendant qu'on le déplace, sans perdre la page en cours. Un curseur grisé n'a pas d'effet dans le mode de lecture actuel.

Les réglages valent pour tous les EPUB, dans les onglets, les fenêtres de lecture séparées et les deux moitiés d'une vue scindée. Ils sont conservés d'une session à l'autre.

### Précisions

- **Largeur des lignes.** Elle est comptée en multiples de la taille du texte : elle suit donc le zoom du lecteur. Le nombre de caractères affiché est une estimation, mesurée sur de la prose française avec la police par défaut.
- **Une colonne.** Sans largeur maximale, la page garde la « Largeur de page » réglée dans Zotero. Avec une largeur maximale, celle-ci la remplace.
- **Petites fenêtres.** Une marge latérale ne dépasse jamais un quart de la largeur de la fenêtre, ni l'espace entre colonnes 15 %, pour qu'il reste du texte.
- **Thèmes.** Les réglages s'affichent dans le thème clair comme dans le thème sombre.

## Limites

- Seuls les EPUB sont concernés : ni les PDF, ni les captures de pages web.
- Les livres à mise en page fixe et ceux écrits verticalement gardent la mise en page de Zotero. Ce cas n'a pas été essayé, faute de livre de ce type.
- Les réglages sont les mêmes pour tous les livres, et ne sont pas synchronisés entre ordinateurs.
- Le choix des paragraphes s'applique aux paragraphes balisés comme tels (`<p>`). Un livre qui les code autrement n'est pas modifié, et un paragraphe centré reçoit lui aussi le retrait.
- L'extension s'appuie sur des éléments internes du lecteur de Zotero, qu'une mise à jour de Zotero peut changer. Dans ce cas, le lecteur retrouve simplement sa mise en page d'origine.
- Elle a été essayée avec Zotero 10.0.11 sous macOS uniquement, sur un livre fictif. L'impression n'a pas été essayée.

## Fonctionnement

L'extension ajoute une feuille de style à la page de chaque EPUB ouvert, et la met à jour par le mécanisme que le lecteur utilise lui-même pour changer de mise en page sans perdre la position de lecture. Avec les valeurs d'origine, cette feuille de style est retirée.

Zotero masque les pages voisines en gardant l'espace entre colonnes plus large que la marge. Pour que la marge puisse être la plus large, le texte et les surlignages sont découpés au bord de la page.

| Fichier | Rôle |
| --- | --- |
| `layout.js` | Les réglages, leurs limites et les règles de style qu'ils produisent. Sans dépendance à Zotero. |
| `plugin.js` | Application des règles aux livres ouverts et réglages dans le panneau « Aa ». |
| `strings.js` | Textes de l'interface, en français et en anglais selon la langue de Zotero. |
| `prefs.js` | Valeurs par défaut : celles de Zotero. |

## Tests

```sh
node --test tests/*.test.cjs      # règles de mise en page, sans Zotero
python3 tests/runtime/run.py      # contrôles dans un vrai Zotero
```

Le second lance Zotero sans fenêtre, sur un profil et une bibliothèque temporaires créés pour l'occasion et supprimés ensuite : votre bibliothèque n'est ni lue ni modifiée, et aucune requête ne sort de l'ordinateur. Il y ouvre un petit livre fictif, écrit par `tests/runtime/make_epub.py`. Options : `--locale en-US`, `--zotero /chemin/vers/zotero`, `--keep`.

## Licence

[AGPL-3.0-or-later](LICENSE).
