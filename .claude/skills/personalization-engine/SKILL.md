---
name: personalization-engine
description: Adapter Travel Vibes à la personne qui l'utilise - âge des enfants, goûts, budget, rythme, favoris, visites, notes - sans qu'aucun renseignement ne quitte le téléphone. À utiliser pour les recommandations, « Pour toi », l'ordre des listes, l'assistant, le profil, et chaque fois qu'un texte s'apprête à parler d'une famille précise dans le code public.
---

# Personnalisation privée

But : des suggestions qui semblent écrites pour toi, à partir de données publiques identiques pour tout le monde. Le dépôt est public ; la famille ne l'est pas.

## Frontière à ne jamais franchir

| Dans le dépôt | Sur le téléphone seulement |
|---|---|
| « Convient à un tout-petit », âge minimum, poussette | Nombre et âge des enfants |
| Types de cuisine et d'activité | Goûts, favoris, notes, visites |
| Régions, coordonnées des lieux | Logement, dates du séjour, position |

Le profil vit dans `localStorage`, clé `guide.profil`. Il ne part ni dans une adresse, ni dans une requête, ni dans un journal, ni dans un test. La sauvegarde exportée le contient ; l'application le dit avant l'export.

## Méthode

1. `public/js/profil.js` lit le profil et les signaux : favoris (fort), note d'au moins 4 (fort), visite (faible), note de 2 ou moins (négatif).
2. Il calcule des affinités par type et par cuisine, puis un score. La sécurité passe d'abord : une activité déconseillée à l'âge choisi n'est jamais remontée, quel que soit le goût.
3. Il renvoie toujours une raison lisible : « Parce que tu as aimé Hartwood ». Sans raison à montrer, pas de recommandation personnelle.
4. Il garde de la variété : pas plus de deux lieux du même type dans « Pour toi ».
5. Un déjà visité descend, il ne disparaît pas.

## Critères de qualité

- Sans profil, l'application reste complète et neutre.
- Le réglage prend moins de 30 secondes, chaque question se saute, tout s'efface en un toucher.
- Changer un goût change visiblement les suggestions.

## Contre l'invention

Ne pas déduire un âge, une allergie, un budget ou une religion. Ne pas écrire « les familles comme la tienne ». Un signal faible donne une suggestion modeste.

## Vérification

`tests/profil.test.js` couvre sécurité, raison, variété et absence de profil. Avant chaque publication : `npm run confidentiel`, qui cherche dans tout le dépôt suivi par git les prénoms, âges précis, logement, dates, courriels et clés.
