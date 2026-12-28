import { test } from 'node:test'; import assert from 'node:assert/strict';
import { citer, GUIDES, nomme, reperer, variantes } from '../scripts/reperage.mjs';
const [a, b] = GUIDES.filter((g) => g.r[0] === 'Playa del Carmen'), l = (n, i = 'n1') => ({ i, n, c: 'resto', y: 20.634, x: -87.077 }), t = '2027-02-01T00:00:00Z';
test('repérage : un nom vague ou écrit comme un mot courant ne prouve rien', () => {
  for (const n of ['Restaurante', 'Taquería', 'Café Central', 'Antojitos Playa del Carmen']) assert.equal(variantes(n).length, 0, n);
  assert.ok(nomme('go to El Ingrato for tacos', 'Taquería El Ingrato')); assert.ok(!nomme('un ingrato, el ingrato', 'El Ingrato'));
});
test('repérage : deux guides requis, fiche existante écartée, preuve gardée si la page est illisible', () => {
  const base = { lieux: [l('El Ingrato')], restos: [], avant: null, maintenant: t }, p = { [a.u]: { t: 'El Ingrato' }, [b.u]: { t: 'El Ingrato' } };
  const r = reperer({ ...base, pages: p }); assert.equal(r.liste.length, 1); assert.equal(reperer({ ...base, pages: { [a.u]: p[a.u] } }).liste.length, 0);
  assert.equal(reperer({ ...base, pages: p, restos: [{ nom: 'El Ingrato', lat: 20.63, lon: -87.08 }] }).liste.length, 0);
  assert.equal(reperer({ ...base, pages: { [a.u]: p[a.u] }, avant: r }).liste[0].g.length, 2);
});
test('tables du guide : seuls les guides de la bonne ville comptent, et une page illisible garde sa preuve', () => {
  const g = GUIDES.find((x) => x.r[0] === 'Tulum'), h = GUIDES.find((x) => x.r[0] === 'Mérida' && x.r.length === 1), restos = [{ id: 'a', nom: 'Hartwood', lat: 20.19, lon: -87.44 }];
  const un = citer({ pages: { [g.u]: { t: 'We loved Hartwood.' }, [h.u]: { t: 'Hartwood' } }, restos }); assert.deepEqual(un, { a: [[g.n, g.u]] });
  assert.deepEqual(citer({ pages: {}, restos, avant: un }), un); assert.deepEqual(citer({ pages: { [g.u]: { t: 'Rien ici.' } }, restos, avant: un }), {});
});
