// Recherche unique dans tout le guide : noms, cuisines, types de sortie, régions. Fonctionne sans réseau.
import { norm } from './assistant.js';
import { dans, filtresDe, UNIVERS } from './genres.js';
import { FILTRES } from './envies.js';
const SENS = [[/^taco|taquer/, (o) => o.x.styles?.includes('tacos')], [/^sushi|japon/, (o) => o.x.styles?.includes('sushi') || /sushi/.test(o.x.k ?? '')], [/^(poisson|fruits de mer|ceviche|marisco)/, (o) => o.x.styles?.includes('fruits de mer')], [/^(steak|grill|viande)/, (o) => o.x.styles?.includes('steakhouse')], [/^(dejeuner|brunch|petit)/, (o) => o.x.styles?.includes('déjeuner')], ...[['pizza', 'pizza'], ['burger|hamburger', 'burger'], ['italien|pates', 'italian|pasta'], ['chinois', 'chinese'], ['ramen', 'ramen'], ['thai', 'thai'], ['poulet', 'chicken|pollo'], ['crepe', 'crepe'], ['birria', 'birria'], ['vegetarien|vegane|vegan', 'vegan|vegetarian'], ['argentin', 'argentin'], ['francais', 'french'], ['asiatique', 'asian']].map(([fr, k]) => [new RegExp(`^(${fr})`), (o) => o.c === 'resto' && new RegExp(k).test(o.x.k ?? '')]), ...[['cafe|espresso|cappuccino|flat white|cold brew|matcha', 'café'], ['smoothie|acai|bol|bowl|pitaya|jus', 'bols et jus'], ['boulanger|croissant|patisser', 'boulangerie'], ['pizza', 'pizza'], ['italien|pates', 'italien'], ['asiatique|thai|ramen|bao', 'asiatique'], ['glace|creme glacee|gelato', 'glaces'], ['vegetarien|vegane|vegan|sante|salade', 'végétal'], ['romantique|amoureux', 'romantique']].map(([fr, k]) => [new RegExp(`^(${fr})`), (o) => o.type === 'resto' && o.x.styles?.includes(k)]), [/^michelin/, (o) => o.x.michelin], [/^cenote/, (o) => o.x.types?.includes('cenote') || o.c === 'cenote'], [/^(ruine|pyramide|maya)/, (o) => o.x.types?.includes('ruines')], [/^(animaux|zoo|singe|tortue)/, (o) => o.x.types?.includes('animaux')], [/^plage/, (o) => o.type === 'plage'], [/^gratuit/, (o) => o.x.types?.includes('gratuit')], [/^pharmac/, (o) => o.c === 'pharmacie'], [/^(epicerie|supermarche)/, (o) => o.c === 'supermarche'], [/^(fruit|marche)/, (o) => ['fruiterie', 'marche'].includes(o.c)], [/^(hopital|clinique|medecin)/, (o) => ['hopital', 'clinique'].includes(o.c)], [/^(glace|creme glacee)/, (o) => o.c === 'glace'], [/^(couche|bebe)/, (o) => ['enfants', 'supermarche', 'pharmacie'].includes(o.c)]];
// Un mot du quotidien mène à la bonne liste filtrée : « pilates », « rooftop », « poterie ».
export function raccourciDe(q) {
  const t = norm(q).trim(); if (t.length < 3) return null; if (/beach|club de plage/.test(t)) return { v: 'activites|u:clubs', nom: UNIVERS.clubs[1], test: dans('clubs') };
  if (/^(evenement|festival|carnaval|fetes?$)/.test(t)) return { v: 'activites|u:agenda', nom: 'Événements', test: () => false };
  const f = FILTRES.find(([re]) => re.test(t)); return f ? { v: `activites|u:${f[1]};fu:${f[2]}`, nom: filtresDe(f[1])[f[2]][0], test: dans(f[1], f[2]) } : null;
}
const colle = (x) => x.replace(/[^a-z0-9]/g, ''); // « xelha » trouve « Xel-Há ».
const RANG = { resto: 6, activite: 6, plage: 6, decouverte: 3, lieu: 0 };
export function chercher(liste, q, { km = () => 0, max = 24 } = {}) {
  const t = norm(q).trim(); if (t.length < 2) return [];
  const mots = t.split(/[^a-z0-9]+/).filter((m) => m.length > 1 && !['les', 'des', 'une', 'pour', 'avec', 'du', 'de', 'la', 'le', 'un', 'au', 'aux'].includes(m)); if (!mots.length) return [];
  const sens = SENS.filter(([re]) => re.test(t) || mots.some((m) => re.test(m))).map(([, f]) => f), r = [], rac = raccourciDe(t); if (rac) sens.push(rac.test);
  for (const o of liste) {
    const n = norm(o.nom), reg = norm(o.region ?? ''); let s = 0;
    if (n === t) s = 100; else if (n.startsWith(t)) s = 80; else if (n.split(/[^a-z0-9]+/).some((m) => m.startsWith(t))) s = 65; else if (t.length > 3 && (n.includes(t) || colle(n).includes(colle(t)))) s = 50;
    else { const touches = mots.filter((m) => n.split(/[^a-z0-9]+/).some((x) => x.startsWith(m))).length, r2 = mots.some((m) => m.length > 3 && reg.includes(m)); if (touches && touches === mots.length) s = 45; else if (touches && r2) s = 35; }
    if (sens.some((f) => f(o))) s = Math.max(s, 40) + (mots.some((m) => m.length > 3 && reg.includes(m)) ? 25 : 0);
    if (!s) continue;
    r.push({ o, s: s + RANG[o.type] - Math.min(20, km(o) / 12) });
  }
  return r.sort((a, b) => b.s - a.s).slice(0, max).map((x) => x.o);
}
// Un plat cherché dans les menus lus : le restaurant, le plat et son prix. Les plats recommandés passent devant.
export function chercherPlats(cartes, restos, q, { km = () => 0, max = 5 } = {}) {
  const mots = norm(q).split(/[^a-z0-9]+/).filter((m) => m.length > 3 && !['restaurant', 'menu', 'plat', 'plats', 'manger', 'prix', 'avec', 'pour', 'tulum', 'playa', 'carmen', 'meilleur', 'meilleure', 'meilleurs', 'meilleures', 'bonne', 'bons', 'bonnes', 'trouver', 'gouter', 'envie', 'veux', 'pres', 'proche', 'autour', 'moins', 'minutes', 'quel', 'quelle', 'dans', 'chez', 'peut', 'coin', 'soir', 'midi', 'demain', 'aujourd'].includes(m)).map((m) => m.replace(/s$/, '')); if (!mots.length) return [];
  const r = [];
  for (const o of restos) {
    const l = [...(cartes?.[o.id]?.s ?? []).flatMap((s) => s.l), ...((o.x?.table ?? o.table)?.plats ?? []).map(([n, f]) => ({ n, f, p: [] }))].filter((x) => { const n = norm(`${x.n} ${x.f}`).split(/[^a-z0-9]+/); return mots.every((m) => n.some((w) => w.startsWith(m))); }).sort((a, b) => (b.r ?? 0) - (a.r ?? 0) || (a.p[0] ?? 1e4) - (b.p[0] ?? 1e4));
    if (l.length) r.push({ o, x: l[0], n: l.length, s: (l[0].r ? 20 : 0) + (l[0].p.length ? 5 : 0) - Math.min(60, km(o) / 4) });
  }
  return r.sort((a, b) => b.s - a.s).slice(0, max);
}
