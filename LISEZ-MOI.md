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
- **Photos** : `node scripts/photos-commons.mjs` réunit des candidates libres de Wikimedia Commons, puis le choix et les légendes vont dans `scripts/galeries-choix.json` (lancer ensuite `galeries-choisies.mjs`, `contenu.mjs` et `version.mjs`). Auteur, licence et lien sont affichés sous chaque photo. Sans photo libre du lieu, l'application montre une photo du même genre d'endroit, étiquetée « Photo d'ambiance » partout où elle apparaît.
- **Photos d'ambiance** : 153 photos libres pour un usage commercial (Burst et Wikimedia Commons), choisies dans `scripts/ambiance-legendes.json` et préparées par `scripts/ambiance.py`. Leur crédit s'affiche dans chaque fiche.
- **Apparence** : direction « Littoral », décrite dans `.claude/skills/premium-travel-art-director/`. Tout le style tient dans `public/css/app.css`. Polices Marcellus et Figtree, licence OFL, hébergées avec l'application.

## Manger et boire

- **Quoi commander** : `scripts/gourmand.mjs`. Plats, boissons, desserts et réserves, chacun relié à une page ouverte et relue. Pas de source, pas de plat : la fiche le dit.
- **Classements** : `public/js/palmares.js`. Calculés dans le téléphone, à chaque ouverture, à partir du verdict, du nombre de sources indépendantes, de la distinction Michelin, du rapport qualité-prix, puis de tes notes. Rien n'y est écrit à la main : une nouvelle source ou une mauvaise note change l'ordre.
- **Questions de table** : `public/js/gourmand.js` répond à « où déjeuner ce matin près de… », « quoi commander ici », « jamais visité ». Les quartiers de Tulum sont dans `public/js/destination.js`.
- **Fiches incomplètes** : `scripts/completer.mjs` classe les trous par utilité (région, tout-petit, nombre de manques), puis cherche à chaque passage les heures et le menu dans le site officiel, et une photo libre dont le titre ET la position prouvent le lieu. Un plat, un prix ou un avis demande toujours une lecture humaine. Un site officiel racheté par un site de paris perd son lien.

## Google, sans carte de crédit

Règle du projet : ni abonnement, ni carte de crédit, ni risque de facturation. Vérifié dans la documentation officielle le 27 décembre 2026.

| Fonction | Sans carte ? | Usage dans le guide |
|---|---|---|
| [Liens Google Maps](https://developers.google.com/maps/documentation/urls/get-started) | Oui, sans clé ni compte | Partout : fiche, menu, prix, avis, heures ou photos manquants, recherche autour de soi |
| [Clé de démonstration](https://developers.google.com/maps/demo-key) | Oui, 100 demandes par jour puis pause | En option, dans Pratique. Google la réserve aux essais. Photos et avis des clients exclus |
| Places API, Maps Embed API, Places UI Kit avec une clé ordinaire | Non, un compte de facturation est exigé | Écartés |

Copier ou résumer les avis et les photos de Google est interdit ([conditions, article 3.2.3](https://cloud.google.com/maps-platform/terms)). Seul l'identifiant d'un lieu peut être gardé.

L'option vit dans `public/google.html`, une page isolée. Le guide s'arrête à 90 demandes par jour, à partager entre les téléphones. La clé reste sur l'appareil, hors du dépôt et des sauvegardes. Ne jamais ajouter de compte de facturation à son projet Google : elle deviendrait une clé payante. L'option n'a pas été essayée avec une vraie clé.

Chaque fiche a un bloc « Mettre sur mon GPS » (`public/js/emplacement.js`) : Google Maps en navigation, Waze, autre GPS du téléphone, position à copier. `LIEUX_MAPS` donne le nom mexicain d'un lieu, une adresse publiée avec sa source, ou le quai de départ d'un traversier. Un commerce part avec son point exact, un lieu approximatif avec son nom.

« Nouveaux lieux » fonctionne sans Google : fiches du guide, tables citées par plusieurs guides, découvertes et OpenStreetMap, triées par preuve puis par distance.

## Organiser une journée, partager, noter ses dépenses

- **Ma journée** (`public/js/concierge.js`, écran dans `journee.js`) : sorties, route, repas, sieste et retour, calculés sur le téléphone. Le calcul écarte les lieux fermés, les dernières entrées dépassées, les plages un jour d'orage et tout ce qui dépasse le budget. « Autre idée » remplace une seule étape. Un prix ou un horaire inconnu est écrit tel quel.
- **Partage** (`partage.js`) : le plan voyage dans le lien, après le dièse, donc sans compte ni serveur. Il contient des lieux, des dates et des heures. Jamais une note, un budget, un âge ou la maison. La personne qui reçoit le lien doit accepter avant tout ajout.
- **Dépenses** (`depenses.js`) : en pesos ou en dollars canadiens, avec le taux du jour gardé pour chaque montant. Elles restent sur le téléphone et suivent dans la sauvegarde.

## Sorties, comparateur, trajets et événements

- **Genres de sorties** (`public/js/genres.js`) : visiter, beach clubs, boire un verre, bien-être et sport, petits plaisirs, événements. Les fiches vérifiées à la main sont dans `scripts/sorties.mjs` ; les autres adresses viennent d'OpenStreetMap et sont annoncées comme non vérifiées.
- **Beach clubs** : la note de rapport qualité-prix est calculée par le guide avec le prix engagé, la part rendue en consommation, les services et l'accueil des enfants. Sans prix publié, il n'y a pas de note.
- **Comparer** (`comparer.js`) : trois lieux au plus. **En chemin** (`chemin.js`) : arrêts classés par détour, calculé par le serveur public OSRM (départ arrondi à 100 m), estimé s'il ne répond pas. Ces deux modules se chargent au premier toucher.
- **Événements** (`scripts/evenements.mjs`) : dates citées par une source, relues à chaque passage. Une date disparue de la page devient « à confirmer » ; une page en panne ne change rien.
- **Questions** (`envies.js`) : coucher du soleil, rapport qualité-prix, yoga demain, deux prochaines heures, soirée à deux, budget. Tout se calcule sur le téléphone, sans service payant.

## Filtres rapides, zone de la carte et bons plans

- **Filtres rapides** : « Ouvert maintenant », « À moins de 15 minutes », « Gratuit », « Avec les enfants », « Ça vaut le détour » et « Trésors cachés » (`RAPIDES` dans `public/js/etat.js`). Ils se cumulent et suivent d’une page à l’autre. Sans preuve, un lieu ne passe pas : un horaire inconnu n’est jamais « ouvert ».
- **Horaires écrits en français** : `scripts/heures-fr.mjs` les transforme pour savoir si c’est ouvert. Une phrase comprise à moitié est ignorée.
- **« Rechercher dans cette zone »** : apparaît quand on déplace la carte (`public/js/zone.js`).
- **Restaurants** : recherche par plat, budget, ambiance et rapport qualité-prix, à partir des menus et synthèses déjà lus (`public/js/tables.js`).
- **Bons plans** : `PLANS` dans `scripts/evenements.mjs`. Chaque offre a sa page source, relue automatiquement ; une offre absente de sa page passe « à confirmer ».
- **Photo d’ouverture** : `scripts/ouverture.mjs` annonce la photo du jour dans `index.html` pour qu’elle s’affiche sans attendre le code.

## Une autre destination

`public/js/destination.js` réunit ce qui est propre à la région : villes, îles, fuseaux horaires, point de départ, jours de fermeture. Une autre destination commence par ce fichier et par ses propres données dans `public/data/`.

## Ce que le guide sait trouver seul

- **Zone** : Quintana Roo, Yucatán et Campeche, selon leurs limites officielles.
- **Découvertes** : pages Wikivoyage des trois États et Wikidata. Un lieu est gardé s'il est décrit ou touristique, écarté s'il est vide, fermé, hors sujet, ou si c'est un commerce décrit il y a plus de trois ans et introuvable sur la carte.
- **Incontournable** : UNESCO, étoile Michelin ou présence dans au moins 20 éditions de Wikipédia et projets liés. **Populaire** : de 6 à 19. **Trésor caché** : décrit par une source comme calme, local, familial ou peu connu. Sans preuve, aucune étiquette.
- **Fermetures** : un lieu qui quitte OpenStreetMap ou la liste des étoiles déclenche un avertissement « à confirmer », jamais une suppression silencieuse.
- **Menus officiels** : chaque lundi, les pages des menus sont relues. Un plat retiré disparaît de la fiche, un prix que le restaurant se met à publier y apparaît avec sa date, un fichier PDF remplacé est signalé.
- **Guides qui citent une table** : 39 pages de guides relues chaque lundi, avec un lien vers chacune. Deux guides indépendants et un repère sur la carte suffisent pour proposer une nouvelle table.
- **Guides qui citent une sortie** : même règle pour les musées, parcs, animaux et activités d’enfants, avec 34 autres pages. Ces lieux s’affichent sous « Sorties repérées », pas encore évalués.
- **Agendas** : les programmes publics des villes, des salles et des organisateurs sont relus quatre fois par jour. Un événement passé ou sans date claire n’est pas affiché.
- **Couverture** : `node scripts/couverture.mjs` mesure, par ville et par genre de sortie, ce qui a une fiche vérifiée. `node scripts/couverture.mjs Bacalar` donne les trous d’une ville et des pistes avec site officiel : c’est par là que commence la prochaine recherche. Le résultat s’affiche dans Pratique, sous « Ce qui manque encore ».
- **Guide Michelin** : son site interdit la lecture automatique. Les étoiles sont comparées à la liste publique de Wikipédia ; les autres distinctions viennent de la presse et se mettent à jour à la main.
- **Non automatique** : qualité de l'eau (communiqués de Cofepris), évaluation avec un tout-petit, prix des lieux découverts.

## Activités à réserver (Amadeus, facultatif)

1. Demander un accès avec le formulaire d'Amadeus. Vérifier le tarif et le droit d'afficher les résultats dans une page publique avant d'accepter.
2. Dans le dépôt GitHub : Settings, Secrets and variables, Actions, « New repository secret ». Nom : `AMADEUS_API_KEY`. Valeur : la clé.
3. Lancer une fois « Mettre à jour et publier le guide » dans l'onglet Actions.

La clé reste dans GitHub et n'est jamais envoyée au téléphone. Vingt-six appels par semaine, un par destination. Sans clé, aucun appel n'est fait et la section reste cachée.

## Google Maps : un seul lieu

« Voir sur Google Maps » ouvre la fiche exacte quand son numéro est inscrit dans `scripts/maps-liens.json`, sinon le point exact du lieu. Il n'ouvre une recherche par nom que si le guide ne connaît pas la position précise. Pour trouver un numéro : `node scripts/verifier-maps.mjs sortie.json 1/1 activite:id,resto:id`, puis comparer le nom et l'écart avant de l'inscrire. Seul ce numéro vient de Google.

## Idées personnelles

- **Apprentissage** : `public/js/profil.js`, fonction `affinites`. Un favori ou une note d'au moins 4 pèse beaucoup, une visite un peu. Une note de 2 ou moins, ou un lieu masqué, joue contre. La page « Pour toi » montre ce qui a été compris, avec le geste qui l'a appris, et permet de l'oublier.
- **Idées du moment** : `public/js/humeurs.js`. Trois idées selon l'heure, la météo, la position et l'humeur choisie. L'humeur vaut pour la journée. Une idée sans raison lisible n'est pas montrée. La sécurité des enfants passe avant les goûts.
- **Alerte plage** : seulement si la note est haute, la baignade favorable et les sargasses connues et faibles, aujourd'hui ou demain.
- **Résumé du jour** : `resumeDuJour` dans `public/js/agenda.js`. « Nouveau » veut dire absent la dernière journée où l'application a été ouverte sur ce téléphone.
- **Rappel du matin** : facultatif et gratuit, sur Android avec l'application installée. `scripts/matin.mjs` écrit un texte par région dans `public/data/matin.json`, le même pour tous. Le téléphone lit celui de sa région quand Chrome le réveille. Chrome choisit le moment et peut sauter un jour. L'iPhone ne le permet pas sans serveur d'envoi.

## Carnet et signalements

Chaque fiche a un carnet : note, photos et « Signaler une information incorrecte ». « Mes endroits », dans Planifier, sert à en ajouter un. Tout reste sur le téléphone, photos comprises, et part dans la copie de sauvegarde de l'onglet Pratique. Un lieu signalé fermé n'est plus suggéré. Un signalement ne part sur GitHub que si la personne le touche, et il y est public.

## Photos et données mobiles

`python -I scripts/copies.py` prépare des copies légères dans `public/photos/l/`. Sur données mobiles, le guide les utilise automatiquement. Le réglage est dans Pratique. À lancer après chaque nouvelle galerie, entre deux passages de `node scripts/contenu.mjs`.

`node scripts/photos-villes.mjs 300` compare toutes les photos libres d’une ville aux noms du guide et liste les candidates à regarder. Rien n’est publié sans avoir été vu.

Après l’ajout d’une photo d’ambiance ou d’ouverture : `python -I scripts/avif.py` en prépare une copie AVIF, deux fois plus légère. Les téléphones qui ne la lisent pas reçoivent le WebP.

## Vie privée

Profil, favoris, notes, sorties et adresse de la maison restent sur le téléphone. La position arrondie (environ 100 m) est envoyée à OSRM pour le temps de route et, arrondie à 1 km, à Open-Meteo pour la météo. Le code et les données publiques ne contiennent ni nom, ni adresse. Un lien Google Maps n'envoie rien avant d'être touché. Si l'option Google est activée, le nom du lieu consulté est envoyé à Google quand son bloc est chargé.

Pour vérifier avant un envoi, écrire les mots à ne jamais publier dans `prive.txt` (un par ligne, ignoré par Git) : `npm test` échoue si l'un d'eux apparaît dans un fichier public.

## Commandes

- `npm run serve` : essai local sur http://localhost:4173
- `npm test` : tests
- `npm run test:mobile` : essais sur iPhone et Android. La première fois : `npm install`, puis `npx playwright install webkit chromium`
- `npm run collecte` : mise à jour manuelle des données
- `node scripts/mesurer.mjs` : vitesse sur un téléphone moyen et une 4G lente
- `node scripts/version.mjs` : à lancer après chaque modification de `public/`

## Skills de Claude

Le dossier `.claude/skills/` contient trois Skills officiels d'Anthropic (`frontend-design`, `webapp-testing`, `skill-creator`) et quinze propres au projet : `travel-intelligence`, `local-discovery-expert`, `review-intelligence`, `restaurant-intelligence`, `beach-intelligence`, `family-travel-expert`, `geospatial-expert`, `data-quality-expert`, `personalization-engine`, `visual-content-manager`, `premium-travel-art-director`, `mobile-ux-expert`, `mobile-pwa-expert`, `pwa-performance-expert`, `accessibility-expert`, plus `ui-ux-pro-max` de Next Level Builder. Ils servent à faire évoluer le guide ; l'application n'en dépend pas pour fonctionner.

## Faire évoluer l’application

1. Modifier `public/` ou `scripts/`, puis `node scripts/version.mjs`.
2. `npm test`, `npm run test:android`, `node scripts/verifier.mjs`.
3. Envoyer sur `main` : le site se republie seul. `node scripts/verifier.mjs <adresse>` refait le contrôle en ligne.
4. `node scripts/maj-en-ligne.mjs` prouve la mise à jour sur le site publié : `preparer` avant l’envoi, `verifier` après.

Le téléphone télécharge la nouvelle version en arrière-plan, puis l’ouvre quand l’application est cachée ou quand on touche « Ouvrir ». Aucune réinstallation. Les favoris, notes, visites et sorties sont dans la mémoire du téléphone, que la mise à jour ne touche pas. Un lieu gardé qui change de numéro est retrouvé par son nom et sa position ; s’il disparaît, il reste visible avec un avertissement (`public/js/souvenirs.js`).

Ne jamais renommer une clé `guide.*` de la mémoire locale sans écrire la conversion. Ne pas changer `id` ni `start_url` dans le manifeste : Android y verrait une autre application.
