import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import { requete, compacter, collecter } from '../scripts/amadeus.mjs';
const tulum = { nom: 'Tulum', lat: 20.21, lon: -87.46 }, holbox = { nom: 'Holbox', lat: 21.524, lon: -87.378 }, d = '2027-02-01T00:00:00Z';
const p = (x) => ({ id: 1, productId: 57, title: 'Visite', geoLocation: { latitude: 20.2, longitude: -87.45 }, minPrice: 44, priceCurrency: 'CAD', bookingUrl: 'https://exemple.test/a', ...x });
const rep = (corps, status = 200) => ({ ok: status === 200, status, json: async () => corps });
test('sans clé, aucun appel n’est fait', async () => {
  let n = 0; await assert.rejects(collecter({ cle: '', envoyer: () => { n++; }, maintenant: d }), (e) => e.inactif === true); assert.equal(n, 0);
});
test('la requête localise par coordonnées et reste familiale', () => {
  const f = requete(tulum).recommendationFilters; assert.deepEqual(f.geoLocation, { latitude: 20.21, longitude: -87.46 }); assert.equal(f.travelerType, 'family'); assert.ok(!('title' in f) && !('categories' in f));
});
test('une activité garde productId, jamais id, et refuse les liens et prix douteux', () => {
  assert.equal(compacter(p(), tulum).id, 57); assert.equal(compacter(p({ productId: undefined }), tulum), null);
  assert.ok(!('lien' in compacter(p({ bookingUrl: 'javascript:alert(1)' }), tulum))); assert.ok(!('prix' in compacter(p({ priceCurrency: 'EUR' }), tulum)));
  assert.equal(compacter(p({ geoLocation: { latitude: 40, longitude: -3 } }), tulum), null); assert.ok(!('note' in compacter(p({ rating: 0, numberOfRatings: 0 }), tulum)));
});
test('une région en panne garde ses anciennes activités et leur date ; les doublons sont retirés', async () => {
  const ancien = [{ id: 9, nom: 'Bateau', region: 'Holbox', vu: '2027-01-25T00:00:00Z' }, { id: 8, nom: 'Vieux', region: 'Tulum', vu: '2027-01-25T00:00:00Z' }]; let n = 0;
  const r = await collecter({ cle: 'test', ancien, maintenant: d, regions: [tulum, holbox], envoyer: async () => (n++ ? rep({ status: 500, code: 6503 }, 500) : rep([p(), p({ id: 2 })])) });
  assert.deepEqual(r.liste.map((o) => [o.id, o.vu]), [[57, d], [9, '2027-01-25T00:00:00Z']]); assert.deepEqual(r.echecs, ['Holbox']);
});
test('clé refusée ou limite atteinte : arrêt immédiat, sans montrer la clé', async () => {
  for (const [corps, st] of [[{ errors: [{ code: 38187 }] }, 400], [{}, 429]]) { let n = 0; await assert.rejects(collecter({ cle: 'SECRET-X', maintenant: d, envoyer: async () => { n++; return rep(corps, st); } }), (e) => !/SECRET-X/.test(e.message)); assert.equal(n, 1); }
});
test('la partie publique ne parle jamais à Amadeus et ne contient aucune clé', () => {
  for (const f of fs.readdirSync('public/js')) assert.ok(!/AMADEUS_API_KEY|X-API-Key|api\.amadeus\.com/.test(fs.readFileSync(`public/js/${f}`, 'utf8')), f);
});
