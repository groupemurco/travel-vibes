import { distanceKm, REGIONS } from './geo.js';
import { local } from './heures.js';
const P = 'guide.';
export const garder = {
  lire(k, d) { try { return JSON.parse(localStorage.getItem(P + k)) ?? d; } catch { return d; } },
  ecrire(k, v) { try { localStorage.setItem(P + k, JSON.stringify(v)); return true; } catch { return false; } },
};
export const D = { plages: [], activites: [], restos: [], lieux: [], urgences: { numeros: [] }, releves: [], sargasses: null, avis: null, nouvelles: null, taux: null, statut: {}, trad: {}, villes: [], syntheses: {}, galeries: {}, complet: false, meteo: garder.lire('meteo', null), heures: garder.lire('heures', null), erreurs: {} };

const json = async (u, ms = 15000, priority = 'auto') => { const r = await fetch(u, { signal: AbortSignal.timeout(ms), priority }); if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.json(); };
const lireTout = async (f, p) => { const r = await Promise.allSettled(f.map((n) => json(`data/${n}.json`, p ? 60000 : 15000, p))); return Object.fromEntries(f.map((n, i) => [n, r[i].status === 'fulfilled' ? r[i].value : null])); };
const PREMIER = ['plages', 'contenu', 'sargasses', 'taux', 'statut', 'cyclones', 'fiches', 'michelin', 'syntheses', 'galeries'];
// Premier écran : seulement ce qu'il affiche. Les 8 000 commerces arrivent ensuite, sans bloquer.
export async function chargerBase() {
  const v = await lireTout(PREMIER);
  if (!v.contenu || !v.plages) throw new Error('Données de base absentes');
  Object.assign(D, { plages: v.plages.plages, activites: v.contenu.activites, restos: v.contenu.restos, urgences: v.contenu.urgences, releves: v.contenu.releves, redige: v.contenu.redige, sargasses: v.sargasses, taux: v.taux, statut: v.statut ?? {}, cyclones: v.cyclones, fiches: v.fiches, photosPlages: v.contenu.photosPlages, michelin: v.michelin, syntheses: v.syntheses ?? {}, galeries: v.galeries ?? {} });
}
export async function chargerReste() {
  const v = await lireTout(['lieux', 'avis', 'nouvelles', 'liens', 'nouveautes', 'reservables', 'villes', 'decouvertes', 'traductions', 'sources', 'journal', 'version'], 'low');
  Object.assign(D, { lieux: v.lieux?.lieux ?? D.lieux, lieuxMaj: v.lieux?.maj ?? D.lieuxMaj, villes: v.villes?.villes ?? D.villes, trad: v.traductions?.t ?? D.trad, complet: true, ...Object.fromEntries(['avis', 'nouvelles', 'liens', 'nouveautes', 'reservables', 'decouvertes', 'sources', 'journal', 'version'].map((k) => [k, v[k] ?? D[k] ?? null])) });
}
// Une application installée reste ouverte des jours : au retour, on relit les données si le service hébergé en a publié de nouvelles.
let relu = Date.now();
export async function relire() {
  if (!D.complet || !navigator.onLine || Date.now() - relu < 30 * 60e3) return false;
  relu = Date.now(); const s = await json('data/statut.json'); if (JSON.stringify(s) === JSON.stringify(D.statut)) return false;
  await chargerBase(); await chargerReste(); return true;
}
const points = () => [...D.plages.map((p) => ({ id: p.id, lat: p.lat, lon: p.lon, mer: p.eau === 'mer' })), ...REGIONS.map((r) => ({ id: `r:${r.nom}`, lat: r.lat, lon: r.lon }))];

// La péninsule compte plus de cent points : on demande ceux qui entourent la position, plus ceux que l'écran affiche.
let enCours = false, echec = 0;
export async function majMeteo(pos, voulu = () => false, force = false) {
  const frais = (p) => Date.now() - Date.parse(D.meteo?.points?.[p.id]?.recu ?? 0) < 45 * 60e3;
  const pts = points().filter((p) => (!p.mer || distanceKm(p, pos) < 130 || voulu(p)) && !frais(p));
  if (!pts.length || enCours || (!force && Date.now() - echec < 3 * 60e3)) return false;
  enCours = true; try { return await chercherMeteo(pts); } catch (e) { echec = Date.now(); throw e; } finally { enCours = false; }
}
async function chercherMeteo(pts) {
  const mer = pts.filter((p) => p.mer), recu = new Date().toISOString();
  const c = (l) => `latitude=${l.map((p) => p.lat).join(',')}&longitude=${l.map((p) => p.lon).join(',')}&timezone=America%2FCancun&forecast_days=7`;
  const [a, b] = await Promise.allSettled([
    json(`https://api.open-meteo.com/v1/forecast?${c(pts)}&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,wind_speed_10m_max,wind_gusts_10m_max,uv_index_max`),
    mer.length ? json(`https://marine-api.open-meteo.com/v1/marine?${c(mer)}&daily=wave_height_max&current=sea_surface_temperature`) : [],
  ]);
  if (a.status === 'rejected') { D.erreurs.meteo = true; throw a.reason; }
  const out = {};
  [a.value].flat().forEach((x, i) => { out[pts[i].id] = { recu, jours: Object.fromEntries(x.daily.time.map((t, j) => [t, { code: x.daily.weather_code[j], tmax: x.daily.temperature_2m_max[j], tmin: x.daily.temperature_2m_min[j], pluie: x.daily.precipitation_probability_max[j], vent: x.daily.wind_speed_10m_max[j], rafales: x.daily.wind_gusts_10m_max[j], uv: x.daily.uv_index_max[j], vague: null }])) }; });
  if (b.status === 'fulfilled') [b.value].flat().forEach((x, i) => { const o = out[mer[i].id]; o.eau = x.current?.sea_surface_temperature ?? null; x.daily.time.forEach((t, j) => { if (o.jours[t]) o.jours[t].vague = x.daily.wave_height_max[j]; }); });
  D.erreurs.meteo = false; D.erreurs.mer = b.status === 'rejected';
  D.meteo = { recu, points: { ...D.meteo?.points, ...out } }; garder.ecrire('meteo', D.meteo); return true;
}
export async function majHeures(pos) {
  if (D.heures && Date.now() - Date.parse(D.heures.recu) < 30 * 60e3 && Math.abs(D.heures.lat - pos.lat) + Math.abs(D.heures.lon - pos.lon) < 0.15) return false;
  const x = await json(`https://api.open-meteo.com/v1/forecast?latitude=${pos.lat.toFixed(2)}&longitude=${pos.lon.toFixed(2)}&hourly=temperature_2m,precipitation_probability,weather_code,wind_speed_10m,uv_index&timezone=America%2FCancun&forecast_days=2`);
  D.heures = { recu: new Date().toISOString(), lat: pos.lat, lon: pos.lon, h: x.hourly.time.map((t, i) => ({ t, temp: x.hourly.temperature_2m[i], pluie: x.hourly.precipitation_probability[i], code: x.hourly.weather_code[i], vent: x.hourly.wind_speed_10m[i], uv: x.hourly.uv_index[i] })) };
  garder.ecrire('heures', D.heures); return true;
}
export async function majTaux() { const j = await json('https://api.frankfurter.dev/v1/latest?base=CAD&symbols=MXN,USD'); if (j.rates?.MXN > 1) D.taux = { maj: new Date().toISOString(), date: j.date, mxnParCad: j.rates.MXN, mxnParUsd: j.rates.USD > 0 ? +(j.rates.MXN / j.rates.USD).toFixed(4) : D.taux?.mxnParUsd, source: 'Banque centrale européenne, via Frankfurter' }; }
export const isoJour = (n) => local(new Date(Date.now() + n * 864e5), 'America/Cancun').iso;
// Une prévision qui arrive n'est pas une donnée manquante : l'écran le dit autrement.
export const meteoEnRoute = (id) => !D.meteo?.points?.[id] && !D.erreurs.meteo && navigator.onLine;
export const previsionDe = (id, jour) => D.meteo?.points?.[id]?.jours?.[isoJour(jour)] ?? null;

const routes = new Map();
// Temps de route réel, sur demande seulement : serveur public et gratuit de FOSSGIS.
export async function route(de, a, mode) {
  const k = [de.lat.toFixed(3), de.lon.toFixed(3), a.lat, a.lon, mode].join();
  if (!routes.has(k)) { const j = await json(`https://routing.openstreetmap.de/routed-${mode}/route/v1/driving/${de.lon.toFixed(3)},${de.lat.toFixed(3)};${a.lon},${a.lat}?overview=false`, 9000); if (j.code !== 'Ok') throw new Error(j.code); routes.set(k, { min: Math.round(j.routes[0].duration / 60), km: j.routes[0].distance / 1000 }); }
  return routes.get(k);
}
export async function traduire(txt, sens) {
  const j = await json(`https://api.mymemory.translated.net/get?${new URLSearchParams({ q: txt.slice(0, 450), langpair: sens })}`);
  if (+j.responseStatus !== 200 || !j.responseData?.translatedText) throw new Error('traduction'); return j.responseData.translatedText;
}
