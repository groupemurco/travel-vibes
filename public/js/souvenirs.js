// Un favori doit survivre aux mises à jour. Chaque semaine, un lieu peut changer de numéro sur la carte ou en disparaître :
// on garde donc son nom et sa position avec lui, pour le retrouver, ou au moins continuer à l'afficher.
import { distanceKm } from './geo.js';
export const souvenirDe = (o) => ({ n: o.nom, y: o.lat, x: o.lon, t: o.type, cat: o.cat, ...(o.c && { c: o.c }) });
const RAYON = 0.4; // km : au-delà, le même nom désigne sans doute une autre succursale.
export function rattacher(cles, souvenirs, index, norm) {
  const garde = {}, deplaces = new Map(), perdus = [];
  let parNom = null;
  for (const cle of cles) {
    const o = index.get(cle); if (o && !o.souvenir) { garde[cle] = souvenirDe(o); continue; }
    const s = souvenirs[cle]; if (!s) continue;
    parNom ??= Map.groupBy ? Map.groupBy([...index.values()].filter((v) => !v.souvenir), (v) => norm(v.nom)) : [...index.values()].filter((v) => !v.souvenir).reduce((m, v) => m.set(norm(v.nom), [...(m.get(norm(v.nom)) ?? []), v]), new Map());
    const r = (parNom.get(norm(s.n)) ?? []).map((v) => [distanceKm({ lat: s.y, lon: s.x }, v), v]).filter(([d]) => d <= RAYON).sort((a, b) => a[0] - b[0])[0]?.[1];
    if (r) { deplaces.set(cle, r.cle); garde[r.cle] = souvenirDe(r); } else { garde[cle] = s; perdus.push(cle); }
  }
  return { garde, deplaces, perdus };
}
// Assez pour ouvrir une fiche, l'itinéraire et la carte, sans rien affirmer d'autre.
export const depuisSouvenir = (cle, s, region) => ({ cle, type: 'lieu', id: cle.slice(cle.indexOf(':') + 1), nom: s.n, lat: s.y, lon: s.x, cat: s.cat ?? 'Lieu', c: s.c, region, prixN: null, souvenir: true, x: { n: s.n, y: s.y, x: s.x, c: s.c } });
