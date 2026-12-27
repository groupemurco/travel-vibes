---
name: data-freshness
description: "Garder les données du guide à jour et dater chaque information : collectes hébergées, contrôle hebdomadaire des sources, vieillissement, pannes. À utiliser pour ajouter une source automatique, comprendre un statut périmé, modifier .github/workflows/guide.yml ou scripts/collecte.mjs."
---

# Fraîcheur des données

But : que l'application reste juste pendant des mois sans qu'un ordinateur personnel soit allumé, et qu'elle avoue son âge quand elle vieillit.

## Rythme

| Donnée | Rythme | Où | Signal de vieillissement |
|---|---|---|---|
| Météo, mer | À l’ouverture | Téléphone | Confiance « faible » après 24 h |
| Sargasses, presse, cyclones, taux | 4 fois par jour | GitHub Actions | Date affichée dans « État des données » |
| Lieux, villes, liens, découvertes, prix, sources des avis | Lundi | GitHub Actions | Date affichée, activités réservables retirées après 30 jours |
| Synthèses d'avis et galeries | Relecture humaine | Dépôt | Alerte dans la fiche après 4 mois |

## Principes

1. Une source en panne ne vide jamais un fichier : garder le dernier bon et noter l'échec dans `statut.json`.
2. Une réponse beaucoup plus petite que la précédente est refusée.
3. Un contrôle automatique confirme ou met en doute. Il ne réécrit ni prix ni avis.
4. Une page illisible ou refusée (403, `robots.txt`) ne prouve rien : l'ancien état reste.
5. Chaque valeur affichée porte sa date de vérification.

6. Trois échecs de suite ou un retard ouvrent une alerte GitHub (`scripts/surveillance.mjs`). Les délais tolérés sont dans `public/js/fraicheur.js`, seul endroit à modifier.

## Ajouter une source

- Vérifier licence, limite de requêtes et coût. Une source payante demande l'accord explicite du propriétaire avant toute activation.
- Écrire une fonction dans `scripts/collecte.mjs`, avec délai maximal, réessai limité et agent `guide-riviera-pwa/1.0`, sans donnée personnelle.
- L'ajouter au flux `.github/workflows/guide.yml`, à `public/js/donnees.js`, à `scripts/sw.modele.js` et à `DELAIS` et `NOMS` dans `public/js/fraicheur.js`.
- Écrire un test du cas « source en panne ».

## Règles contre l'invention

- Pas de valeur par défaut qui ressemble à une mesure.
- Ne jamais avancer une date de vérification sans avoir relu la source.
- Pas de texte produit par un modèle publié sans relecture.

## Vérification

`node scripts/collecte.mjs <tâche>` deux fois de suite, puis couper le réseau et recommencer : le fichier doit survivre. Finir par `npm test`.
