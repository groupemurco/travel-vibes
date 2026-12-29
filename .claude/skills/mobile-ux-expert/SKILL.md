---
name: mobile-ux-expert
description: Concevoir ou réviser un écran de Travel Vibes pour le pouce, une seule main et le plein soleil, en format Android d'abord. À utiliser pour toute modification de navigation, de fiche, de liste, de carte, de formulaire, de geste ou de bouton, et dès qu'un écran paraît chargé, lent à comprendre ou « comme un formulaire », même si personne ne demande explicitement du design.
---

# Design UX et UI mobile

But : qu'une personne debout sur un trottoir, une main prise, trouve sa réponse sans réfléchir. Un écran qui montre tout ne répond à rien.

## Avant de dessiner

1. Écrire en une phrase la question à laquelle l'écran répond. Exemple : « Est-ce qu'on y va ? » pour une fiche, « On va où ? » pour une liste.
2. Photographier l'écran actuel en format Pixel 7 et noter ce que l'œil voit d'abord, ensuite, jamais.
3. Lister les actions par fréquence. La plus fréquente reste sous le pouce, les rares se replient.

## Règles, avec leur raison

- **La réponse avant les preuves.** Verdict, prix, trajet tiennent dans le premier écran. Les sources et tableaux viennent après, car on ne les lit que si la réponse intéresse.
- **Une action principale par écran.** Dans une fiche, c'est « Itinéraire », dans une barre fixe en bas. Deux boutons pleins côte à côte obligent à choisir.
- **Cibles de 48 px, espacées de 8 px.** Le pouce couvre environ 1 cm et l'écran bouge en marchant.
- **Au plus deux étiquettes par ligne de liste.** Au-delà, l'œil les saute toutes. Garder celle qui change la décision, mettre le reste en phrase.
- **Repères dans les longues fiches.** Onglets collants qui suivent le défilement ; la personne sait où elle est et ce qui reste.
- **Le retour d'Android ferme ce qui est ouvert**, une couche à la fois. Quitter l'application par erreur est la faute la plus irritante sur ce système.
- **Réponse visible en 100 ms** à chaque toucher : changement d'état, enfoncement, message. Sinon on touche deux fois.
- **Pas de geste caché.** Tout glissement a un équivalent visible.
- **Une feuille par question.** Pas de feuille qui ouvre une feuille, sauf fiche vers fiche, avec retour.

## Beaucoup de contenu, peu d’effort

- Trois portes au plus sur le premier écran : le temps libre, les idées rapides, tout le guide.
- Une liste s’arrête à quinze lignes, puis « En montrer plus ».
- Un filtre combinable va dans la ligne repliable « Près de moi ». Le résumé dit combien sont actifs.
- Un filtre qui masque des lieux faute de renseignement l’écrit au-dessus des résultats.

## Écriture

Verbes simples, phrase courte, mêmes mots du bouton au message de confirmation. Pas de majuscules d'étiquette, pas de points médians, pas de flèches décoratives. Un écran vide propose la prochaine action.

## Vérification

1. Captures Android de l'écran en haut, au milieu et en bas, regardées à l'œil. Un test vert ne dit pas si c'est beau.
2. Test du coup d'œil : après deux secondes, peut-on dire le nom, si ça vaut la peine et combien ça coûte ?
3. Répéter à 360 px de large et avec le texte agrandi à 130 %.
4. `npm run test:android`, puis `npm run test:iphone`.

## Contre l'invention

Ne pas remplir un vide de mise en page avec une donnée absente. « Non vérifié » se regroupe en une ligne en fin de section ; il n'occupe jamais une tuile vedette.
