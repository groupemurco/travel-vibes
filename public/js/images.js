// Les images du guide. Une vraie photo du lieu passe toujours en premier. Sans elle, une photo d'ambiance libre de droits
// montre le genre d'endroit, et l'écran l'écrit dessus : elle ne prétend jamais montrer le lieu.
import { h } from './ui.js';
import { D } from './donnees.js';
import { tous } from './etat.js';
import { hache } from './geo.js';
import THEMES, { LIEUX } from './ambiance.js';
export { THEMES };

const STYLE = [['pizza', 'pizza'], ['asiatique', 'bao'], ['sushi', 'sushi'], ['steakhouse', 'feu'], ['argentin', 'feu'], ['tacos', 'taco'], ['fruits de mer', 'mer'], ['déjeuner', 'dejeuner'], ['gastronomique', 'table'], ['végétal', 'nopal'], ['mexicain', 'mole'], ['italien', 'pates'], ['romantique', 'table'], ['familial', 'partage']];
const PETIT = { 'bols et jus': 'jus', 'café': 'cafe', boulangerie: 'patisserie', glaces: 'paleta', italien: 'pates' }; // Un café se reconnaît à son premier genre.
const TYPE = [['yoga', 'lotus'], ['massage', 'galets'], ['gym', 'haltere'], ['padel', 'raquette'], ['jus', 'jus'], ['chocolat', 'chocolat'], ['poterie', 'vase'], ['cuisine', 'mole'], ['velo', 'velo'], ['beachclub', 'club'], ['musique', 'notes'], ['coucher', 'soleil'], ['rooftop', 'cocktail'], ['danse', 'notes'], ['soiree', 'cocktail'], ['cafe', 'cafe'], ['jeux', 'balancoire'], ['parcaqua', 'piscine'], ['promenade', 'feuille'], ['cenote', 'cenote'], ['ruines', 'ruines'], ['animaux', 'tortue'], ['nautique', 'bateau'], ['plage', 'plage'], ['culture', 'eglise']];
const LIEU = { resto: 'mole', cafe: 'cafe', glace: 'paleta', boulangerie: 'patisserie', douceur: 'patisserie', fruiterie: 'fruits', marche: 'fruits', bio: 'fruits', supermarche: 'epicerie', depanneur: 'epicerie', cenote: 'cenote', bar: 'cocktail', nuit: 'notes', spectacle: 'notes', jus: 'jus', yoga: 'lotus', spa: 'galets', gym: 'haltere', padel: 'raquette', tennis: 'raquette', club: 'club', velo: 'velo', jeux: 'balancoire', artisanat: 'vase', atelier: 'vase', plage: 'plage', musee: 'eglise', zoo: 'tortue', nautique: 'bateau', jeuxint: 'balancoire', ferme: 'tortue', piscine: 'piscine', eauparc: 'piscine', cinema: 'notes', golf: 'feuille', equitation: 'feuille' };
const premier = (l, v) => l.find(([k]) => v?.includes(k))?.[1];
export function themeDe(o) {
  if (o.type === 'resto') return PETIT[o.x.styles[0]] ?? premier(STYLE, o.x.styles) ?? 'table';
  if (o.type === 'activite') { if (/^march[eé]/i.test(o.nom)) return 'fruits'; const t = premier(TYPE, o.x.types) ?? 'feuille'; return t === 'club' && o.x.club?.piscine ? 'piscine' : t; }
  if (o.type === 'plage' || o.c === 'plage') return 'plage';
  if (o.type === 'decouverte') { const t = `${o.x.cat ?? ''} ${o.nom} ${o.x.k ?? ''}`; return o.g === 'manger' ? (/taco/i.test(t) ? 'taco' : /sushi/i.test(t) ? 'sushi' : /fish|sea|maris/i.test(t) ? 'mer' : 'mole') : o.g === 'boire' ? 'cafe' : o.g === 'acheter' ? 'vase' : /c[eé]note/i.test(t) ? 'cenote' : /arch|maya|ruin/i.test(t) ? 'ruines' : /beach|playa/i.test(t) ? 'plage' : 'feuille'; }
  return LIEU[o.c] ?? 'feuille';
}
// Une photo prise dans un endroit précis illustre une rubrique, jamais la fiche d'un autre endroit.
// Un cenote sans photo à lui montre la forêt qui y mène, jamais une rue.
const REPLI = { cenote: ['walking-through-mexican-jungle'] };
const neutres = (k) => { if (REPLI[k]) return REPLI[k]; const l = (THEMES[k] ?? []).filter((x) => !LIEUX.has(x)); return l.length ? l : THEMES.feuille; };
// Deux voisins sans photo ne reçoivent pas la même image : on distribue du sud au nord.
const rangs = new WeakMap();
function rangDans(o) {
  const t = tous(); let m = rangs.get(t);
  if (!m) { m = new Map(); const g = {}; for (const x of t.values()) if (['activite', 'resto', 'plage'].includes(x.type) && !D.galeries?.[x.cle]?.length && !x.x.photo) (g[themeDe(x)] ??= []).push(x); for (const l of Object.values(g)) l.sort((a, b) => a.lat - b.lat || (a.cle < b.cle ? -1 : 1)).forEach((x, i) => m.set(x.cle, i)); rangs.set(t, m); }
  return m.get(o.cle) ?? [...hache(o.cle)].reduce((n, c) => n + c.charCodeAt(0), 0);
}
export const fichier = (id, grand) => `photos/a/${id}${grand ? '' : '-s'}.webp`;
// Dans une même liste, la photo la moins vue passe devant : deux tables voisines à l'écran ne se ressemblent pas.
const choisies = new Map(), vues = new Map();
function choisir(cle, l, d) {
  let id = choisies.get(cle);
  if (!id) { id = [...l.slice(d), ...l.slice(0, d)].reduce((a, b) => ((vues.get(b) ?? 0) < (vues.get(a) ?? 0) ? b : a)); choisies.set(cle, id); vues.set(id, (vues.get(id) ?? 0) + 1); }
  return id;
}
export function ambianceDe(o) { const l = neutres(themeDe(o)), d = rangDans(o) % l.length, id = o.type === 'plage' ? l[d] : choisir(o.cle, l, d), // La plage d'ouverture est préparée d'avance : son choix reste fixe.
   [legende, auteur, licence, page] = D.ambiance?.[id] ?? []; return { id, legende, auteur, licence, page }; }
export const AMBIANCE = h`<span class="ambiance-t">Photo d’ambiance</span>`;
export const imageAmbiance = (o, { grand, plus } = {}) => h`<img ${plus ? 'data-plus' : 'src'}="${fichier(ambianceDe(o).id, grand)}" alt="" loading="lazy" ${plus ? 'fetchpriority=low' : ''}>${AMBIANCE}`;
export const vignetteAmbiance = (o) => h`<span class="vignette amb"><img src="${fichier(ambianceDe(o).id)}" alt="" loading="lazy"><span>Ambiance</span></span>`;
const somme = (s) => [...s].reduce((n, c) => (n * 31 + c.charCodeAt(0)) >>> 0, 7);
export const vignetteTheme = (k, graine) => { const [t, i] = k.split('.'), l = neutres(t); return h`<span class="vignette amb"><img src="${fichier(i ? l[i] : choisir(`t:${graine}`, l, somme(graine) % l.length))}" alt="" loading="lazy"><span>Ambiance</span></span>`; };
// La porte d'entrée d'une rubrique : une photo, un nom dessous.
// Les rubriques faites de simples lignes ont une photo d'ouverture.
export const ouverture = (k, titre) => h`<div class="affiche basse"><img src="${fichier(photoDe(k), true)}" alt="" fetchpriority="high"><h1>${titre}</h1></div>`;
const photoDe = (k) => { const [t, i = 0] = k.split('.'); return THEMES[t]?.[+i] ?? k; };
for (const k of ['mole', 'balancoire', 'soleil', 'fruits', 'fanion.1']) vues.set(photoDe(k), 1); // Déjà sur les portes de l'accueil.
export const carteRubrique = (k, nom, a, v, on, pleine) => h`<button class="porte${pleine ? ' pleine' : ''}" data-a="${a}" data-v="${v}" ${on == null ? '' : h`aria-pressed="${on ? 'true' : 'false'}"`}><span><img ${D.images ? 'src' : 'data-plus'}="${fichier(photoDe(k), pleine)}" alt="" loading="lazy" fetchpriority="low"></span><b>${nom}</b></button>`;
