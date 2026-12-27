// Villes, villages et quartiers d'OpenStreetMap, en liste compacte pour la recherche hors ligne.
import { regionDe, distanceKm } from '../public/js/geo.js';
import { norm } from '../public/js/assistant.js';
const RANG = { city: 0, town: 1, island: 1, village: 2, suburb: 3, quarter: 3, neighbourhood: 3, hamlet: 4 };
export function compacterVilles(elements) {
  const l = [];
  for (const e of elements) {
    const t = e.tags ?? {}, r = RANG[t.place], y = e.lat ?? e.center?.lat, x = e.lon ?? e.center?.lon, n = t.name?.trim();
    if (r == null || !n || norm(n).replace(/[^a-z]/g, '').length < 2 || y == null || !regionDe({ lat: y, lon: x })) continue;
    l.push({ n, r, y: +y.toFixed(4), x: +x.toFixed(4) });
  }
  // Le même endroit est parfois tracé deux fois : le plus important reste.
  l.sort((a, b) => a.r - b.r || a.n.localeCompare(b.n, 'fr'));
  const vus = new Map();
  return l.filter((v) => { const k = norm(v.n), d = vus.get(k) ?? []; if (d.some((o) => distanceKm({ lat: o.y, lon: o.x }, { lat: v.y, lon: v.x }) < 2)) return false; vus.set(k, [...d, v]); return true; });
}
