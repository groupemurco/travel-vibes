---
name: premium-travel-art-director
description: Direction artistique d’une application de voyage haut de gamme, photo d’abord. À utiliser avant toute refonte, nouvelle rubrique, page d’accueil, carte visuelle, galerie, choix de photo, de police, de couleur ou d’animation dans Travel Vibes, et dès que quelqu’un dit « plus beau », « plus luxueux », « ça fait générique » ou « ça manque de photos ». Fait autorité sur les autres skills de design du projet.
---

# Direction artistique de voyage haut de gamme

But : donner envie d’y être, puis permettre de décider en quelques secondes. Le luxe d’une application de voyage tient à trois choses : une photo juste, de l’air autour, une information fiable dessous. Tout ornement qui ne sert ni l’envie ni la décision abaisse la qualité perçue.

## L’identité « Littoral »

| Élément | Règle | Raison |
|---|---|---|
| Fond | Sable `#F7F3EA`, surfaces `#FFFDF8` | Fait ressortir la photo sans la froideur du blanc pur |
| Encre et action | Jungle `#164D44` | Une seule couleur pour « on peut toucher ici » |
| Eau, état calme | Turquoise `#48B7B0`, en texte `#17736D` | Le turquoise pur est trop pâle pour du texte |
| Rare et chaud | Terracotta `#C98A5F`, en texte `#96522B` | Favori, prix, moment du jour. Jamais deux fois côte à côte |
| Texte | Charbon `#222B29`, second plan `#5C6864` | Contraste d’au moins 4,5 sur le sable |
| Titres | Une police de caractère, grande, en graisse normale | Un titre calme en grand paraît plus sûr qu’un titre gras |
| Texte courant | Une linéale lisible, 16 px, interligne 1,5 | On lit dehors, en plein soleil |

Les valeurs vivent dans `public/css/app.css`. On change un jeton, jamais une couleur isolée dans un composant.

## La photo

1. **Vraie photo du lieu d’abord**, sous licence libre, avec auteur et licence visibles.
2. **Sinon, photo d’ambiance** du catalogue `scripts/ambiance-legendes.json`. Elle porte toujours la mention « Photo d’ambiance » sur l’image, dans la fiche comme dans la liste, et la fiche dit ce qu’elle montre.
3. **Jamais** : image générée, image protégée, capture d’un site, photo d’un établissement nommé pour en illustrer un autre, pictogramme géant ou dessin à la place d’une photo.

Une photo d’ambiance se choisit à l’œil, sur planche, recadrée en 4:3 comme elle sera vue. Garder : lumière naturelle, un seul sujet, couleurs qui vivent avec le sable et la jungle. Écarter : enseignes lisibles, prix en dollars, gros plan de visage, enfant reconnaissable, décor manifestement nordique, fond blanc de catalogue.

Sources permises, dont l’usage commercial est libre : Wikimedia Commons (CC0, CC BY, CC BY-SA), Burst. Unsplash et Pexels interdisent la collecte par script : passer par une personne qui télécharge à la main.

`python -I scripts/ambiance.py <originaux> <retenues.json> <credits.json>` fabrique les versions légères et refuse une photo sans auteur ni licence.

## Méthode

1. **Regarder** l’application actuelle en captures, à 412 et 360 px. Écrire ce que l’œil voit d’abord, ensuite, jamais.
2. **Proposer trois directions réellement différentes** : elles ne partagent ni la mise en page, ni la police, ni le rôle de la photo. Trois couleurs d’une même maquette ne sont pas trois directions. Les construire avec de vraies données et de vraies photos.
3. **Choisir** avec la grille ci-dessous, en disant ce que l’on perd.
4. **Bâtir les jetons**, puis les composants, puis les écrans. Dans cet ordre, sinon chaque écran invente ses règles.
5. **Photographier et critiquer** : trois passes au moins. Passe 1, composition et photo. Passe 2, texte, contraste, alignement. Passe 3, cas pénibles : nom long, prix inconnu, sans photo, hors ligne, texte à 130 %.

| Critère | Poids | Question |
|---|---|---|
| Pouce | 30 | L’action principale est-elle en bas, seule, atteignable d’une main ? |
| Coup d’œil | 25 | En deux secondes : quoi, où, combien ? |
| Envie | 25 | La première image donne-t-elle envie d’y aller ? |
| Tenue | 20 | L’écran reste-t-il beau avec une photo moyenne et un texte long ? |

## Composition

- Une grande image par écran, pas trois moyennes. Le reste se met en retrait.
- Texte sur photo seulement si un voile assure le contraste ; un voile vient du bas, jamais un filtre uniforme qui salit l’image.
- Un seul rayon par famille : grand pour les photos, moyen pour les champs, rond pour les boutons.
- Pas d’ombre sous les cartes posées sur le sable : la photo suffit à les détacher. Ombre réservée à ce qui flotte vraiment.
- Les rubriques sont des photos avec leur nom dessous, en deux colonnes. Rien d’autre sur la carte.
- Étiquettes en phrase, sans majuscules d’étiquette, points médians ni flèches.

## Ce que les meilleures applications enseignent

| Référence | Principe | Dans Travel Vibes |
|---|---|---|
| Airbnb | La photo vend, une barre fixe garde l’action à portée | Galerie pleine largeur, « Itinéraire » toujours visible |
| Google Maps | Point, aperçu, puis détail | Carte d’aperçu sous le pouce avant la fiche |
| Guide Michelin | Une phrase d’expert, un prix, sans bruit | Verdict et prix en tête |
| Wanderlog | Lieu, carte et plan sont reliés | « Planifier » dans chaque fiche |

On retient le principe. Copier une disposition, une icône ou une palette est interdit : c’est reconnaissable et cela n’appartient pas au guide.

## Mouvement

Le mouvement explique d’où vient ce qui arrive. Une fiche monte du bas en 280 ms ; une photo se fond quand elle est chargée ; un bouton s’enfonce au toucher. Aucune entrée en cascade au défilement. `prefers-reduced-motion` coupe tout.

## Avant de livrer

- Aucune zone vide, grise ou dessinée à la place d’une photo.
- Chaque photo d’ambiance est identifiée comme telle, au bon endroit.
- Contraste mesuré, cibles de 48 px, foyer visible, 130 % de texte sans chevauchement.
- Premier écran sous 2,5 s sur Android bridé ; images sous la ligne chargées à la demande.
- Toutes les fonctions, tous les favoris et toutes les données d’avant sont encore là.
- Un ornement retiré.
