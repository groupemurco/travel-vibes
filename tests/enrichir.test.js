import test from 'node:test'; import assert from 'node:assert/strict';
import { associer, montantPresent, juger, nouveaux, aVerifier } from '../scripts/enrichir.mjs';
test('un montant est reconnu sous ses formes courantes, sans faux positif', () => {
  for (const t of ['$1,400 MXN', '1400 pesos', '1 400', '1.400']) assert.ok(montantPresent(t, 1400), t);
  for (const t of ['11400', '14000', '1400.5'.replace('.5', '0'), '2,1400']) assert.ok(!montantPresent(t, 1400), t);
  assert.ok(montantPresent('$265.00', 265)); assert.ok(!montantPresent('1265', 265));
});
test('prix : confirmé, changé, ou inconnu si la page ne répond pas', () => {
  const x = { montants: [589, 418] }, plein = 'x'.repeat(600), d1 = '2027-02-01T00:00:00Z', d2 = '2027-02-08T00:00:00Z';
  const a = juger(x, { ok: true, texte: `${plein} 589 et 418` }, null, d1); assert.equal(a.etat, 'confirme');
  const b = juger(x, { ok: true, texte: `${plein} 620 et 418` }, a, d2); assert.equal(b.etat, 'change'); assert.equal(b.date, d2);
  assert.deepEqual(juger(x, { ok: false, texte: '' }, a, d2), { ...a, essai: d2 });
  assert.equal(juger(x, null, null, d1).etat, 'illisible');
});
test('association : même nom et même endroit, jamais un resto pour un cénote', () => {
  const act = [{ id: 'dos-ojos', nom: 'Cenote Dos Ojos', lat: 20.32, lon: -87.39 }], l = (i, n, c, dy, h) => ({ i, n, c, y: 20.32 + dy, x: -87.39, h });
  assert.deepEqual(associer(act, [], [l('n1', 'Dos Ojos', 'resto', 0.0012, '24/7')]), {});
  assert.equal(associer(act, [], [l('n2', 'Cenote Dos Ojos', 'cenote', 0.001, 'Mo-Su 08:00-17:00')])['dos-ojos'].h, 'Mo-Su 08:00-17:00');
  assert.deepEqual(associer(act, [], [l('n3', 'Cenote Dos Ojos', 'cenote', 0.05)]), {});
});
test('nouveautés : aucune à la première collecte, puis 60 jours, sans doublon renommé', () => {
  const p = (i, n, y = 20) => ({ i, n, c: 'resto', y, x: -87 }), d = '2027-02-01T00:00:00Z';
  assert.deepEqual(nouveaux(null, [p('n1', 'A')], null, d), []);
  const n = nouveaux([p('n1', 'A')], [p('n1', 'A'), p('n2', 'B', 20.1), p('w9', 'A')], [], d); assert.deepEqual(n.map((x) => x.i), ['n2']);
  assert.deepEqual(nouveaux([p('n1', 'A'), p('n2', 'B', 20.1)], [p('n1', 'A'), p('n2', 'B', 20.1)], n, '2027-03-01T00:00:00Z').map((x) => x.i), ['n2']);
  assert.deepEqual(nouveaux([p('n2', 'B')], [p('n2', 'B')], n, '2027-04-15T00:00:00Z'), []);
});
test('les prix sans source précise ne sont pas déclarés vérifiés', () => assert.deepEqual(aVerifier([{ id: 'a', prix: { adulte: 50, url: 'https://www.openstreetmap.org/' } }, { id: 'b', prix: null }]), []));
