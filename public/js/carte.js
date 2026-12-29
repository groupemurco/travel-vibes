import { D } from './donnees.js';
import { E, position, tous, passe, rangDe } from './etat.js';
import { $, dire } from './ui.js';
import { service } from './genres.js';
export let carte = null; let moi = null, prete = false, suivre = true, voulu = null, chargement = null;
// La bibliothèque de carte pèse plus que tout le reste : elle attend la première visite de l'onglet Carte.
const moteur = () => (chargement ??= new Promise((ok, non) => { if (window.maplibregl) return ok(); document.head.append(Object.assign(document.createElement('link'), { rel: 'stylesheet', href: 'vendor/maplibre-gl.css' }), Object.assign(document.createElement('script'), { src: 'vendor/maplibre-gl.js', onload: ok, onerror: () => { chargement = null; non(new Error('carte')); } })); }));
const COUL = { perso: '#c98a5f', plage: '#17736d', activite: '#164d44', resto: '#b5622f', soin: '#a3261c', courses: '#6d7a2c', autre: '#5a6662' };
export const GROUPES = {
  essentiel: ['Mes choix', (o) => (o.type === 'decouverte' ? !!o.x.e : o.type !== 'lieu') || o.perso || E.favoris.has(o.cle)], miens: ['À toi', (o) => !!o.perso], tresors: ['Trésors cachés', (o) => rangDe(o)?.e === 'tresor'], incontournables: ['Incontournables', (o) => rangDe(o)?.e === 'incontournable'], plage: ['Plages', (o) => o.type === 'plage' || o.c === 'plage'], activite: ['Activités', (o) => (o.type === 'activite' && !service(o.x)) || (o.type === 'decouverte' && ['voir', 'faire'].includes(o.g)) || ['cenote', 'attraction', 'eauparc', 'jeux', 'musee', 'zoo', 'parctheme', 'cinema', 'nautique', 'equitation', 'jeuxint', 'piscine', 'atelier', 'ferme'].includes(o.c)],
  detente: ['Bars, clubs et bien-être', (o) => (o.type === 'activite' && service(o.x)) || ['club', 'bar', 'jus', 'nuit', 'spectacle', 'yoga', 'gym', 'spa', 'padel', 'tennis', 'sport', 'golf'].includes(o.c)],
  resto: ['Restaurants', (o) => o.type === 'resto' || ['resto', 'cafe', 'glace'].includes(o.c)], fruits: ['Fruits et marchés', (o) => ['fruiterie', 'marche', 'bio'].includes(o.c)], courses: ['Commerces', (o) => ['supermarche', 'depanneur', 'boucherie', 'poissonnerie', 'boulangerie', 'enfants', 'eau', 'buanderie'].includes(o.c)],
  soin: ['Santé', (o) => ['pharmacie', 'hopital', 'clinique'].includes(o.c)], auto: ['Essence et banques', (o) => ['essence', 'banque', 'transport'].includes(o.c)], favoris: ['Favoris', (o) => E.favoris.has(o.cle)], vus: ['Déjà visités', (o) => !!E.visites[o.cle]],
};
const couleur = (o) => (o.perso ? COUL.perso : COUL[o.type] ?? (['voir', 'faire'].includes(o.g) ? COUL.activite : ['pharmacie', 'hopital', 'clinique'].includes(o.c) ? COUL.soin : ['resto', 'cafe', 'glace'].includes(o.c) ? COUL.resto : ['fruiterie', 'marche', 'bio', 'supermarche', 'boucherie', 'poissonnerie', 'boulangerie', 'enfants', 'eau'].includes(o.c) ? COUL.courses : ['plage', 'cenote'].includes(o.c) ? COUL.plage : COUL.autre));
export function points() {
  const g = GROUPES[E.f.groupe ?? 'essentiel'][1];
  return { type: 'FeatureCollection', features: [...tous().values()].filter((o) => g(o) && passe(o)).map((o) => ({ type: 'Feature', geometry: { type: 'Point', coordinates: [o.lon, o.lat] }, properties: { cle: o.cle, nom: o.nom, c: couleur(o), p: o.type === 'lieu' && !o.perso ? 1 : 0 } })) };
}
// Le fond libre prend les couleurs du guide : sable, jungle et turquoise. Une couche absente d'une future version est simplement ignorée.
function peindre() {
  const eau = '#a9dcd6', regles = [[/^background$/, 'background-color', '#f4eee1'], [/^water$/, 'fill-color', eau], [/^waterway/, 'line-color', eau], [/^(park|landcover_wood|landcover_grass|landuse_cemetery|landuse_pitch|landuse_track)$/, 'fill-color', '#d3e0c9'], [/^landcover_sand$/, 'fill-color', '#f3dfb8'], [/^landcover_wetland$/, 'fill-opacity', 0.25], [/^landuse_(residential|school|hospital)$/, 'fill-color', '#ece4d3'], [/^building$/, 'fill-color', '#e2d8c4'], [/(motorway|trunk_primary)(_link)?$/, 'line-color', '#eac596'], [/(motorway|trunk_primary)(_link)?_casing$/, 'line-color', '#d3a572']];
  for (const l of carte.getStyle().layers) for (const [re, p, v] of regles) if (re.test(l.id) && l.type === p.split('-')[0]) try { carte.setPaintProperty(l.id, p, v); } catch {}
  if (carte.getLayer('building-3d')) carte.setLayoutProperty('building-3d', 'visibility', 'none');
}
export async function montrerCarte(ouvrir) {
  const z = $('#carte'); z.hidden = false;
  if (carte) { carte.resize(); majCarte(); return; }
  if (!window.maplibregl) z.innerHTML = '<p class="petit chargecarte">Ouverture de la carte…</p>';
  try { await moteur(); if (carte) return; z.innerHTML = ''; } catch { z.innerHTML = '<p class="attente">La carte n’a pas pu se charger. Ferme puis rouvre l’application avec une connexion.</p>'; return; }
  const p = voulu ?? { ...position(), zoom: 12 };
  try {
    carte = new window.maplibregl.Map({ container: z, style: 'https://tiles.openfreemap.org/styles/liberty', center: [p.lon, p.lat], zoom: p.zoom, attributionControl: false, maxPitch: 0, dragRotate: false });
  } catch { z.innerHTML = '<p class="attente">Ce navigateur ne peut pas afficher la carte. Les listes restent disponibles.</p>'; return; }
  carte.touchZoomRotate.disableRotation();
  carte.addControl(new window.maplibregl.AttributionControl({ compact: true }), 'bottom-left');
  carte.addControl(new window.maplibregl.NavigationControl({ showCompass: false }), 'bottom-right');
  carte.on('dragstart', () => { suivre = false; });
  carte.on('moveend', (e) => { if (e.originalEvent) document.dispatchEvent(new CustomEvent('carte-bougee')); }); // Seulement un geste de la personne, pas un déplacement fait par le guide.
  carte.on('error', () => { if (!navigator.onLine && !prete) dire('Hors ligne : seules les zones déjà consultées s’affichent.'); });
  carte.on('styleimagemissing', (e) => { if (!carte.hasImage(e.id)) carte.addImage(e.id, { width: 1, height: 1, data: new Uint8Array(4) }); });
  carte.on('load', () => {
    prete = true; document.querySelector('.maplibregl-ctrl-attrib')?.classList.remove('maplibregl-compact-show'); document.querySelector('.maplibregl-ctrl-attrib')?.removeAttribute('open');
    peindre();
    carte.addSource('guide', { type: 'geojson', data: points(), cluster: true, clusterMaxZoom: 13, clusterRadius: 44 });
    carte.addLayer({ id: 'grappes', type: 'circle', source: 'guide', filter: ['has', 'point_count'], paint: { 'circle-color': '#164d44', 'circle-radius': ['step', ['get', 'point_count'], 16, 20, 20, 100, 25], 'circle-stroke-width': 3, 'circle-stroke-color': '#f7f3ea' } });
    carte.addLayer({ id: 'grappes-n', type: 'symbol', source: 'guide', filter: ['has', 'point_count'], layout: { 'text-field': ['get', 'point_count_abbreviated'], 'text-font': ['Noto Sans Bold'], 'text-size': 13, 'text-allow-overlap': true }, paint: { 'text-color': '#fff' } });
    carte.addLayer({ id: 'pts', type: 'circle', source: 'guide', filter: ['!', ['has', 'point_count']], paint: { 'circle-color': ['get', 'c'], 'circle-radius': ['case', ['==', ['get', 'p'], 0], 9, 7], 'circle-stroke-width': 2.5, 'circle-stroke-color': '#fff' } });
    carte.addLayer({ id: 'choisi', type: 'circle', source: 'guide', filter: ['==', ['get', 'cle'], ''], paint: { 'circle-color': ['get', 'c'], 'circle-radius': 14, 'circle-stroke-width': 4, 'circle-stroke-color': '#c98a5f' } });
    carte.addLayer({ id: 'noms', type: 'symbol', source: 'guide', filter: ['!', ['has', 'point_count']], layout: { 'text-field': ['get', 'nom'], 'text-font': ['Noto Sans Bold'], 'text-size': 13, 'text-offset': [0, 1], 'text-anchor': 'top', 'text-max-width': 9, 'text-optional': true, 'symbol-sort-key': ['get', 'p'] }, paint: { 'text-color': '#164d44', 'text-halo-color': '#fffdf8', 'text-halo-width': 1.6 } });
  });
  // Appui long : ajouter ici un endroit à soi.
  carte.on('contextmenu', (e) => document.dispatchEvent(new CustomEvent('endroit-ici', { detail: { lat: e.lngLat.lat, lon: e.lngLat.lng } })));
  carte.on('click', async (e) => {
    if (!prete) return;
    const b = 14, f = carte.queryRenderedFeatures([[e.point.x - b, e.point.y - b], [e.point.x + b, e.point.y + b]], { layers: ['pts', 'noms', 'grappes'] })[0];
    if (!f) { choisir(''); ouvrir(null); return; }
    if (f.properties.cluster_id != null) { const zoom = await carte.getSource('guide').getClusterExpansionZoom(f.properties.cluster_id); carte.easeTo({ center: f.geometry.coordinates, zoom }); return; }
    choisir(f.properties.cle); ouvrir(f.properties.cle); carte.easeTo({ center: f.geometry.coordinates, offset: [0, -70], duration: 350 });
  });
  majMoi();
}
export const bornesCarte = () => { const b = carte?.getBounds(); return b ? { n: b.getNorth(), s: b.getSouth(), e: b.getEast(), o: b.getWest() } : null; };
export const choisir = (cle) => { if (prete) carte.setFilter('choisi', ['==', ['get', 'cle'], cle]); };
export const cacherCarte = () => { $('#carte').hidden = true; };
export function majCarte() { if (prete) carte.getSource('guide')?.setData(points()); majMoi(); }
export function majMoi() {
  if (!carte) return;
  if (E.gps) { if (!moi) { const el = document.createElement('div'); el.className = 'moi'; el.setAttribute('aria-label', 'Ta position'); moi = new window.maplibregl.Marker({ element: el }).setLngLat([E.gps.lon, E.gps.lat]).addTo(carte); } else moi.setLngLat([E.gps.lon, E.gps.lat]); if (suivre && !$('#carte').hidden && position().gps) carte.easeTo({ center: [E.gps.lon, E.gps.lat], duration: 500 }); }
}
export function centrer(p, zoom = 14) { suivre = false; if (carte) carte.jumpTo({ center: [p.lon, p.lat], zoom }); else voulu = { lat: p.lat, lon: p.lon, zoom }; }
export function centrerMoi() { const p = position(); suivre = true; carte?.easeTo({ center: [p.lon, p.lat], zoom: 14 }); }

// Garde la région courante hors ligne : environ 10 km autour du point, zooms 0 à 14.
export async function garderHorsLigne(p, progres) {
  const style = await (await fetch('https://tiles.openfreemap.org/styles/liberty')).json();
  const src = Object.values(style.sources).find((s) => s.type === 'vector' && s.url);
  const tj = await (await fetch(src.url)).json(), urls = [];
  const n = (lat, z) => Math.floor((1 - Math.log(Math.tan(lat * Math.PI / 180) + 1 / Math.cos(lat * Math.PI / 180)) / Math.PI) / 2 * 2 ** z), x = (lon, z) => Math.floor((lon + 180) / 360 * 2 ** z);
  for (let z = 0; z <= Math.min(14, tj.maxzoom); z++) for (let i = x(p.lon - 0.1, z); i <= x(p.lon + 0.1, z); i++) for (let j = n(p.lat + 0.1, z); j <= n(p.lat - 0.1, z); j++) urls.push(tj.tiles[0].replace('{z}', z).replace('{x}', i).replace('{y}', j));
  let ok = 0, fait = 0; const file = [...urls];
  await Promise.all(Array.from({ length: 4 }, async () => { for (let u; (u = file.pop());) { try { if ((await fetch(u)).ok) ok++; } catch {} progres(++fait, urls.length); } }));
  return { ok, total: urls.length };
}
