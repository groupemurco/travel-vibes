// Chercher une table par plat, budget, ambiance ou qualité-prix. Tout vient des menus et des sources déjà lus : rien n'est deviné.
import { budget, synthese } from './decision.js';
import { chercher, chercherPlats } from './recherche.js';
import { norm } from './assistant.js';
import { detour } from './score.js';
import { D } from './donnees.js';

export const PLATS = ['Cochinita', 'Ceviche', 'Pastor', 'Birria', 'Chilaquiles', 'Pozole', 'Poisson', 'Pizza', 'Burger', 'Végétarien'];
// Prix d'un repas pour une personne, en pesos : milieu de la fourchette lue. Inconnu : null.
export const repasAdulte = (o) => { const a = budget(o)?.a; return a ? (a[0] + a[1]) / 2 : null; };
export const BUDGETS = [150, 300, 600];
const texte = (o) => { const s = synthese(o); return norm([o.x.desc, o.x.table?.ambiance?.t, s?.p, s?.th?.enfants?.t, ...(s?.plus ?? []).map((x) => x.t)].filter(Boolean).join(' ')); };
const dit = (re) => (o) => re.test(texte(o));
export const AMBIANCES = {
  simple: ['Simple et locale', (o) => o.x.styles.some((s) => s === 'tacos' || s === 'mexicain') && o.x.prixNiveau === 1 && !o.x.styles.includes('gastronomique')],
  famille: ['En famille', (o) => o.x.enfant === 'oui' || o.x.styles.includes('familial')],
  calme: ['Calme', dit(/\bcalme|intime|sans hate|serein|tranquille|discret/)],
  vert: ['Jardin ou jungle', dit(/jardin|jungle|sous les arbres|des arbres|patio/)],
  eau: ['Au bord de l’eau', (o) => !!o.x.vue],
  anime: ['Animée', dit(/\banime\b|\banimee\b|musique|\bfete\b/)],
  soiree: ['Belle soirée', (o) => o.x.styles.includes('gastronomique') || /chandelles|elegant|\bchic\b/.test(texte(o))],
};
// Recommandations du guide, rapportées au prix d'un repas. Un prix inconnu ne se classe pas.
export function valeurTable(o) { const p = repasAdulte(o); return p ? detour(o.x).note / Math.sqrt(Math.max(p, 60)) : null; }
// Un mot : d'abord les menus lus, puis les plats des synthèses, le nom et la cuisine.
export function parPlat(l, q, cartes) {
  const t = norm(q).trim(); if (t.length < 3) return null;
  const r = new Map(chercherPlats(cartes, l, q, { max: 200 }).map(({ o, x }) => [o.cle, x])), mots = t.split(/[^a-z0-9]+/).filter((m) => m.length > 2).map((m) => m.replace(/s$/, ''));
  for (const o of l) if (!r.has(o.cle)) { const p = synthese(o)?.th?.plats?.t, w = norm(`${p ?? ''} ${o.x.desc}`).split(/[^a-z0-9]+/); if (mots.length && mots.every((m) => w.some((x) => x.startsWith(m)))) r.set(o.cle, p ? { dit: p } : {}); }
  // Un plat recommandé par les sources compte autant que la carte : c'est souvent la seule trace écrite d'une petite adresse.
  for (const o of l) if (!r.has(o.cle) || !r.get(o.cle).p) { const k = D.commander?.[o.cle], b = [...(k?.top ?? []), k?.sp, k?.boire, k?.dessert].filter(Boolean).find((x) => { const w = norm(x.t).split(/[^a-z0-9]+/); return mots.length && mots.every((m) => w.some((y) => y.startsWith(m))); }); if (b) r.set(o.cle, { dit: b.t }); }
  for (const o of chercher(l, q, { max: 200 })) if (!r.has(o.cle)) r.set(o.cle, {});
  return r;
}
