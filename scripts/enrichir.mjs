// Vérifications automatiques des fiches. Elles confirment ou mettent en doute une donnée ; elles n'inventent jamais un prix.
import { distanceKm } from '../public/js/geo.js';
import { norm } from '../public/js/assistant.js';
const GENERIQUES = new Set(['cenote', 'parc', 'parque', 'the', 'restaurant', 'restaurante', 'los', 'las', 'del', 'ruines', 'cafe', 'taqueria', 'tacos', 'zona', 'arqueologica', 'cocina', 'casa', 'playa', 'tulum', 'holbox', 'bacalar', 'cozumel', 'cancun', 'isla', 'mujeres', 'traversier', 'vers', 'museo']);
export const mots = (s) => norm(s).split(/[^a-z0-9]+/).filter((w) => w.length > 2 && !GENERIQUES.has(w));
const SORTIE = new Set(['attraction', 'cenote', 'plage', 'eauparc', 'jeux']), REPAS = new Set(['resto', 'cafe', 'glace', 'boulangerie']);

// Associe chaque fiche à sa fiche OpenStreetMap : même nom, tout près. Le lien suit ensuite horaires, téléphone et site.
export function associer(activites, restos, lieux) {
  const out = {};
  for (const [liste, cats] of [[activites, SORTIE], [restos, REPAS]]) for (const x of liste) {
    const m = mots(x.nom); if (!m.length) continue;
    const c = lieux.map((l) => [l, distanceKm(x, { lat: l.y, lon: l.x })]).filter(([l, d]) => {
      const communs = m.filter((w) => mots(l.n).includes(w)).length;
      return communs && ((cats.has(l.c) && d < (x.approx ? 1.5 : 0.35)) || (d < 0.05 && communs === m.length));
    }).sort((a, b) => a[1] - b[1])[0]?.[0];
    if (c) out[x.id] = { i: c.i, ...(c.h && { h: c.h }), ...(c.t && { t: c.t }), ...(c.w && { w: c.w }), ...(c.b && { b: c.b }), ...(c.d && { d: c.d }) };
  }
  return out;
}
export const texte = (html) => html.replace(/<(script|style)[\s\S]*?<\/\1>/gi, ' ').replace(/<[^>]+>/g, ' ');
export function montantPresent(t, n) { return new RegExp(`(?<![\\d.,])${String(n).replace(/(\d)(?=\d{3}$)/, '$1[ ,.\\u00a0\\u202f]?')}(?!\\d)`).test(t); }
export function aVerifier(activites) {
  return activites.filter((a) => a.prix?.url && !/openstreetmap\.org/.test(a.prix.url)).map((a) => ({ id: a.id, url: a.prix.url, montants: [a.prix.adulte, a.prix.enfant].filter(Boolean) })).filter((x) => x.montants.length);
}
// Un refus ou une panne ne dit rien du prix : l'ancienne vérification est conservée.
export function juger(x, reponse, ancien, maintenant) {
  if (!reponse?.ok || reponse.texte.length < 500) return { ...(ancien ?? {}), essai: maintenant, etat: ancien?.etat ?? 'illisible' };
  const ok = x.montants.every((n) => montantPresent(reponse.texte, n));
  return ok ? { etat: 'confirme', date: maintenant, essai: maintenant } : { etat: 'change', date: ancien?.etat === 'change' ? ancien.date : maintenant, essai: maintenant };
}
const SUIVIS = new Set(['musee', 'zoo', 'parctheme', 'cinema', 'biblio', 'nautique', 'golf', 'equitation', 'jeuxint', 'piscine', 'resto', 'cafe', 'glace', 'boulangerie', 'fruiterie', 'marche', 'poissonnerie', 'boucherie', 'bio', 'enfants', 'attraction', 'cenote', 'jeux', 'eauparc', 'yoga', 'gym', 'spa', 'padel', 'club', 'bar', 'jus', 'douceur', 'artisanat', 'atelier', 'danse', 'velo', 'spectacle', 'ferme']);
export function nouveaux(avant, apres, deja, maintenant) {
  if (!avant?.length) return deja ?? [];
  const connus = new Set(avant.map((l) => l.i)), noms = new Set(avant.map((l) => `${norm(l.n)}|${l.y.toFixed(2)}|${l.x.toFixed(2)}`)), la = new Set(apres.map((l) => l.i));
  const n = apres.filter((l) => SUIVIS.has(l.c) && !/sans nom/.test(l.n) && !connus.has(l.i) && !noms.has(`${norm(l.n)}|${l.y.toFixed(2)}|${l.x.toFixed(2)}`)).map((l) => ({ i: l.i, vu: maintenant }));
  // Une vague énorme vient d'un changement de collecte, pas de vraies ouvertures.
  const limite = Date.parse(maintenant) - 60 * 864e5, vus = new Set((deja ?? []).map((x) => x.i));
  return [...(n.length > 400 ? [] : n.filter((x) => !vus.has(x.i))), ...(deja ?? [])].filter((x) => la.has(x.i) && Date.parse(x.vu) > limite);
}
// Lieux qui ont quitté la carte libre depuis la dernière collecte : peut-être fermés. Un signal à vérifier, pas une preuve.
export function disparus(avant, apres, deja, maintenant) {
  if (!avant?.length) return deja ?? [];
  const ids = new Set(apres.map((l) => l.i)), noms = new Map(); for (const l of apres) { const k = norm(l.n); (noms.get(k) ?? noms.set(k, []).get(k)).push(l); }
  const encore = (l) => ids.has(l.i) || (noms.get(norm(l.n)) ?? []).some((o) => distanceKm({ lat: o.y, lon: o.x }, { lat: l.y, lon: l.x }) < 0.3);
  const partis = avant.filter((l) => SUIVIS.has(l.c) && !/sans nom/.test(l.n) && !encore(l)).map((l) => ({ i: l.i, n: l.n, c: l.c, y: l.y, x: l.x, vu: maintenant }));
  const limite = Date.parse(maintenant) - 180 * 864e5, vus = new Set((deja ?? []).map((x) => x.i));
  return [...(partis.length > Math.max(80, avant.length * 0.03) ? [] : partis.filter((x) => !vus.has(x.i))), ...(deja ?? [])].filter((x) => !encore(x) && Date.parse(x.vu) > limite);
}
