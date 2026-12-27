// Journal des collectes et surveillance des pannes. Les délais disent quand une donnée est en retard sur son rythme normal.
import { DELAIS } from '../public/js/fraicheur.js';
export const SEUIL = 3; // Une panne isolée est normale. À trois échecs de suite, on prévient.
export function noter(ancien, essai, r) { // r : { detail } ou { erreur, inactif }
  if (r.erreur == null) return { ok: true, essai, reussite: essai, detail: r.detail };
  if (r.inactif) return { ok: false, inactif: true, essai, detail: r.erreur };
  return { ...ancien, ok: false, inactif: undefined, essai, detail: r.erreur, echecs: (ancien?.echecs ?? 0) + 1, depuis: ancien?.depuis ?? essai };
}
// Les étapes d'un même passage hébergé tombent dans la même ligne du journal.
export function consigner(journal, essai, noms, statut, max = 60) {
  const l = journal?.passages ?? [], d = l[0], echecs = noms.filter((n) => !statut[n].ok && !statut[n].inactif).map((n) => ({ n, detail: statut[n].detail })), ok = noms.filter((n) => statut[n].ok).length;
  const p = d && Date.parse(essai) - Date.parse(d.date) < 30 * 6e4 ? { ...d, ok: d.ok + ok, echecs: [...d.echecs.filter((x) => !noms.includes(x.n)), ...echecs] } : { date: essai, ok, echecs };
  return { maj: essai, passages: [p, ...l.slice(p.date === d?.date ? 1 : 0)].slice(0, max) };
}
export function problemes(statut, maintenant = Date.now()) {
  return Object.keys(DELAIS).map((n) => { const s = statut[n]; if (!s) return { n, quoi: 'jamais collecté' }; if (s.inactif) return null;
    const h = (maintenant - Date.parse(s.reussite ?? 0)) / 36e5; if ((s.echecs ?? 0) >= SEUIL) return { n, quoi: `${s.echecs} échecs de suite depuis le ${s.depuis.slice(0, 10)}`, detail: s.detail }; return h > DELAIS[n] ? { n, quoi: s.reussite ? `aucune réussite depuis ${Math.round(h / 24)} jours` : 'aucune réussite', detail: s.detail } : null; }).filter(Boolean);
}
