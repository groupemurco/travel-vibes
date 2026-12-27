import { norm } from './assistant.js';
import { distanceKm, regionDe } from './geo.js';
export const GENRE = ['Ville', 'Ville', 'Village', 'Quartier', 'Hameau'];
const simple = (s) => norm(s).replace(/[^a-z0-9]+/g, ' ').trim();
// Les visiteurs écrivent souvent ces noms autrement que la carte.
const AUTRES = { majahual: 'mahahual', playa: 'playa del carmen', isla: 'isla mujeres' };
// Ordre : nom exact, début du nom, début d'un mot, puis milieu d'un mot. À égalité : importance, puis proximité.
export function chercherVilles(villes, saisie, pos, max = 8) {
  const s = simple(saisie), q = AUTRES[s] ?? s; if (q.length < 2) return [];
  return villes.map((v) => { const n = simple(v.n), i = n === q ? 0 : n.startsWith(q) ? 1 : ` ${n}`.includes(` ${q}`) ? 2 : n.includes(q) ? 3 : 9; return { v, i, km: distanceKm(pos, { lat: v.y, lon: v.x }) }; })
    .filter((x) => x.i < 9).sort((a, b) => a.i - b.i || a.v.r - b.v.r || a.km - b.km).slice(0, max)
    .map(({ v, km }) => ({ nom: v.n, lat: v.y, lon: v.x, genre: GENRE[v.r], region: regionDe({ lat: v.y, lon: v.x }), km }));
}
