import test from 'node:test'; import assert from 'node:assert/strict';
import { rattacher, souvenirDe } from '../public/js/souvenirs.js'; import { norm } from '../public/js/assistant.js';
const o = (cle, nom, lat, lon) => ({ cle, nom, lat, lon, type: cle.split(':')[0], cat: 'Commerce', c: 'marche' });
const idx = (...l) => new Map(l.map((x) => [x.cle, x]));
const avant = o('lieu:n1', 'Frutería El Paisano', 20.21, -87.46), s = { 'lieu:n1': souvenirDe(avant) };
test('un favori dont le numéro change est retrouvé par son nom et sa position', () => {
  const r = rattacher(['lieu:n1'], s, idx(o('lieu:w9', 'Fruteria el paisano', 20.2101, -87.4601)), norm);
  assert.equal(r.deplaces.get('lieu:n1'), 'lieu:w9'); assert.equal(r.perdus.length, 0); assert.ok(r.garde['lieu:w9']);
});
test('une autre succursale du même nom ne prend pas sa place', () => {
  const r = rattacher(['lieu:n1'], s, idx(o('lieu:w9', 'Frutería El Paisano', 20.63, -87.08)), norm);
  assert.deepEqual(r.perdus, ['lieu:n1']); assert.equal(r.garde['lieu:n1'].n, 'Frutería El Paisano');
});
test('un favori toujours présent ne bouge pas, un favori sans souvenir n’invente rien', () => {
  const r = rattacher(['lieu:n1', 'lieu:n2'], {}, idx(avant), norm);
  assert.equal(r.deplaces.size, 0); assert.deepEqual(Object.keys(r.garde), ['lieu:n1']);
});
