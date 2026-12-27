---
name: pwa-performance-expert
description: Mesurer et accélérer Travel Vibes sur un téléphone Android moyen avec un réseau mexicain inégal - poids, images, polices, carte, service worker, hors ligne, fluidité. À utiliser dès qu'un écran tarde, qu'un fichier de données grossit, qu'une bibliothèque ou une image est ajoutée, et avant chaque publication.
---

# Performance d'une application web installable

But : utile en moins de trois secondes sur une connexion 3G rapide, et instantané ensuite, même sans réseau.

## Budgets

| Mesure | Cible | Pourquoi |
|---|---|---|
| Premier contenu, Android bridé 4 fois, réseau 1,6 Mbit/s | 2,5 s | Au-delà, on retourne à Google Maps |
| Deuxième ouverture | 1 s | Tout vient du cache |
| Décalage de mise en page | 0,1 | Un bouton qui bouge fait toucher à côté |
| Réponse à un toucher | 200 ms | Seuil où l'appli paraît lente |
| Code et styles, compressés | 120 Ko sans la carte | La carte se charge à la demande |

## Méthode

1. Mesurer avant de toucher : `node scripts/mesurer.mjs` ouvre l'application avec un processeur et un réseau bridés, puis affiche les temps.
2. Corriger la cause la plus lourde d'abord. L'ordre habituel : script bloquant, gros JSON lu au départ, image trop grande, police.
3. Remesurer dans les mêmes conditions, trois fois. Un gain plus petit que l'écart entre deux mesures n'en est pas un.

## Règles

- MapLibre se charge à la première ouverture de la carte.
- Les commerces (`lieux.json`) et découvertes se chargent après le premier écran.
- Une image a toujours une place réservée, une largeur demandée adaptée à l'écran et `loading="lazy"` sous la ligne de flottaison. La première garde la priorité.
- Largeurs de miniatures permises par Wikimedia : 330, 500, 960, 1280. Une autre largeur est refusée.
- Le service worker garde la coquille et les données. Il n'intercepte jamais `google.html` : ses conditions interdisent la mise en cache.
- `node scripts/version.mjs` après chaque changement dans `public/`, sinon l'ancienne version reste servie.

## Vérification

Mode avion après une première ouverture, dans Chrome Android : accueil, fiche, carte déjà vue. Puis `npm run test:android`.

## Contre l'invention

Ne jamais annoncer un temps non mesuré, ni confondre la mesure en laboratoire avec un vrai téléphone sur place. Dire dans quelles conditions le chiffre a été obtenu.
