// Qui voyage, et ce que ces personnes aiment. Tout reste dans la mémoire du téléphone : rien ici n'est publié ni envoyé.
import { garder } from './donnees.js';

export const NEUTRE = { adultes: 2, enfants: [], gouts: [], rythme: 'doux', pret: false };
export const GOUTS = { plage: 'Plages calmes', cenote: 'Cénotes', animaux: 'Animaux', ruines: 'Ruines mayas', culture: 'Villes et musées', nautique: 'Sorties en bateau', tacos: 'Tacos et cuisine locale', sushi: 'Sushi', 'fruits de mer': 'Fruits de mer', gastronomique: 'Grandes tables', marche: 'Marchés', calme: 'Endroits peu connus' };
export const RYTHMES = { doux: 'Doux, une sortie par jour', normal: 'Équilibré', plein: 'Bien rempli' };
export const AGES = [0.5, 1, 1.5, 2, 2.5, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17];

const borne = (n, a, b, d) => (Number.isFinite(+n) ? Math.min(b, Math.max(a, +n)) : d);
export function propre(p) { // Une sauvegarde abîmée ne doit jamais bloquer l'application.
  const x = p && typeof p === 'object' ? p : {};
  return { adultes: Math.round(borne(x.adultes, 1, 8, 2)), enfants: (Array.isArray(x.enfants) ? x.enfants : []).map(Number).filter((a) => AGES.includes(a)).slice(0, 6), gouts: (Array.isArray(x.gouts) ? x.gouts : []).filter((g) => GOUTS[g]), rythme: RYTHMES[x.rythme] ? x.rythme : 'doux', pret: !!x.pret };
}
let P = propre(garder.lire('profil', NEUTRE));
export const profil = () => P;
export function reglerProfil(p) { P = propre({ ...P, ...p }); return garder.ecrire('profil', P); }

export const plusJeune = () => (P.enfants.length ? Math.min(...P.enfants) : null);
export const toutPetit = () => plusJeune() != null && plusJeune() < 5;
export const texteAge = (a) => (a === 0.5 ? '6 mois' : a === 1.5 ? '18 mois' : a % 1 ? `${Math.floor(a)} ans et demi` : `${a} an${a > 1 ? 's' : ''}`);
const EN = ['', 'en solo', 'à deux', 'à trois', 'à quatre', 'à cinq', 'à six'];
export const aCombien = (n) => EN[n] ?? `à ${n}`;
export const groupe = () => { const e = P.enfants.length, a = `${P.adultes} adulte${P.adultes > 1 ? 's' : ''}`; return e ? `${a} et ${e} enfant${e > 1 ? 's' : ''}` : a; };
// Les fiches sont évaluées pour 2 ou 3 ans : l'âge exact n'est repris que s'il tombe dans cette tranche.
export const libelleAge = () => (plusJeune() >= 2 && plusJeune() < 4 ? `À ${texteAge(plusJeune())}` : 'Avec un tout-petit');

// Le tarif enfant publié dans le guide est celui d'un tout-petit. Au-delà, on ne le devine pas.
export function total({ a: [bas, haut], e }, { groupe: fixe = [0, 0], tete = [0, 0] } = {}) {
  const grands = P.enfants.filter((x) => x >= 12).length, petits = P.enfants.filter((x) => x < 4).length, moyens = P.enfants.length - grands - petits;
  const pleins = P.adultes + grands, gratuit = haut === 0;
  const connus = e != null || gratuit ? petits : 0, inconnus = gratuit ? 0 : P.enfants.length - grands - connus;
  const t = (n, i) => pleins * n + connus * (e ?? 0) + fixe[i] + pleins * tete[i];
  return { total: [t(bas, 0), t(haut, 1)], compte: pleins + connus + (gratuit ? moyens : 0), inconnus };
}

// Affinités : ce que tu as gardé, noté ou visité compte plus que ce que tu as coché.
const traits = (o) => [...new Set([o.type === 'plage' ? 'plage' : null, ...(o.x.types ?? []), ...(o.x.styles ?? []).map((s) => (s === 'mexicain' ? 'tacos' : s))].filter((t) => GOUTS[t]))];
export function affinites({ favoris = new Set(), notes = {}, visites = {}, trouver }) {
  const s = Object.fromEntries(P.gouts.map((g) => [g, 2])), pourquoi = {};
  const ajouter = (cle, n, mot) => { const o = trouver(cle); if (!o) return; for (const t of traits(o)) { s[t] = (s[t] ?? 0) + n; if (n > 0) pourquoi[t] ??= `${mot} ${o.nom}`; } };
  for (const c of favoris) ajouter(c, 1.5, 'Parce que tu as gardé');
  for (const c of Object.keys(visites)) if (!notes[c]) ajouter(c, 0.5, 'Parce que tu as visité');
  for (const [c, n] of Object.entries(notes)) { const v = [n.f, n.p, n.q].filter(Boolean); if (v.length) { const m = v.reduce((a, b) => a + b, 0) / v.length; ajouter(c, m >= 4 ? 2 : m <= 2 ? -2 : 0, 'Parce que tu as aimé'); } }
  return { s, pourquoi };
}
// Suggestions personnelles. La sécurité passe avant les goûts, et la liste reste variée.
export function pourToi(liste, donnees, { qualite, distance, rare, n = 6 }) {
  const { s, pourquoi } = affinites(donnees); if (!Object.values(s).some((v) => v > 0)) return [];
  const vus = donnees.visites ?? {}, fav = donnees.favoris ?? new Set(), jeune = toutPetit();
  const l = liste.filter((o) => ['activite', 'resto', 'plage'].includes(o.type) && !vus[o.cle] && !fav.has(o.cle) && !(jeune && (o.x.enfant?.v === 'non' || o.x.enfant === 'non'))).map((o) => {
    const t = traits(o).filter((k) => s[k]).sort((a, b) => s[b] - s[a]), g = t[0]; if (!g || s[g] <= 0) return null;
    const d = distance(o); if (d.traversier || d.auto > 75) return null;
    return { o, g, note: t.reduce((a, k) => a + s[k], 0) * 12 + (qualite(o) ?? 40) * 0.4 + (P.gouts.includes('calme') && rare?.(o) ? 12 : 0) - d.auto * 0.3, raison: `${pourquoi[g] ?? `Tu as choisi « ${GOUTS[g]} »`}.` };
  }).filter(Boolean).sort((a, b) => b.note - a.note), nb = {};
  return l.filter((x) => (nb[x.g] = (nb[x.g] ?? 0) + 1) <= 2).slice(0, n);
}
