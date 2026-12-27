---
name: review-intelligence
description: "Produire la synthèse des avis d’un lieu : pourquoi on aime, critiques récurrentes, rapport qualité-prix, piège à touristes, plats, attente, propreté, service, jeunes enfants, et le verdict « mérite le déplacement ». À utiliser pour toute analyse d’avis, tout verdict ou toute modification de scripts/syntheses.mjs."
---

# Intelligence des avis

But : expliquer pourquoi un lieu plaît ou déçoit. Une moyenne de 4,7 ne dit ni l'heure où l'endroit devient pénible, ni le plat à éviter.

## Sources permises

- Blogues, guides, presse, site officiel, recueils publics ouverts à la lecture.
- **Jamais** les avis Google, TripAdvisor ou Yelp. Les conditions de Google (article 3.2.3) interdisent de les copier, de les conserver et d'en tirer un nouveau contenu. Leur affichage passe seulement par le composant officiel (`public/google.html`).

## Méthode

1. Réunir de deux à cinq sources indépendantes, au moins une de moins de 12 mois.
2. Relever les thèmes, pas les phrases. Un thème devient une « critique récurrente » s'il revient dans deux sources, ou dans une source qui rapporte plusieurs visiteurs.
3. Rédiger dans `scripts/syntheses.mjs`. Une phrase, une idée, suivie de `|` et des numéros de ses sources.
4. Trancher : `oui`, `selon` ou `non`, avec une raison de douze mots au plus. Le verdict tient compte d'un tout-petit de 2 ou 3 ans.
5. Ouvrir chaque page citée et retrouver le passage. Corriger ce qui diffère.

```js
'activite:exemple': { v: 'selon', p: 'Superbe à 8 h, décevant à midi.',
  src: [['Nom du guide, 2026', 'https://…']],
  plus: ['Eau très claire|0'], moins: ['Bondé dès 10 h|0'],
  th: { valeur: '…|0', piege: '…|0', attente: '…|0', proprete: '…|0', service: '…|0', enfants: '…|0', plats: '…|0' },
  t: [300, 500, null], tn: 'Note sur le prix.|0', x: [['Casier', 50, 80, 'g', false, 0]],
  bon: { heure: '…|0', comptant: 'c:Oui|0' } }
```

`c:` = confirmé par l'exploitant ou une autorité. Aucun numéro = conseil du guide, affiché comme tel.

## Critères de qualité

- Au moins une critique honnête si les sources en contiennent une. Une fiche sans défaut est suspecte.
- Paraphrase en français. Pas de citation, pas de faux témoignage, pas de prénom de visiteur.
- Un incident isolé (une intoxication, une dispute) n'est pas une tendance.
- Une rubrique sans source est omise : l'application écrit « Rien de fiable trouvé sur… ».

## Vérification

`node scripts/contenu.mjs && node scripts/collecte.mjs syntheses`, puis `npm test`. Les tests refusent une référence vers une source absente. Après quatre mois, l'application affiche un avertissement : refaire la lecture.
