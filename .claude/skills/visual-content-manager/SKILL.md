---
name: visual-content-manager
description: Trouver, choisir, légender et créditer les photos du guide, dessiner les cartes illustrées, ou décider qu’un lieu reste sans photo. À utiliser pour toute galerie, toute image ajoutée, remplacée, recadrée ou lente, toute photo de plat ou de restaurant et toute question de licence, même si la demande dit seulement « plus de photos ».
---

# Gestion des photos

But : montrer le vrai lieu. Une belle photo d'un autre endroit est une fausse information.

## Sources permises

1. Wikimedia Commons : CC0, domaine public, CC BY, CC BY-SA.
2. Flickr, photo sous licence libre repérée puis vérifiée sur sa page. Son moteur de recherche refuse les robots.
3. Photos fournies par la famille ou par l'établissement, avec accord écrit.

Interdites : Google Images, Instagram, TripAdvisor, site du restaurant sans accord, banque d'images présentée comme le lieu, image générée. Les photos Google se voient seulement dans Google Maps, par un lien direct.

## Méthode

1. `node scripts/photos-commons.mjs [filtre]` réunit les photos libres des catégories de Wikimedia Commons, classées par lieu par ses bénévoles. Ajouter une catégorie à la liste du script au besoin.
2. Regarder chaque candidate. Une catégorie ne prouve pas le sujet : « Beaches of Tulum » contient des photos de Cozumel. Lire le titre et la description.
3. Garder de deux à six images qui répondent à des questions différentes : à quoi ça ressemble, où l'on se baigne, comment on y accède, ce qu'on mange.
4. Inscrire le choix et la légende dans `scripts/galeries-choix.json`, puis lancer `node scripts/galeries-choisies.mjs` et `node scripts/contenu.mjs`.

## Critères de qualité

- Au moins 900 px de large, nette, sans filigrane.
- Pas de visage d'enfant reconnaissable en gros plan.
- La première image se comprend en une seconde, même recadrée en 4:3.
- Légende : ce que l'on voit, pas une promesse. Année si elle est connue.
- Auteur, licence et lien visibles sous chaque photo. C'est une obligation des licences CC BY.

## Ordre des images

1. Celle qui fait comprendre le lieu. 2. L'expérience : le plat, la baignade, l'animal. 3. L'installation : salle, terrasse, escalier. 4. Le détail qui change la décision : foule, algues, marches.

## Cartes illustrées

`public/js/images.js` dessine une carte par cuisine et par genre de sortie. Elle remplace une photo absente et sert de porte d'entrée dans les listes. Formes simples, aplats, palette du guide. Elle ne représente jamais un lieu précis et la fiche dit « illustration ».

## Photos Google

Le projet reste sans carte de crédit : les photos des clients s'ouvrent dans Google Maps, par un lien sur chaque fiche. Aucune adresse, aucun fichier et aucune description tirée d'une photo Google n'entre dans le dépôt.

## Règles contre l'invention

- Un doute sur le lieu : rejeter.
- Un plat libre de droits photographié ailleurs ne va pas dans la fiche d'un restaurant.
- Aucune photo trouvée : laisser la couverture typographique. L'application le dit clairement.

## Vérification

`npm test` vérifie licence, auteur et adresse. `npm run test:mobile` vérifie l'affichage et le défilement.
