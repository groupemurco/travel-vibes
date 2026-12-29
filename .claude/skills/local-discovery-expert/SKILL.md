---
name: local-discovery-expert
description: Trouver ce que les grands guides oublient dans la péninsule du Yucatán - événements, ateliers, marchés, aires de jeux, cours, petits plaisirs du quotidien - et suivre les villes et catégories mal couvertes. À utiliser pour élargir le guide, ajouter une source d’événements, chercher dans une nouvelle ville ou un village, répondre à « quoi faire ici ce soir » ou « il manque des choses à tel endroit ».
---

# Découverte locale

But : qu’une heure libre près de chez soi trouve une bonne réponse, pas seulement une grande excursion. Une découverte n’a de valeur que si quelqu’un peut ouvrir la page qui la prouve.

## Par où commencer

1. `node scripts/couverture.mjs` : lire les trous les plus importants. Travailler celui du haut, pas celui qui amuse.
2. Regarder ce que la carte libre a déjà pour cette ville : `public/data/lieux.json`.
3. Chercher en espagnol, avec le nom de la ville : `taller de cerámica Valladolid Yucatán`, `cartelera cultural Campeche`, `parque infantil Chetumal`. L’anglais ne montre que ce qui vise les touristes.
4. Ouvrir la page, noter la source et la date. Écrire la fiche avec `travel-intelligence`, juger l’âge avec `family-travel-expert`.
5. Relancer la couverture : le trou doit avoir bougé.

## Où chercher

| Quoi | Source | Attention |
|---|---|---|
| Événements du Yucatán | yucatantoday.com/eventos | Lu chaque jour par `scripts/agendas.mjs` |
| Événements de Tulum | tulumnow.com/events | Ne montre que la prochaine date |
| Concerts et spectacles | vamoseventos.com | Sa page « Valladolid » est celle d’Espagne ; prix peu fiables |
| Culture publique | sic.cultura.gob.mx, sites municipaux | Certains refusent les robots : on lit à la main, on ne contourne pas |
| Lieux du quotidien | OpenStreetMap | Aucun avis : dire que ce n’est pas vérifié |

Google Maps, Yelp et TripAdvisor : liens seulement. Affiches en image : lien seulement.

## Ajouter une source automatique

Lire `robots.txt`, puis les conditions du site. Écrire un lecteur dans `scripts/agendas.mjs` qui rend `null` pour chaque champ absent. L’essayer sur une page enregistrée, l’ajouter aux tests avec un cas en panne. Une source en panne garde ses derniers événements à venir.

## Critères de qualité

- Un lieu ajouté répond à : pour qui, quand, combien, et pourquoi y aller plutôt qu’ailleurs.
- Une fête datée porte l’année en cours sur la page citée. Sinon « Date à confirmer ».
- Une ville sans fiche vaut mieux qu’une fiche recopiée d’un résumé de recherche.

## Contre l’invention

Un extrait de moteur de recherche n’est pas une preuve. « Tous les samedis » exige que la page le dise. Une ville, une heure ou un prix absents restent absents.
