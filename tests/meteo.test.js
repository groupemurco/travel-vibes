import test from 'node:test'; import assert from 'node:assert/strict'; import { adresseMer, fusionner, pointsMeteo, rangerMeteo } from '../public/js/meteo.js';
const jour = (n) => ({ daily: { time: ['2027-01-25'], weather_code: [n], temperature_2m_max: [28], temperature_2m_min: [21], precipitation_probability_max: [10], wind_speed_10m_max: [15], wind_gusts_10m_max: [25], uv_index_max: [8] } });
test('météo : une mer sans réponse laisse les vagues inconnues', () => {
  const pts = pointsMeteo([{ id: 'a', lat: 20, lon: -87, eau: 'mer' }, { id: 'b', lat: 18, lon: -88, eau: 'lagune' }], [{ nom: 'Tulum', lat: 20.2, lon: -87.4 }]), mer = pts.filter((p) => p.mer); assert.equal(mer.length, 1);
  assert.match(adresseMer(mer), /latitude=20&longitude=-87&/); const ciel = [jour(1), jour(2), jour(3)], r = rangerMeteo(ciel, null, pts, mer, 'x');
  assert.equal(r.a.jours['2027-01-25'].vague, null); assert.equal(r['r:Tulum'].jours['2027-01-25'].code, 3);
  const v = rangerMeteo(ciel, { current: { sea_surface_temperature: 27 }, daily: { time: ['2027-01-25'], wave_height_max: [0.6] } }, pts, mer, 'x'); assert.equal(v.a.jours['2027-01-25'].vague, 0.6); assert.equal(v.a.eau, 27); assert.equal(v.b.eau, undefined);
});
test('météo de secours : la prévision la plus récente gagne, avec sa vraie date', () => {
  const vieux = { recu: '2027-01-25T09:00:00Z' }, neuf = { recu: '2027-01-25T15:00:00Z' };
  assert.deepEqual(fusionner({ a: vieux, b: neuf }, { a: neuf, b: vieux, c: vieux }), { a: neuf, b: neuf, c: vieux }); assert.deepEqual(fusionner(undefined, { a: neuf }), { a: neuf });
});
