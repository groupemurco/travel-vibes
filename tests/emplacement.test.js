import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { emplacement, LIEUX_MAPS } from '../public/js/emplacement.js';
import { distanceKm } from '../public/js/geo.js';
const lire = (n) => JSON.parse(fs.readFileSync(`public/data/${n}.json`)), c = lire('contenu'), fait = (type) => (x) => ({ cle: `${type}:${x.id}`, type, nom: x.nom, region: x.region, lat: x.lat, lon: x.lon, x });
const tous = [...c.restos.map(fait('resto')), ...c.activites.map(fait('activite')), ...lire('plages').plages.map(fait('plage'))];
const autos = [...lire('decouvertes').liste.map((x) => ({ type: 'decouverte', x })), ...lire('lieux').lieux.map((x) => ({ type: 'lieu', x }))].map(({ type, x }) => ({ cle: `${type}:${x.id ?? x.i}`, type, nom: x.n, region: null, lat: x.y, lon: x.x, x }));
const dansLaPeninsule = (e) => e.lat > 17.5 && e.lat < 22 && e.lon > -93 && e.lon < -86.5;
test('chaque destination a son emplacement Google Maps, son GPS et sa position', () => {
  assert.ok(tous.length > 200 && autos.length > 10000);
  for (const o of [...tous, ...autos]) {
    const e = emplacement(o), g = new URL(e.gps), f = new URL(e.fiche);
    assert.equal(g.origin + g.pathname, 'https://www.google.com/maps/dir/', o.cle); assert.equal(g.searchParams.get('api'), '1'); assert.equal(g.searchParams.get('dir_action'), null, 'la navigation ne démarre jamais seule'); assert.doesNotMatch(e.waze, /navigate=yes/); assert.ok(g.searchParams.get('destination').length > 5, o.cle);
    assert.equal(f.pathname, '/maps/search/'); assert.ok(f.searchParams.get('query').length > 3, o.cle); assert.ok(dansLaPeninsule(e), `${o.cle} ${e.point}`); assert.match(e.point, /^\d+\.\d{5},-\d+\.\d{5}$/); assert.doesNotMatch(Object.values(e).join(' '), /undefined|null|NaN/, o.cle); assert.doesNotMatch(e.gps + e.fiche + e.waze, /key=/);
  }
});
test('un commerce part avec son point exact, un lieu approximatif avec son nom', () => {
  for (const o of autos) assert.equal(new URL(emplacement(o).gps).searchParams.get('destination'), emplacement(o).point);
  const flous = tous.filter((o) => o.x.approx && !LIEUX_MAPS[o.cle]?.lat); assert.ok(flous.length);
  for (const o of flous) { const e = emplacement(o); assert.ok(e.parNom || LIEUX_MAPS[o.cle]?.pos, o.cle); assert.equal(e.copie, e.nom); assert.ok(e.waze.includes('q=') && e.geo.startsWith('geo:0,0?q=')); }
});
test('les traversiers mènent au quai de départ sur la terre ferme', () => {
  for (const [k, lat, lon] of [['isla-traversier', 21.18374, -86.80695], ['holbox-traversier', 21.43469, -87.33701]]) { const e = emplacement(tous.find((o) => o.cle === `activite:${k}`)); assert.ok(distanceKm(e, { lat, lon }) < 0.05); assert.equal(e.approx, false); assert.match(e.note, /quai/); }
});
test('les noms donnés à Google Maps visent des fiches existantes, et chaque adresse a sa source', () => {
  const cles = new Set(tous.map((o) => o.cle));
  for (const [k, v] of Object.entries(LIEUX_MAPS)) { assert.ok(cles.has(k), k); assert.ok(v.m || v.a || v.pos, k); if (v.a) assert.match(v.s?.[1] ?? '', /^https:\/\//, k); }
});
