---
name: visual-content-manager
description: Trouver, choisir, légender et créditer les photos du guide, choisir une photo d’ambiance honnête quand un lieu n’en a pas. À utiliser pour toute galerie, toute image ajoutée, remplacée, recadrée ou lente, toute photo de plat ou de restaurant et toute question de licence, même si la demande dit seulement « plus de photos ».
---

# Gestion des photos

But : montrer le vrai lieu. Une belle photo d'un autre endroit est une fausse information.

## Sources permises

1. Wikimedia Commons : CC0, domaine public, CC BY, CC BY-SA.
2. Flickr, photo sous licence libre repérée puis vérifiée sur sa page. Son moteur de recherche refuse les robots.
3. Photos fournies par la famille ou par l'établissement, avec accord écrit.

Interdites : Google Images, Instagram, TripAdvisor, site du restaurant sans accord, banque d'images présentée comme le lieu (une photo de banque libre ne sert que d'ambiance, étiquetée), image générée. Les photos Google se voient seulement dans Google Maps, par un lien direct.

## Méthode

1. `node scripts/photos-commons.mjs [filtre]` réunit les photos libres des catégories de Wikimedia Commons, classées par lieu par ses bénévoles. Ajouter une catégorie à la liste du script au besoin. Puis `node scripts/photos-villes.mjs 300` compare toutes les photos d’une ville aux noms du guide : c’est ce qui trouve le plus de vraies photos. Attention aux homonymes (deux « Cenote Azul »).
2. Regarder chaque candidate. Une catégorie ne prouve pas le sujet : « Beaches of Tulum » contient des photos de Cozumel. Lire le titre et la description.
3. Garder de deux à six images qui répondent à des questions différentes : à quoi ça ressemble, où l'on se baigne, comment on y accède, ce qu'on mange.
4. Inscrire le choix et la légende dans `scripts/galeries-choix.json`, puis lancer `node scripts/galeries-choisies.mjs`, `python -I scripts/copies.py` (copies légères pour les données mobiles) et `node scripts/contenu.mjs`.

Wikimedia limite le rythme : une demande à la fois, 6 s entre deux, arrêt au deuxième refus (429). Une photo à moins de 300 m ne prouve pas le lieu : il faut aussi son nom, une enseigne ou une description. Toute nouvelle photo d'ambiance passe par `python -I scripts/avif.py`.

## Critères de qualité

- Au moins 900 px de large, nette, sans filigrane.
- Pas de visage d'enfant reconnaissable en gros plan.
- La première image se comprend en une seconde, même recadrée en 4:3.
- Légende : ce que l'on voit, pas une promesse. Année si elle est connue.
- Auteur, licence et lien visibles sous chaque photo. C'est une obligation des licences CC BY.

## Ordre des images

1. Celle qui fait comprendre le lieu. 2. L'expérience : le plat, la baignade, l'animal. 3. L'installation : salle, terrasse, escalier. 4. Le détail qui change la décision : foule, algues, marches.

## Photos d'ambiance

Quand un lieu n'a aucune vraie photo libre, l'application montre une photo du même genre d'endroit et écrit « Photo d’ambiance » dessus, dans la liste comme dans la fiche. La fiche ajoute ce que l'image montre et « Ce n’est pas [le lieu] ».

- Banque : `scripts/ambiance-legendes.json` (thème, photo, légende). Un `1` après la légende veut dire que la photo montre un endroit précis : elle sert aux rubriques, jamais à la fiche d'un autre lieu.
- Production : `python -I scripts/ambiance.py <originaux> <retenues.json> [credits.json]` écrit les deux tailles, `public/js/ambiance.js` et les crédits `public/data/ambiance.json`.
- Sources : Wikimedia Commons et Burst (usage commercial gratuit). Pas d'image générée, pas de photo de magazine, pas d'établissement reconnaissable.
- Style et choix : voir le skill `premium-travel-art-director`.

## Photos Google

Le projet reste sans carte de crédit : les photos des clients s'ouvrent dans Google Maps, par un lien sur chaque fiche. Aucune adresse, aucun fichier et aucune description tirée d'une photo Google n'entre dans le dépôt.

## Règles contre l'invention

- Un doute sur le lieu : rejeter.
- Un plat libre de droits photographié ailleurs ne va pas dans la fiche d'un restaurant.
- Aucune photo trouvée : photo d'ambiance étiquetée. Ne jamais retirer l'étiquette.

## Vérification

`npm test` vérifie licence, auteur et adresse. `npm run test:mobile` vérifie l'affichage et le défilement.
