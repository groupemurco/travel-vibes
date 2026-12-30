// Les classements du guide : recalculés à chaque ouverture, à partir de ce que le guide sait ce jour-là.
// Rien ne vient des étoiles Google. Une adresse connue d'une seule source ne passe jamais devant une adresse confirmée par quatre.
import { DESTINATION } from './destination.js';

const net = (s) => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const hote = (u) => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch { return u; } };
const a = (o, ...s) => s.some((x) => o.x.styles?.includes(x)), petit = (o) => o.x.prixNiveau != null && o.x.prixNiveau <= 2;
const estCafe = (o) => (o.type === 'activite' ? !!o.x.types?.includes('cafe') : a(o, 'café')), table = (o) => o.type === 'resto', vraieTable = (o) => table(o) && o.x.styles.some((s) => !['café', 'glaces', 'boulangerie', 'bols et jus', 'déjeuner'].includes(s));
const quartier = (q) => (o) => o.region === DESTINATION.depart.nom && o.x.quartiers?.includes(q);
export const QUARTIERS = ['Aldea Zama', 'La Veleta', 'Centro', 'Zone hôtelière'];

// Combien de sources indépendantes parlent de cette adresse ? Deux pages du même site comptent pour une.
export function sources(o, i) { return new Set([...(i.synthese?.(o)?.src ?? []).map((s) => hote(s.u)), ...(i.commander?.[o.cle]?.src ?? []).map((s) => hote(s.u)), ...(o.x.guides ?? []).map((g) => hote(g.url)), ...(i.cites?.[o.id] ?? []).map(([, u]) => hote(u))]).size; }
const MICH = { etoile: [24, 'étoile Michelin'], bib: [20, 'Bib Gourmand Michelin'], selection: [13, 'sélection Michelin'] };
// La cote : l'avis des sources, pesé par leur nombre. Puis ce qui la nuance : Michelin, critiques, et surtout ta propre note.
export function cote(o, i) {
  const s = i.synthese?.(o), n = sources(o, i), v = { oui: 1, selon: 0.62, non: 0.1 }[s?.v] ?? 0.45, m = MICH[o.x.michelin], moi = i.note?.(o.cle), r = [];
  let p = 78 * v * (n / (n + 1.6)) + Math.min(8, (s?.plus?.length ?? 0) * 2) - Math.min(8, (s?.moins?.length ?? 0) * 1.5) + (m?.[0] ?? 0);
  if (moi) { p += (moi - 3) * 18; r.push(`ta note de ${String(moi).replace('.', ',')} sur 5`); }
  if (m) r.push(m[1]); if (n) r.push(n > 1 ? `${n} sources recoupées` : 'une seule source');
  return { p, n, r };
}
const parle = (o, i, re) => { const k = i.commander?.[o.cle]; return !!k && re.test(net([...(k.top ?? []), k.sp, k.boire, k.dessert, k.moi].map((x) => x?.t).join(' '))); };
const BOL = /acai|smoothie|\bbols? |\bbowl|pitaya/;
// [titre, image, qui entre, ce qui compte en plus, combien, phrase]. « lieu » : le classement ne dépend pas de la région choisie.
export const LISTES = {
  tulum: { t: 'Restaurants de Tulum', im: 'table', max: 20, lieu: 'Tulum', ok: (o) => vraieTable(o) && o.region === 'Tulum' },
  az: { t: 'Aldea Zama', im: 'partage', max: 10, lieu: 'Tulum', ok: quartier('Aldea Zama') }, lv: { t: 'La Veleta', im: 'mole', max: 10, lieu: 'Tulum', ok: quartier('La Veleta') }, ce: { t: 'Tulum Centro', im: 'taco', max: 10, lieu: 'Tulum', ok: quartier('Centro') }, zh: { t: 'Plage de Tulum', im: 'mer', max: 10, lieu: 'Tulum', ok: quartier('Zone hôtelière') },
  dejeuner: { t: 'Déjeuners', im: 'dejeuner', max: 10, ok: (o) => table(o) && a(o, 'déjeuner'), plus: (o, i) => (parle(o, i, /chilaquiles|pancake|crepe|huevos|oeufs|pain dore|croissant|omelette|toast|brioche|torta|cochinita/) ? 6 : i.commander?.[o.cle] ? -14 : 0), d: 'Chilaquiles, œufs, pancakes et viennoiseries.' },
  cafe: { t: 'Cafés', im: 'cafe', max: 10, ok: estCafe, plus: (o, i) => ({ oui: 24, bon: 4, decor: -18 }[i.commander?.[o.cle]?.cafe?.v] ?? 0), d: 'Ceux dont la tasse est vraiment soignée passent devant ceux qu’on aime pour le décor.' },
  bols: { t: 'Bols et smoothies', im: 'jus', max: 10, ok: (o, i) => (table(o) && a(o, 'bols et jus')) || (o.type === 'activite' && !!o.x.types?.includes('jus')), plus: (o, i) => (parle(o, i, BOL) ? 16 : 0), d: 'Açaí, smoothies et jus frais.' },
  tacos: { t: 'Tacos', im: 'taco', max: 10, ok: (o) => table(o) && a(o, 'tacos'), plus: (o, i) => (parle(o, i, /taco|pastor|cochinita|birria/) ? 4 : 0) },
  valeur: { t: 'Qualité-prix', im: 'c-chilorio-tacos', max: 10, ok: (o, i) => table(o) && (i.repas?.(o) != null ? i.repas(o) <= 350 : petit(o)), plus: (o, i) => { const m = i.repas?.(o); return m != null ? (m <= 150 ? 20 : m <= 250 ? 12 : 2) : o.x.prixNiveau === 1 ? 14 : 0; }, d: 'Bien manger sans y penser : le prix d’un repas compte autant que l’assiette.' },
  enfant: { t: 'Avec un enfant', im: 'balancoire', max: 10, ok: (o) => table(o) && (o.x.enfant === 'oui' || (o.x.enfant == null && a(o, 'familial'))), plus: (o, i) => (o.x.chaiseHaute ? 8 : 0) + (o.x.enfant === 'oui' ? 6 : 0) + (i.synthese?.(o)?.th?.enfants ? 6 : 0) - (o.x.prixNiveau >= 4 ? 12 : 0), d: 'Un accueil facile, constaté par une source ou par la carte libre.' },
  couple: { t: 'Soirée à deux', im: 'cocktail', max: 10, ok: (o) => table(o) && a(o, 'romantique', 'gastronomique') && !a(o, 'boulangerie'), plus: (o) => (a(o, 'romantique') ? 12 : 0) + (o.x.vue ? 5 : 0) },
  locales: { t: 'Découvertes locales', im: 'c-kiosco-de-colores-en-coyoac-n', max: 10, ok: (o, i) => table(o) && !o.x.michelin && (i.rang?.(o) === 'tresor' || (o.x.prixNiveau === 1 && a(o, 'mexicain', 'tacos'))), plus: (o, i) => (i.rang?.(o) === 'tresor' ? 10 : 0) - Math.max(0, sources(o, i) - 4) * 3, d: 'Petites adresses que les grands guides oublient.' },
  holbox: { t: 'Holbox', im: 'plage', max: 10, lieu: 'Holbox', ok: (o) => (table(o) || estCafe(o)) && o.region === 'Holbox' }, bacalar: { t: 'Bacalar', im: 'bateau', max: 10, lieu: 'Bacalar', ok: (o) => (table(o) || estCafe(o)) && o.region === 'Bacalar' }, playa: { t: 'Playa del Carmen', im: 'fresh-plated-sushi-roll', max: 10, lieu: 'Playa del Carmen', ok: (o) => (table(o) || estCafe(o)) && o.region === 'Playa del Carmen' },
};
export const style = (s, max = 10) => ({ t: s, max, ok: (o) => table(o) && a(o, s) });
// i : { commander, synthese, cites, note, repas, rang, ecarte }. Une adresse déconseillée, fermée ou masquée n'entre jamais.
export function classer(liste, objets, i = {}, { max } = {}) {
  const L = typeof liste === 'string' ? LISTES[liste] : liste; if (!L) return [];
  return objets.filter((o) => (o.type === 'resto' || o.type === 'activite') && !o.x.ferme && L.ok(o, i) && i.synthese?.(o)?.v !== 'non' && !i.ecarte?.(o) && !((i.note?.(o.cle) ?? 3) <= 2))
    .map((o) => { const c = cote(o, i); return { o, n: c.p + (L.plus?.(o, i) ?? 0), sources: c.n, r: c.r }; }).filter((x) => x.sources > 0).sort((x, y) => y.n - x.n || (x.o.cle < y.o.cle ? -1 : 1)).slice(0, max ?? L.max);
}
export const rangs = (n) => `Top ${n}`;
