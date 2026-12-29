---
name: geospatial-expert
description: Cartes, positions, distances, trajets, fuseaux horaires et liens Google Maps de Travel Vibes. À utiliser pour placer ou corriger un point, comprendre une distance ou un temps de route étrange, ajouter une île, un quai ou une région, modifier la carte, le mode « En chemin », la géolocalisation ou les boutons « Voir sur Google Maps » et « Itinéraire ».
---

# Expert géospatial

But : qu’un point mène à la bonne porte et qu’un temps de route soit tenable avec un enfant dans l’auto.

## Où vit quoi

| Sujet | Fichier |
|---|---|
| Régions, îles, quais, limite de fuseau | `public/js/destination.js` |
| Distances, temps de route, heure locale | `public/js/geo.js` |
| Carte et regroupements | `public/js/carte.js` |
| Trajet avec détour raisonnable | `public/js/chemin.js` |
| Liens vers les fiches Google Maps | `scripts/collecte.mjs liens`, `public/js/etat.js` |

## Règles

- **Deux liens distincts.** « Voir sur Google Maps » ouvre un seul lieu, jamais une liste : la fiche directe (`?cid=`) inscrite dans `scripts/maps-liens.json`, sinon le point exact. « Itinéraire » ouvre la navigation. Un bouton ne fait jamais l’autre.
- **Trouver un lien direct** : `node scripts/verifier-maps.mjs sortie.json 1/1 activite:id,resto:id`, regarder le nom et l’écart, puis inscrire le numéro. Seulement pour les fiches du guide et les commerces du quotidien, jamais en masse. On garde le numéro du lien, rien d’autre de Google.
- **Position de l’établissement**, pas de la ville. Sans position précise : `approx: true`, et l’application n’affiche ni distance courte ni temps de marche.
- **Les îles se rejoignent en bateau.** Aucun temps de route vers Cozumel, Isla Mujeres ou Holbox : on mène au quai.
- **Deux heures officielles.** Le Quintana Roo est à l’heure de Cancún, le Yucatán et Campeche une heure plus tôt. Une heure d’ouverture se lit avec `fuseau(lieu)`.
- **Estimation, pas promesse.** Les minutes viennent d’une courbe calée sur des trajets OSRM. Google Maps donne le trafic réel.
- Coordonnées en latitude, longitude, cinq décimales. Un signe inversé envoie en Chine.

## Vérifier un point

1. Comparer deux sources : OpenStreetMap et le site de l’établissement. Écart de plus de 200 m : ouvrir la carte et regarder l’entrée.
2. Lire `regionDe(point)` : la région doit être celle attendue.
3. Toucher les deux boutons dans l’application et lire l’adresse ouverte.
4. `npm test`, puis `npm run test:android` pour la carte.

## Coût et vie privée

Carte MapLibre et tuiles libres, sans clé. Aucun géocodage payant. La position GPS reste dans le téléphone : elle ne part que vers la météo et, si on touche « Itinéraire », vers Google Maps.

## Contre l’invention

Un lieu introuvable n’est pas posé au centre de la ville sans le dire. Une route fermée ou un traversier ne se déduisent pas : lien vers la source.
