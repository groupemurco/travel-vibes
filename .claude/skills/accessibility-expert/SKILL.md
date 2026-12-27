---
name: accessibility-expert
description: Rendre et garder Travel Vibes utilisable par tout le monde - contraste au soleil, texte agrandi, TalkBack et VoiceOver, clavier, daltonisme, mouvements réduits. À utiliser pour chaque nouveau composant, couleur, icône, galerie, onglet, feuille ou message, et avant chaque publication, même si l'accessibilité n'est pas mentionnée.
---

# Accessibilité

But : WCAG 2.2, niveau AA. Les mêmes choix servent en plein soleil, avec un enfant dans les bras ou un écran fissuré.

## Exigences

| Sujet | Règle |
|---|---|
| Contraste | 4,5 pour le texte, 3 pour le grand texte, les icônes et les contours utiles |
| Texte sur photo | Voile assez foncé pour la pire photo, pas pour la meilleure |
| Cibles | 48 px, jamais moins de 24 px avec l'espacement |
| Couleur | Toujours doublée d'un mot, d'une forme ou d'un nombre |
| Zoom | Jamais bloqué ; à 200 % aucune perte ni défilement horizontal |
| Focus | Visible, rendu à l'élément d'origine quand une feuille se ferme |
| Mouvement | `prefers-reduced-motion` respecté, y compris le défilement animé |

## Méthode

1. Commencer par le bon élément : `button` agit, `a` mène ailleurs, `dialog` recouvre, `dl` décrit. ARIA complète, ne remplace pas.
2. Donner un nom à chaque bouton d'icône. Un « ♥ » seul se lit « cœur noir ».
3. Annoncer les changements d'état avec `aria-pressed`, `aria-current` ou la zone `role="status"`.
4. Décrire une photo par ce qu'elle montre. Une image décorative a `alt=""`. Une illustration n'est jamais décrite comme une photo du lieu.
5. Marquer la langue d'un texte espagnol ou anglais avec `lang`, sinon la synthèse vocale est incompréhensible.

## Vérification

- `tests/mobile/accessibilite.spec.js` mesure contrastes, noms, cibles et débordements sur chaque écran.
- À la main : TalkBack sur une fiche complète, clavier seul, texte à 130 % et 200 %, niveaux de gris.
- Un outil automatique ne trouve qu'une partie des problèmes. Dire ce qui n'a pas été essayé avec un vrai lecteur d'écran.

## Contre l'invention

Ne jamais afficher « accessible » pour un lieu sans source. Une rampe ne prouve pas des toilettes adaptées. « Poussette : difficile » exige une raison : marches, sable, sentier.
