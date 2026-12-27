export function distanceKm(a, b) {
  const R = 6371, r = Math.PI / 180;
  const h = Math.sin((b.lat - a.lat) * r / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin((b.lon - a.lon) * r / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}
// Destinations suivies en continu (météo, plages, sorties). La recherche de ville couvre tout le reste.
export const REGIONS = [
  ['Tulum', 20.21, -87.46], ['Akumal', 20.395, -87.315], ['Playa del Carmen', 20.63, -87.075], ['Puerto Morelos', 20.848, -86.878],
  ['Cancún', 21.15, -86.83], ['Isla Mujeres', 21.235, -86.735], ['Cozumel', 20.50, -86.945], ['Holbox', 21.524, -87.378],
  ['Bacalar', 18.678, -88.392], ['Mahahual', 18.7157, -87.7077], ['Chetumal', 18.503, -88.305], ['Felipe Carrillo Puerto', 19.579, -88.045],
  ['Valladolid', 20.69, -88.20, 'Yucatán'], ['Mérida', 20.967, -89.624, 'Yucatán'], ['Progreso', 21.283, -89.664, 'Yucatán'], ['Izamal', 20.932, -89.018, 'Yucatán'],
  ['Uxmal', 20.36, -89.771, 'Yucatán'], ['Celestún', 20.859, -90.40, 'Yucatán'], ['Sisal', 21.165, -90.031, 'Yucatán'], ['Río Lagartos', 21.597, -88.158, 'Yucatán'], ['El Cuyo', 21.516, -87.678, 'Yucatán'],
  ['Campeche', 19.845, -90.537, 'Campeche'], ['Champotón', 19.348, -90.723, 'Campeche'], ['Isla Aguada', 18.785, -91.49, 'Campeche'], ['Ciudad del Carmen', 18.637, -91.825, 'Campeche'], ['Calakmul', 18.507, -89.394, 'Campeche'],
].map(([nom, lat, lon, etat = 'Quintana Roo']) => ({ nom, lat, lon, etat }));
// Clé courte et stable d'un texte, commune à la collecte et à l'application.
export const hache = (s) => { let h = 5381; for (let i = 0; i < s.length; i++) h = ((h * 33) ^ s.charCodeAt(i)) >>> 0; return h.toString(36); };
export const ETATS = ['Quintana Roo', 'Yucatán', 'Campeche'];
export const etatDe = (region) => REGIONS.find((r) => r.nom === region)?.etat ?? 'Quintana Roo';

export const ile = ({ lat, lon }) =>
  lat > 20.25 && lat < 20.62 && lon > -87.04 && lon < -86.7 ? 'Cozumel'
    : lat > 21.19 && lat < 21.275 && lon > -86.765 ? 'Isla Mujeres'
      : lat > 21.47 && lon > -87.46 && lon < -87.1 ? 'Holbox' : null;

export function regionDe(pos) {
  const i = ile(pos); if (i) return i;
  const [r, d] = REGIONS.filter((x) => !['Cozumel', 'Isla Mujeres', 'Holbox'].includes(x.nom)).map((x) => [x, distanceKm(pos, x)]).sort((a, b) => a[1] - b[1])[0];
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
// Limite ouest du Quintana Roo (OpenStreetMap, simplifiée) : à l'est, l'heure de Cancún ; à l'ouest, une heure plus tôt.
const LIMITE = [[21.6, -87.54], [21, -87.53], [20.65, -87.74], [20.28, -88.14], [20.25, -88.41], [20.19, -88.52], [20.09, -88.69], [19.88, -88.83], [19.7, -89.05], [19.64, -89.19], [19.42, -89.15], [18.39, -89.12], [17.8, -89.15]];
export function fuseau({ lat, lon }) {
  const i = Math.max(1, LIMITE.findIndex(([y]) => y <= lat)), [a, b] = [LIMITE[i - 1], LIMITE[i]];
  const x = lat >= LIMITE[0][0] ? LIMITE[0][1] : b[1] + (Math.max(lat, b[0]) - b[0]) / (a[0] - b[0]) * (a[1] - b[1]);
  return lon < x ? 'America/Merida' : 'America/Cancun';
}
export const fmtKm = (km) => (km < 1 ? `${Math.round(km * 100) * 10} m` : `${km.toLocaleString('fr-CA', { maximumFractionDigits: km < 10 ? 1 : 0 })} km`);
export const fmtMin = (m) => (m < 60 ? `${m} min` : `${Math.floor(m / 60)} h${m % 60 ? ` ${String(m % 60).padStart(2, '0')}` : ''}`);
