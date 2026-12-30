import { DESTINATION } from './destination.js';
import { distanceKm, REGIONS } from './geo.js';
import { local } from './heures.js';
import { adresseCiel, adresseMer, fusionner, pointsMeteo, rangerMeteo } from './meteo.js';
const P = 'guide.';
export const garder = {
  lire(k, d) { try { return JSON.parse(localStorage.getItem(P + k)) ?? d; } catch { return d; } },
  ecrire(k, v) { try { localStorage.setItem(P + k, JSON.stringify(v)); return true; } catch { return false; } },
};
export const D = { plages: [], activites: [], restos: [], lieux: [], urgences: { numeros: [] }, releves: [], sargasses: null, avis: null, nouvelles: null, taux: null, statut: {}, trad: {}, villes: [], syntheses: {}, galeries: {}, complet: false, meteo: garder.lire('meteo', null), heures: garder.lire('heures', null), erreurs: {} };

const json = async (u, ms = 15000, priority = 'auto') => { const r = await fetch(u, { signal: AbortSignal.timeout(ms), priority }); if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.json(); };
const lireTout = async (f, p) => { const r = await Promise.allSettled(f.map((n) => json(`data/${n}.json`, p ? 60000 : 15000, p))); return Object.fromEntries(f.map((n, i) => [n, r[i].status === 'fulfilled' ? r[i].value : null])); };
const PREMIER = ['plages', 'contenu', 'sargasses', 'taux', 'statut', 'cyclones', 'fiches', 'michelin', 'syntheses', 'galeries', 'meteo'];
// Premier écran : seulement ce qu'il affiche. Les 8 000 commerces arrivent ensuite, sans bloquer.
export async function chargerBase() {
  const v = await lireTout(PREMIER);
  if (!v.contenu || !v.plages) throw new Error('Données de base absentes');
  Object.assign(D, { plages: v.plages.plages, activites: v.contenu.activites, restos: v.contenu.restos, urgences: v.contenu.urgences, releves: v.contenu.releves, redige: v.contenu.redige, copies: new Set(v.contenu.copies ?? []), maps: v.contenu.maps ?? {}, poidsPhoto: v.contenu.poidsPhoto ?? 60, sargasses: v.sargasses, taux: v.taux, statut: v.statut ?? {}, cyclones: v.cyclones, fiches: v.fiches, photosPlages: v.contenu.photosPlages, heros: v.contenu.heros ?? [], michelin: v.michelin, syntheses: v.syntheses ?? {}, galeries: v.galeries ?? {} });
  // La météo collectée par le service hébergé affiche la plage du jour tout de suite, avec sa vraie date. La prévision fraîche la remplace ensuite.
  if (v.meteo) semer(v.meteo);
}
export async function chargerReste() {
  const v = await lireTout(['commander', 'cartes', 'reperes', 'couverture', 'lieux', 'avis', 'nouvelles', 'liens', 'nouveautes', 'reservables', 'villes', 'decouvertes', 'traductions', 'sources', 'journal', 'version', 'evenements', 'agenda', 'ambiance'], 'low');
  Object.assign(D, { lieux: v.lieux?.lieux ?? D.lieux, lieuxMaj: v.lieux?.maj ?? D.lieuxMaj, villes: v.villes?.villes ?? D.villes, trad: v.traductions?.t ?? D.trad, complet: true, ...Object.fromEntries(['commander', 'cartes', 'reperes', 'couverture', 'avis', 'nouvelles', 'liens', 'nouveautes', 'reservables', 'decouvertes', 'sources', 'journal', 'version', 'evenements', 'agenda', 'ambiance'].map((k) => [k, v[k] ?? D[k] ?? null])) });
}
// Une application installée reste ouverte des jours : au retour, on relit les données si le service hébergé en a publié de nouvelles.
let relu = Date.now();
export async function relire() {
  if (!D.complet || !navigator.onLine || Date.now() - relu < 30 * 60e3) return false;
  relu = Date.now(); const s = await json('data/statut.json'); if (JSON.stringify(s) === JSON.stringify(D.statut)) return false;
  await chargerBase(); await chargerReste(); return true;
}
const points = () => pointsMeteo(D.plages, REGIONS);

// La péninsule compte plus de cent points : on demande ceux qui entourent la position, plus ceux que l'écran affiche.
let enCours = false, echec = 0, vol = null;
export const meteoEnVol = () => vol?.catch(() => false);
export async function majMeteo(pos, voulu = () => false, force = false) {
  const frais = (p) => Date.now() - Date.parse(D.meteo?.points?.[p.id]?.recu ?? 0) < 45 * 60e3;
  const pts = points().filter((p) => (!p.mer || distanceKm(p, pos) < 130 || voulu(p)) && !frais(p));
  if (!pts.length || enCours || (!force && Date.now() - echec < 3 * 60e3)) return false;
  enCours = true; try { return await (vol = chercherMeteo(pts)); } catch (e) { echec = Date.now(); throw e; } finally { enCours = false; }
}
async function chercherMeteo(pts) {
  const mer = pts.filter((p) => p.mer), recu = new Date().toISOString();
  const [a, b] = await Promise.allSettled([json(adresseCiel(pts)), mer.length ? json(adresseMer(mer)) : []]);
  if (a.status === 'rejected') { if (await meteoSecours(pts)) { echec = Date.now(); return true; } D.erreurs.meteo = true; throw a.reason; }
  D.erreurs.meteo = false; D.erreurs.mer = b.status === 'rejected';
  D.meteo = { recu, points: { ...D.meteo?.points, ...rangerMeteo(a.value, b.status === 'fulfilled' ? b.value : null, pts, mer, recu) } }; garder.ecrire('meteo', D.meteo); return true;
}
// La source refuse ou limite ce réseau : on prend la dernière copie collectée par le service hébergé, avec sa vraie date.
function semer(s) {
  if (!s?.points || !(Date.now() - Date.parse(s.maj) < 36 * 36e5)) return false;
  D.meteo = { recu: Date.parse(D.meteo?.recu) > Date.parse(s.maj) ? D.meteo.recu : s.maj, secours: true, points: fusionner(D.meteo?.points, s.points) }; return true;
}
async function meteoSecours(pts) {
  if (!semer(await json('data/meteo.json').catch(() => null)) || !pts.some((p) => D.meteo.points[p.id])) return false;
  D.erreurs.meteo = D.erreurs.mer = false; garder.ecrire('meteo', D.meteo); return true;
}
export async function majHeures(pos) {
  if (D.heures && Date.now() - Date.parse(D.heures.recu) < 30 * 60e3 && Math.abs(D.heures.lat - pos.lat) + Math.abs(D.heures.lon - pos.lon) < 0.15) return false;
  const x = await json(`https://api.open-meteo.com/v1/forecast?latitude=${pos.lat.toFixed(2)}&longitude=${pos.lon.toFixed(2)}&hourly=temperature_2m,precipitation_probability,weather_code,wind_speed_10m,uv_index&timezone=America%2FCancun&forecast_days=2`);
  D.heures = { recu: new Date().toISOString(), lat: pos.lat, lon: pos.lon, h: x.hourly.time.map((t, i) => ({ t, temp: x.hourly.temperature_2m[i], pluie: x.hourly.precipitation_probability[i], code: x.hourly.weather_code[i], vent: x.hourly.wind_speed_10m[i], uv: x.hourly.uv_index[i] })) };
  garder.ecrire('heures', D.heures); return true;
}
export async function majTaux() { const j = await json('https://api.frankfurter.dev/v1/latest?base=CAD&symbols=MXN,USD'); if (j.rates?.MXN > 1) D.taux = { maj: new Date().toISOString(), date: j.date, mxnParCad: j.rates.MXN, mxnParUsd: j.rates.USD > 0 ? +(j.rates.MXN / j.rates.USD).toFixed(4) : D.taux?.mxnParUsd, source: 'Banque centrale européenne, via Frankfurter' }; }
let minute = 0, jours = {}; // Demandé des centaines de fois par écran : une réponse par minute suffit.
export const isoJour = (n) => { const m = Math.floor(Date.now() / 6e4); if (m !== minute) { minute = m; jours = {}; } return jours[n] ??= local(new Date(Date.now() + n * 864e5), DESTINATION.fuseau).iso; };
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
// Tracé simplifié de la route, puis durées entre plusieurs points : même serveur public, une demande par geste.
const OSRM = 'https://routing.openstreetmap.de/routed-car', pt = (p, i = 0) => `${(+p.lon).toFixed(i ? 4 : 3)},${(+p.lat).toFixed(i ? 4 : 3)}`; // Ta position part arrondie à 100 mètres.
export async function traceRoute(de, a) {
  const k = `trace${pt(de)};${pt(a)}`; if (!routes.has(k)) { const j = await json(`${OSRM}/route/v1/driving/${pt(de)};${pt(a, 1)}?overview=simplified&geometries=geojson`, 9000); if (j.code !== 'Ok') throw new Error(j.code); const r = j.routes[0]; routes.set(k, { min: Math.round(r.duration / 60), km: r.distance / 1000, ligne: r.geometry.coordinates.map(([lon, lat]) => ({ lat, lon })) }); }
  return routes.get(k);
}
export async function tableRoute(points) {
  const k = `table${points.map((p, i) => pt(p, i)).join(';')}`; if (!routes.has(k)) { const j = await json(`${OSRM}/table/v1/driving/${points.map((p, i) => pt(p, i)).join(';')}?annotations=duration`, 12000); if (j.code !== 'Ok') throw new Error(j.code); routes.set(k, j.durations); }
  return routes.get(k);
}
