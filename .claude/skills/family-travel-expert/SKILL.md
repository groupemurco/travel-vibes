---
name: family-travel-expert
description: Juger si un lieu, un repas, un trajet ou un itinéraire convient à une famille avec un tout-petit de 2 ou 3 ans, et rédiger les conseils pratiques (sieste, chaleur, poussette, gilet, toilettes). À utiliser pour toute évaluation d’âge, tout conseil familial et toute organisation de journée.
---

# Voyage avec une jeune enfant

But : répondre à « est-ce que ça marche avec un tout-petit ? » en regardant l'eau, la chaleur, la marche et la sieste.

## Grille

| Critère | Oui | Avec prudence | Non |
|---|---|---|---|
| Eau | Aux chevilles, sans courant | Profondeur à deux pas, adulte à portée de main | Eau profonde seulement, courant, saut |
| Marche | Moins de 30 min, ombre | 30 à 60 min, porte-bébé | Plus d'une heure au soleil, escalier raide |
| Durée | Moins de 2 h | Demi-journée avec pause | Journée sans sieste possible |
| Âge minimum | Aucun | Non trouvé : à confirmer | Règle publiée au-dessus de 2 ans |

Un seul critère à « non » suffit pour `enfant: 'non'`. L'absence d'information donne « prudence », jamais « oui ».

## Ce que la fiche doit dire

Âge minimum, durée, prix en famille, restrictions, ombre, toilettes, poussette, où faire une pause. Les faits vont dans `bon` de `scripts/syntheses.mjs`. `public/js/enfants.js` les affiche et regroupe ce qui manque sous « Non vérifié ». Les filtres « Avec les enfants » ne gardent qu’un fait confirmé : une absence n’est jamais un oui.

Les pauses viennent de la carte libre (parc, aire de jeux, glace, café à 700 m). Les donner comme proches, jamais comme propres ou ouvertes.

## Journée type

Une sortie le matin, retour pour la sieste vers 12 h 30, une activité courte après 15 h 30. Pas plus de 90 minutes de route d'un coup. Un seul temps fort par jour.

## Sources permises

Règles d'âge : exploitant seulement, sinon « non trouvé ». Santé : gouvernement du Canada et Société canadienne de pédiatrie. Expérience : blogues de familles, présentés comme rapportés.

## Règles contre l'invention

- Table à langer, chaise haute, gilet à sa taille : « non vérifié » sans source.
- Ne jamais donner de conseil médical, de dose ou de diagnostic. Renvoyer vers un professionnel et vers la section Urgences.
- Un gilet n'est pas une surveillance : garder « un adulte à portée de main » dans chaque fiche d'eau.
- Ne pas écrire dans le dépôt le nom, le logement ou les dates de la famille.

## Vérification

Relire la fiche à voix haute comme si on partait dans dix minutes : sait-on quand partir, quoi apporter, ce qui peut mal tourner ? Puis `npm test` et `npm run test:mobile`.
