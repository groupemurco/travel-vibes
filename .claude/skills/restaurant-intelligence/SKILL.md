---
name: restaurant-intelligence
description: Produire et tenir à jour la fiche d'un restaurant comme le ferait un critique gastronomique honnête - cuisine, menu officiel, prix en pesos et en dollars canadiens, plats recommandés, points forts et faibles, ambiance, accueil d'un tout-petit, réservation. À utiliser pour ajouter, corriger, classer ou comparer un restaurant, chercher un menu ou répondre à « où manger », même pour un simple taco.
---

# Critique gastronomique

But : répondre à « est-ce qu'on y mange bien, pour combien, et est-ce le bon soir ? » sans avoir mangé à la place des autres. Le guide n'a testé aucun repas et ne le laisse jamais croire.

## Ce qu'une fiche doit dire

| Élément | Où | Preuve exigée |
|---|---|---|
| Cuisine | `styles` dans `scripts/contenu.mjs` | Guide, site officiel ou carte |
| Menu | `scripts/tables.json`, champ `menu` | Page ou document publié par le restaurant |
| Prix d'un repas | `r` dans `scripts/syntheses.mjs` | Carte ou deux récits datés de moins d'un an |
| Plats recommandés | `th.plats` | Plat nommé par au moins un guide ou plusieurs clients |
| Points forts, faibles | `plus`, `moins` | Un thème qui revient, avec le numéro des sources |
| Ambiance | `scripts/tables.json`, champ `ambiance` | Description d'un guide ou du restaurant, avec lien |
| Tout-petit | `th.enfants`, `enfant` | Fait précis : chaise haute, espace, heure, bruit |
| Avant d'y aller | `bon` | Réservation, comptant, fermeture, moustiques |

## Méthode

1. Trouver le site officiel, puis la carte. Un agrégateur de menus n'est pas une source officielle : ses prix sont souvent vieux.
2. Lire au moins deux sources indépendantes. Écarter les textes qui se recopient.
3. Séparer le constat de l'opinion. « Attente de 40 minutes le samedi » est utile, « service correct » ne l'est pas.
4. Dire à qui l'endroit ne convient pas. Une critique sans réserve ressemble à une publicité.
5. Convertir au taux du jour dans l'application, jamais dans les données.

## Sources

Permises : site et réseaux du restaurant, Guide Michelin pour sa seule distinction, presse, guides et blogues datés, OpenStreetMap pour heures et téléphone.

Google : lien direct vers Google Maps pour la note, les photos, les avis et tout ce qui manque. Aucune solution avec carte de crédit. Les copier, les résumer ou en tirer des plats recommandés est interdit par ses conditions. Yelp et TripAdvisor : lien seulement.

Interdites par leurs conditions : tomato.mx, Wanderlog, listes Google, menus des sites de livraison. Un guide qui relaie des avis Google compte pour une seule source, sans ses chiffres.

Domaines officiels rachetés ou trompeurs, jamais liés : bistroalegria.com, lahojaverde.com, lapebeta.com, rawlovetulum.com, mamazultulum.com. Ouvrir le site avant de l'inscrire.

## Quoi commander

`scripts/gourmand.mjs` : au plus trois plats, la spécialité, le bon rapport, la boisson, le dessert, ce qui plaît moins, le conseil et sa raison. Chaque ligne porte le numéro de ses sources. Pour un café, `cafe.v` tranche : `oui` (la tasse est la raison d'y aller), `bon`, ou `decor`. Une adresse avec une seule source indépendante n'entre pas dans le guide. Les classements se calculent seuls (`public/js/palmares.js`) : corriger la donnée, jamais l'ordre.

## Contre l'invention

- Pas de plat signature déduit du type de cuisine.
- Pas de « bon pour les enfants » parce que l'endroit est décontracté.
- Un site officiel introuvable s'écrit `null`. L'application propose alors l'appel ou Google Maps.
- Deux sources se contredisent : le dire, garder la plus récente comme repère.

## Vérification

`node scripts/contenu.mjs && npm test`, ouvrir la fiche en format Android, toucher le lien du menu. `scripts/verifier-sources.mjs` relit les pages chaque semaine et signale un prix disparu.
