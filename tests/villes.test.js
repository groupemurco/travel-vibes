import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import { chercherVilles } from '../public/js/villes.js'; import { compacterVilles } from '../scripts/villes.mjs';
const V = JSON.parse(fs.readFileSync('public/data/villes.json')).villes, tulum = { lat: 20.21, lon: -87.46 };
const un = (q) => chercherVilles(V, q, tulum)[0]?.nom;
test('la recherche tolère accents, majuscules, tirets et graphies courantes', () => {
  for (const [q, n] of [['coba', 'Cobá'], ['CHIQUILA', 'Chiquilá'], ['majahual', 'Mahahual'], ['puerto av', 'Puerto Aventuras'], ['  tulum ', 'Tulum'], ['cancun', 'Cancún'], ['bacalar', 'Bacalar'], ['valladolid', 'Valladolid'], ['playa', 'Playa del Carmen']]) assert.equal(un(q), n, q);
});
test('rien pour une saisie trop courte, inconnue ou hors région', () => { for (const q of ['', 'c', '  ', 'xyzxyz', 'montréal', '???']) assert.deepEqual(chercherVilles(V, q, tulum), [], q); });
test('nom exact avant début, puis importance avant proximité', () => {
  const l = [{ n: 'Nuevo Coba', r: 0, y: 20.2, x: -87.4 }, { n: 'Coba Norte', r: 0, y: 20.2, x: -87.4 }, { n: 'Coba', r: 4, y: 20.9, x: -87.9 }, { n: 'Coba', r: 2, y: 21, x: -88 }];
  assert.deepEqual(chercherVilles(l, 'coba', tulum).map((v) => [v.nom, v.genre]), [['Coba', 'Village'], ['Coba', 'Hameau'], ['Coba Norte', 'Ville'], ['Nuevo Coba', 'Ville']]);
});
test('collecte : doublons proches fusionnés, homonymes éloignés gardés, hors région retirés', () => {
  const e = (name, place, lat, lon) => ({ lat, lon, tags: { name, place } });
  const r = compacterVilles([e('Centro', 'suburb', 20.2, -87.46), e('Centro', 'town', 20.205, -87.46), e('Centro', 'suburb', 21.16, -86.82), e('Québec', 'city', 46.8, -71.2), e('5', 'hamlet', 20.2, -87.4), { tags: { place: 'town', name: 'Sans position' } }]);
  assert.deepEqual(r.map((v) => [v.n, v.r]), [['Centro', 1], ['Centro', 3]]);
});
