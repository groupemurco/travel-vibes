# Travel Vibes

Guide de la Riviera Maya et du Yucatán. Application web installable sur Android et iPhone. Aucun serveur, aucune clé, aucun abonnement.

## Mise en ligne (gratuite)

1. Créer un compte sur github.com, puis un dépôt **public** vide. L'hébergement gratuit de GitHub Pages exige un dépôt public.
2. Dans le dépôt : Settings, Pages, Source, choisir « GitHub Actions ».
3. Envoyer ce dossier dans le dépôt, branche `main`. La publication part toute seule.
4. iPhone : ouvrir l'adresse dans Safari, toucher Partager, puis « Sur l'écran d'accueil ». Android : ouvrir dans Chrome, menu à trois points, « Ajouter à l'écran d'accueil », « Installer ».

## Mises à jour automatiques

Le fichier `.github/workflows/guide.yml` lance la collecte :

- quatre fois par jour : sargasses, avis du Canada, presse, cyclones, taux, puis une partie des traductions (limite gratuite de 5 000 caractères par jour) ;
- chaque lundi : commerces et plages des trois États, nouveaux lieux, lieux disparus de la carte, découvertes, étoiles Michelin, liens officiels, relecture des prix à la source, horaires et téléphones, relecture des pages citées par les synthèses d'avis.

`.github/workflows/mobile.yml` teste l'application sur iPhone (WebKit) et Android (Chromium) à chaque changement de code et garde les captures 14 jours.

### Surveillance

- Chaque source garde sa dernière réussite, sa dernière erreur et le nombre d'échecs de suite (`statut.json`). Les 60 derniers passages sont dans `journal.json`.
- L'accueil affiche l'âge des données. Pratique, « État des données », montre le détail et le journal.
- `scripts/surveillance.mjs` ouvre une alerte (issue) sur GitHub après trois échecs de suite ou un retard, la met à jour, puis la ferme au retour à la normale. GitHub prévient par courriel la personne qui suit le dépôt.
- `.github/workflows/surveillance.yml` relit chaque matin le site publié, comme un téléphone.
- Les titres de presse sont traduits de l'espagnol. Sans traduction, le téléphone essaie une fois lui-même, sinon le titre original reste.

La météo et la mer sont lues par le téléphone à l'ouverture. Si une source échoue, la dernière donnée est gardée avec sa date.

Les prix, horaires et textes des fiches sont rédigés dans `scripts/contenu.mjs`, `scripts/plages.mjs` et `public/js/pratique.js`. Le système signale un prix que sa source n'affiche plus, mais ne le remplace jamais par un prix deviné.

## Fiches de décision

- **Synthèses d'avis** : `scripts/syntheses.mjs`. Rédigées à la main à partir de blogues, de guides, de la presse et des sites officiels. Chaque phrase renvoie à ses sources. L'application distingue « Confirmé », « Rapporté » et « Conseil du guide ». Un lieu sans assez de sources affiche « Pas encore de verdict ».
- **Budget** : adulte, enfant, frais obligatoires et facultatifs, total pour le groupe réglé dans le profil, en pesos et en dollars canadiens. Un tarif enfant introuvable est écrit « À confirmer » et reste hors du total.
- **Contrôle du lundi** : `scripts/verifier-sources.mjs` rouvre les pages citées et cherche les montants. Il confirme ou met en doute, sans jamais réécrire un avis ni un prix. Une synthèse de plus de quatre mois affiche un avertissement.
- **Restaurants** : menus officiels, site et ambiance dans `scripts/tables.json`, avec la page lue pour chaque ligne. Sans menu officiel, la fiche le dit et propose une recherche.
- **Personnalisation** : `public/js/profil.js`. Groupe, âges, goûts et rythme restent dans le téléphone. Aucune valeur de départ ne décrit une personne réelle.
- **Photos** : `node scripts/photos-commons.mjs` réunit des candidates libres de Wikimedia Commons, puis le choix et les légendes vont dans `scripts/galeries-choix.json` (lancer ensuite `galeries-choisies.mjs`, `contenu.mjs` et `version.mjs`). Auteur, licence et lien sont affichés sous chaque photo. Sans photo libre du lieu, la fiche garde une couverture en couleur et le dit.

## Photos et avis Google (facultatif, désactivé)

Évaluation faite le 26 décembre 2026 dans la documentation officielle.

| Question | Réponse |
|---|---|
| Copier ou résumer les avis et photos Google ? | Interdit : pas d'extraction, pas de conservation, pas de contenu dérivé ([conditions, article 3.2.3](https://cloud.google.com/maps-platform/terms)). Seul l'identifiant du lieu peut être gardé. |
| Places API avec notre carte ? | Interdit avec une carte qui n'est pas de Google ([conditions propres aux services](https://cloud.google.com/maps-platform/terms/maps-service-terms)). |
| Solution permise | Places UI Kit, le composant officiel, utilisable avec ou sans carte Google. Il montre photos, note, prix, horaires, affluence, avis et résumé d'avis de Google. |
| Coût du composant | 10 000 demandes gratuites par mois, puis 1 $ US par 1 000 ([tarifs](https://developers.google.com/maps/billing-and-pricing/pricing)). Une carte de crédit est exigée. |
| Coût avec avis du plus récent au plus ancien | [Composant avancé](https://developers.google.com/maps/documentation/javascript/places-ui-kit/advanced-place-details) : 5 000 gratuites par mois, puis 5 $ US par 1 000. Le seul utilisé pour les fiches. Une recherche de nouveaux lieux emploie le composant simple. |
| Essai sans carte de crédit | [Clé de démonstration](https://developers.google.com/maps/demo-key) : 100 demandes par jour, pour essayer seulement. Photos et avis des visiteurs peuvent manquer. |
| Coût de l'API brute | 25 $ US par 1 000 fiches avec avis et 7 $ US par 1 000 photos, après 1 000 gratuites de chaque. Écartée. |
| Statut | Produit encore expérimental chez Google : il peut changer. |

Le composant est prêt dans `public/google.html`, une page isolée. Sans clé, rien n'est envoyé à Google. Avec une clé, il se charge quand son bloc devient visible dans une fiche. L'écran « Nouveaux lieux » cherche autour de l'endroit choisi, une demande par recherche, et ne garde que l'identifiant et un nom écrit à la main. La clé reste sur l'appareil, hors du dépôt et des sauvegardes.

Trois freins contre les frais :

1. L'application s'arrête à 4 600 demandes par mois et 150 par jour, à partager entre les téléphones qui utilisent la clé (réglage dans Pratique, deux par défaut). Le plafond compte toutes les demandes ensemble, sous la plus petite part gratuite. Aucun bouton ne permet de le dépasser. Les jours suivent l'heure du Pacifique, comme chez Google.
2. Dans Google Cloud, une limite de 150 par jour est le seul vrai plafond. La documentation ne confirme pas qu'elle existe pour Places UI Kit : à vérifier dans la page Quotas avant de créer la clé. Le compte d'essai gratuit de 90 jours n'est jamais facturé sans passage volontaire au compte payant. Une alerte ne suffit pas : une [alerte de budget](https://developers.google.com/maps/billing-and-pricing/manage-costs) prévient mais ne coupe rien.
3. La clé est [restreinte](https://developers.google.com/maps/api-security-best-practices) à l'adresse du site et aux seules API utilisées.

Les étapes sont écrites dans Pratique, « Photos et avis Google ». Google exige une page publique de conditions et de confidentialité : `public/confidentialite.html`. L'ensemble n'a pas été essayé avec une vraie clé.

## Ce que le guide sait trouver seul

- **Zone** : Quintana Roo, Yucatán et Campeche, selon leurs limites officielles.
- **Découvertes** : pages Wikivoyage des trois États et Wikidata. Un lieu est gardé s'il est décrit ou touristique, écarté s'il est vide, fermé, hors sujet, ou si c'est un commerce décrit il y a plus de trois ans et introuvable sur la carte.
- **Incontournable** : UNESCO, étoile Michelin ou présence dans au moins 20 éditions de Wikipédia et projets liés. **Populaire** : de 6 à 19. **Trésor caché** : décrit par une source comme calme, local, familial ou peu connu. Sans preuve, aucune étiquette.
- **Fermetures** : un lieu qui quitte OpenStreetMap ou la liste des étoiles déclenche un avertissement « à confirmer », jamais une suppression silencieuse.
- **Guide Michelin** : son site interdit la lecture automatique. Les étoiles sont comparées à la liste publique de Wikipédia ; les autres distinctions viennent de la presse et se mettent à jour à la main.
- **Non automatique** : qualité de l'eau (communiqués de Cofepris), évaluation avec un tout-petit, prix des lieux découverts.

## Activités à réserver (Amadeus, facultatif)

1. Demander un accès avec le formulaire d'Amadeus. Vérifier le tarif et le droit d'afficher les résultats dans une page publique avant d'accepter.
2. Dans le dépôt GitHub : Settings, Secrets and variables, Actions, « New repository secret ». Nom : `AMADEUS_API_KEY`. Valeur : la clé.
3. Lancer une fois « Mettre à jour et publier le guide » dans l'onglet Actions.

La clé reste dans GitHub et n'est jamais envoyée au téléphone. Vingt-six appels par semaine, un par destination. Sans clé, aucun appel n'est fait et la section reste cachée.

## Vie privée

Profil, favoris, notes, sorties et adresse de la maison restent sur le téléphone. La position arrondie (environ 100 m) est envoyée à OSRM pour le temps de route et, arrondie à 1 km, à Open-Meteo pour la météo. Le code et les données publiques ne contiennent ni nom, ni adresse. Si l'option Google est activée, le nom du lieu consulté est envoyé à Google quand le bloc Google s'affiche.

Pour vérifier avant un envoi, écrire les mots à ne jamais publier dans `prive.txt` (un par ligne, ignoré par Git) : `npm test` échoue si l'un d'eux apparaît dans un fichier public.

## Commandes

- `npm run serve` : essai local sur http://localhost:4173
- `npm test` : tests
- `npm run test:mobile` : essais sur iPhone et Android. La première fois : `npm install`, puis `npx playwright install webkit chromium`
- `npm run collecte` : mise à jour manuelle des données
- `node scripts/mesurer.mjs` : vitesse sur un téléphone moyen et une 4G lente
- `node scripts/version.mjs` : à lancer après chaque modification de `public/`

## Skills de Claude

Le dossier `.claude/skills/` contient trois Skills officiels d'Anthropic (`frontend-design`, `webapp-testing`, `skill-creator`) et treize propres au projet : `travel-research`, `review-intelligence`, `restaurant-intelligence`, `beach-intelligence`, `family-travel-expert`, `personalization-engine`, `visual-content-manager`, `premium-travel-app-designer`, `mobile-ux-ui-designer`, `mobile-pwa-expert`, `pwa-performance-expert`, `accessibility-expert`, `data-freshness`. Ils servent à faire évoluer le guide ; l'application n'en dépend pas pour fonctionner.

## Faire évoluer l’application

1. Modifier `public/` ou `scripts/`, puis `node scripts/version.mjs`.
2. `npm test`, `npm run test:android`, `node scripts/verifier.mjs`.
3. Envoyer sur `main` : le site se republie seul. `node scripts/verifier.mjs <adresse>` refait le contrôle en ligne.
4. `node scripts/maj-en-ligne.mjs` prouve la mise à jour sur le site publié : `preparer` avant l’envoi, `verifier` après.

Le téléphone télécharge la nouvelle version en arrière-plan, puis l’ouvre quand l’application est cachée ou quand on touche « Ouvrir ». Aucune réinstallation. Les favoris, notes, visites et sorties sont dans la mémoire du téléphone, que la mise à jour ne touche pas. Un lieu gardé qui change de numéro est retrouvé par son nom et sa position ; s’il disparaît, il reste visible avec un avertissement (`public/js/souvenirs.js`).

Ne jamais renommer une clé `guide.*` de la mémoire locale sans écrire la conversion. Ne pas changer `id` ni `start_url` dans le manifeste : Android y verrait une autre application.
