// « Rechercher dans cette zone » : ce que le guide connaît dans la partie de carte affichée, les fiches d'abord.
import { E, passe, rangDe, sansNom, tous } from './etat.js';
import { synthese } from './decision.js';
import { GROUPES } from './carte.js';
import { distanceKm } from './geo.js';

export const contient = (b, o) => o.lat <= b.n && o.lat >= b.s && o.lon <= b.e && o.lon >= b.o;
// Sans choix de genre, on montre ce qui donne envie de sortir : pas les banques ni les buanderies.
const ENVIE = (o) => ['essentiel', 'activite', 'detente', 'resto', 'fruits', 'plage'].some((k) => GROUPES[k][1](o)) || o.c === 'boulangerie';
const niveau = (o) => (o.type === 'lieu' ? (o.perso ? 0 : 3) : o.type === 'decouverte' ? (rangDe(o) ? 1 : 2) : synthese(o)?.v === 'non' ? 2 : 0);
export function chercherZone(b) {
  const g = E.f.groupe ?? 'essentiel', test = g === 'essentiel' ? ENVIE : GROUPES[g][1], centre = { lat: (b.n + b.s) / 2, lon: (b.e + b.o) / 2 };
  const l = [...tous().values()].filter((o) => contient(b, o) && test(o) && !sansNom(o) && passe(o)).map((o) => ({ o, n: niveau(o), km: distanceKm(centre, o) })).sort((x, y) => x.n - y.n || x.km - y.km).map((x) => x.o);
  return { l, centre, guide: l.filter((o) => o.type !== 'lieu' || o.perso), carte: l.filter((o) => o.type === 'lieu' && !o.perso) };
}
