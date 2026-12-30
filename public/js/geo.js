import { DESTINATION as X } from './destination.js';
export function distanceKm(a, b) {
  const R = 6371, r = Math.PI / 180;
  const h = Math.sin((b.lat - a.lat) * r / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin((b.lon - a.lon) * r / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}
// Destinations suivies en continu (météo, plages, sorties). La recherche de ville couvre tout le reste.
export const REGIONS = X.regions.map(([nom, lat, lon, etat = X.etats[0]]) => ({ nom, lat, lon, etat }));
// Clé courte et stable d'un texte, commune à la collecte et à l'application.
export const hache = (s) => { let h = 5381; for (let i = 0; i < s.length; i++) h = ((h * 33) ^ s.charCodeAt(i)) >>> 0; return h.toString(36); };
export const ETATS = X.etats;
export const etatDe = (region) => REGIONS.find((r) => r.nom === region)?.etat ?? X.etats[0];

export const enRoute = (o) => (X.sansAuto?.includes(ile(o)) ? 'en voiturette' : 'en auto');
export const ile = ({ lat, lon }) => X.iles.find(([, s, n, o, e]) => lat > s && lat < n && lon > o && lon < e)?.[0] ?? null;

export function regionDe(pos) {
  const i = ile(pos); if (i) return i;
  const [r, d] = REGIONS.filter((x) => !X.iles.some(([n]) => n === x.nom)).map((x) => [x, distanceKm(pos, x)]).sort((a, b) => a[1] - b[1])[0];
  return d < 90 ? r.nom : null;
}
// Estimation sans réseau, calée sur 380 trajets OSRM de la région (distance à vol d'oiseau, minutes), plus 10 % pour les dos d'âne et la circulation.
const MINUTES = [[0, 1], [1, 3.2], [3.5, 7.2], [7.5, 12], [15, 22], [30, 30], [60, 55], [115, 107], [250, 215]];
function minutesAuto(km) {
  const i = Math.max(1, MINUTES.findIndex(([k]) => k >= km)), [a, x] = MINUTES[km > 250 ? 7 : i - 1], [b, y] = MINUTES[km > 250 ? 8 : i];
  return Math.max(2, Math.round((x + (km - a) / (b - a) * (y - x)) * 1.1));
}
export function trajet(a, b) {
  const km = distanceKm(a, b);
  if (ile(a) !== ile(b)) return { km, auto: null, pied: null, traversier: true };
  return { km, auto: minutesAuto(km), pied: Math.max(1, Math.round(km * 1.25 / 4.5 * 60)), traversier: false };
}
const LIMITE = X.limite.points;
export function fuseau({ lat, lon }) {
  const i = Math.max(1, LIMITE.findIndex(([y]) => y <= lat)), [a, b] = [LIMITE[i - 1], LIMITE[i]];
  const x = lat >= LIMITE[0][0] ? LIMITE[0][1] : b[1] + (Math.max(lat, b[0]) - b[0]) / (a[0] - b[0]) * (a[1] - b[1]);
  return lon < x ? X.limite.ouest : X.fuseau;
}
const formats = {}, ecrire = (km, d) => (formats[d] ??= new Intl.NumberFormat('fr-CA', { maximumFractionDigits: d })).format(km);
export const fmtKm = (km) => (km < 1 ? `${Math.round(km * 100) * 10} m` : `${ecrire(km, km < 10 ? 1 : 0)} km`);
export const fmtMin = (m) => (m < 60 ? `${m} min` : `${Math.floor(m / 60)} h${m % 60 ? ` ${String(m % 60).padStart(2, '0')}` : ''}`);
