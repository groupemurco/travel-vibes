import { DESTINATION } from './destination.js';
// Demande et lecture d'Open-Meteo. Partagé par le téléphone et par la collecte hébergée, qui garde une copie de secours.
const c = (l) => `latitude=${l.map((p) => p.lat).join(',')}&longitude=${l.map((p) => p.lon).join(',')}&timezone=${encodeURIComponent(DESTINATION.fuseau)}&forecast_days=7`;
export const adresseCiel = (pts) => `https://api.open-meteo.com/v1/forecast?${c(pts)}&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,wind_speed_10m_max,wind_gusts_10m_max,uv_index_max`;
export const adresseMer = (mer) => `https://marine-api.open-meteo.com/v1/marine?${c(mer)}&daily=wave_height_max&current=sea_surface_temperature`;
export const pointsMeteo = (plages, regions) => [...plages.map((p) => ({ id: p.id, lat: p.lat, lon: p.lon, mer: p.eau === 'mer' })), ...regions.map((r) => ({ id: `r:${r.nom}`, lat: r.lat, lon: r.lon }))];
// « b » vaut null quand la mer n'a pas répondu : les vagues restent inconnues, jamais remplacées.
export function rangerMeteo(a, b, pts, mer, recu) {
  const out = {};
  [a].flat().forEach((x, i) => { out[pts[i].id] = { recu, jours: Object.fromEntries(x.daily.time.map((t, j) => [t, { code: x.daily.weather_code[j], tmax: x.daily.temperature_2m_max[j], tmin: x.daily.temperature_2m_min[j], pluie: x.daily.precipitation_probability_max[j], vent: x.daily.wind_speed_10m_max[j], rafales: x.daily.wind_gusts_10m_max[j], uv: x.daily.uv_index_max[j], vague: null }])) }; });
  if (b) [b].flat().forEach((x, i) => { const o = out[mer[i].id]; o.eau = x.current?.sea_surface_temperature ?? null; x.daily.time.forEach((t, j) => { if (o.jours[t]) o.jours[t].vague = x.daily.wave_height_max[j]; }); });
  return out;
}
// Garde, point par point, la prévision la plus récente. Chaque point conserve sa propre date.
export const fusionner = (actuel = {}, autre = {}) => { const r = { ...actuel }; for (const [k, v] of Object.entries(autre)) if (!(Date.parse(r[k]?.recu) >= Date.parse(v.recu))) r[k] = v; return r; };
