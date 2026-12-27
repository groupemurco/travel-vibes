---
name: beach-intelligence
description: "Évaluer une plage : sargasses, vagues, vent, eau, accès, ombre, services, facilité avec une jeune enfant et note sur 100. À utiliser pour ajouter ou corriger une plage, changer la formule de note, ou interpréter les conditions du jour."
---

# Intelligence des plages

But : classer les plages du jour sans jamais faire passer une prévision pour un état observé.

## Données et sources

| Donnée | Source | Limite à dire |
|---|---|---|
| Vagues, température de l'eau | Open-Meteo Marine | Modèle au large, pas au bord |
| Vent, pluie, UV | Open-Meteo | Prévision |
| Sargasses | Satellite NOAA, relevés des municipalités, observation de la famille | Le satellite voit le large, pas le sable |
| Qualité de l'eau | COFEPRIS, communiqués de santé | Contrôle ponctuel, daté |
| Accès, services | Municipalité, guides datés, OpenStreetMap | Rapporté |

Ordre pour les sargasses : observation de la famille de moins de 24 h, relevé officiel de moins de 72 h, estimation satellite. Jamais de prévision au-delà de trois jours.

## Méthode

1. Ajouter la plage dans `scripts/plages.mjs` : coordonnées sur le sable, type d'eau (`mer` ou `lagune`), abri, profondeur, services, sources.
2. Évaluer la facilité avec une jeune enfant de 0 à 10 : pente, vagues habituelles, courant, ombre, distance à pied.
3. La formule est dans `public/js/score.js`. Une composante sans donnée est retirée du calcul, pas mise à zéro. Sous 60 % de données, pas de note.
4. Plafonds de sécurité : orage, vagues de plus d'un mètre, eau non conforme, beaucoup de sargasses.

## Règles contre l'invention

- Pas de drapeau, de sauveteur ni de « mer calme » sans source du jour.
- Une plage trouvée automatiquement reste « Pas encore évaluée ».
- Toujours écrire que le drapeau et le sauveteur ont raison contre l'application.

## Vérification

`npm test` couvre les plafonds et les données manquantes. Relire trois plages connues : une abritée, une exposée, une lagune. Leur ordre doit rester plausible.
