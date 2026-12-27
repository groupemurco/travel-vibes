---
name: mobile-pwa-expert
description: "Développer, déboguer et tester l’application installable sur iPhone : interface tactile, hors ligne, service worker, performances, accessibilité, contrôle visuel avec Playwright. À utiliser pour toute modification de public/, tout problème d’affichage ou d’installation et avant toute publication."
---

# Application mobile iPhone

But : une application qui s'ouvre vite, se lit au soleil d'une main et marche sans réseau.

## Architecture

- `public/` : modules JavaScript natifs, sans compilation. `decision.js` aide à trancher, `fiches.js` compose la fiche, `vues.js` les listes, `google.js` l'option Google isolée.
- `public/sw.js` est **produit** par `node scripts/version.mjs`. Modifier `scripts/sw.modele.js`, puis relancer après chaque changement dans `public/`.
- Données personnelles dans `localStorage`, préfixe `guide.`. Jamais dans le dépôt.

## Critères de qualité

- Cible tactile de 44 px. Champs à 16 px ou plus, sinon Safari agrandit la page.
- Aucun débordement à 375 px. Zones sûres `env(safe-area-inset-*)`.
- La fiche répond en un écran : photo, verdict, budget, âge, route.
- Textes en français du Québec, tutoiement, une idée par phrase.
- Contraste AA, focus visible, `prefers-reduced-motion` respecté.
- Politique de sécurité stricte dans `index.html`. Tout code externe reste dans une page isolée.

## Méthode

1. Reproduire le problème avec un test ou une capture.
2. Modifier peu, garder les fonctions existantes.
3. `npm test`, puis `npm run test:mobile` (moteur WebKit, format iPhone).
4. **Regarder** les captures. Un test vert ne voit pas une photo mal cadrée.
5. `node scripts/version.mjs`, puis essai hors ligne.

## Sources permises

MDN, documentation Apple et WebKit, documentation officielle de chaque service utilisé. Vérifier la prise en charge par Safari iOS avant d'adopter une fonction.

## Règles contre l'invention

- Ne pas annoncer « fonctionne sur iPhone » après un essai simulé seulement : dire « testé en format iPhone avec WebKit ».
- Ne pas afficher un chargement réussi quand les données viennent du cache : montrer leur date.

## Limites connues de Safari

Installation par Partager, puis « Sur l'écran d'accueil ». Pas de tâche en arrière-plan fiable. Un site installé et jamais ouvert peut perdre son stockage : proposer la sauvegarde.
