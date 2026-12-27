import { test } from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import { compiler } from '../scripts/cartes.mjs';
import { jugerCarte, jugerFichier } from '../scripts/verifier-sources.mjs';
const lire = (n) => JSON.parse(fs.readFileSync(new URL(`../public/data/${n}.json`, import.meta.url), 'utf8'));
const T = JSON.parse(fs.readFileSync(new URL('../scripts/tables.json', import.meta.url), 'utf8')), C = compiler(undefined, T), S = lire('syntheses'), R = lire('contenu').restos;
test('chaque carte vise un restaurant, cite sa page, sa date et des prix plausibles en pesos', () => {
  for (const [id, c] of Object.entries(C)) {
    assert.ok(R.some((r) => r.id === id), id); assert.match(c.lu, /^20\d\d-\d\d-\d\d$/, id); assert.ok(c.pages.length && c.pages.every((u) => /^https?:/.test(u)), id);
    assert.doesNotMatch(c.pages.join(), /tripadvisor|yelp|google/, id); assert.ok(c.repas[0] <= c.repas[1] && c.dit, id);
    for (const x of c.s.flatMap((s) => s.l)) { assert.ok(x.n && x.f, `${id} : plat sans nom`); assert.ok(x.p.length <= 2 && x.p[0] <= x.p.at(-1) && x.p[0] >= 20 && x.p.at(-1) <= 3000, `${id} : ${x.n}`); }
  }
});
test('un plat n’est dit recommandé que si une synthèse ou le menu le nomme', () => {
  for (const [id, c] of Object.entries(C)) if (c.s.some((s) => s.l.some((x) => x.r && !/plus vendu/.test(x.f)))) assert.ok(S[`resto:${id}`]?.th.plats || id === 'delcielo', id);
});
test('un menu relevé par un tiers le dit partout', () => { for (const [id, c] of Object.entries(C)) if (c.tiers) { assert.equal(T[id].tiers, c.tiers, id); assert.equal(R.find((r) => r.id === id).table.repas.tiers, c.tiers, id); } });
test('contrôle d’une carte : page illisible ne prouve rien, prix disparus la mettent en doute', () => {
  const c = { pages: ['a'], s: [{ l: [{ p: [100] }, { p: [200, 300] }] }] }, j = '2027-02-01T00:00:00Z', vu = { etat: 'vu', date: 'avant' };
  assert.equal(jugerCarte(c, { a: { t: '$100 $200 $300' } }, null, j).etat, 'vu');
  assert.equal(jugerCarte(c, { a: { refuse: true } }, vu, j).date, 'avant');
  assert.equal(jugerCarte(c, { a: { t: '$110 $220 $330' } }, vu, j).etat, 'doute');
  assert.equal(jugerFichier('m1', null, j).etat, 'inchange'); assert.equal(jugerFichier('m2', { etat: 'inchange', marque: 'm1' }, j).etat, 'change'); assert.equal(jugerFichier(null, { etat: 'inchange', date: 'avant', marque: 'm1' }, j).date, 'avant');
});
test('contrôle d’une carte : une page partiellement lue sert de repère, pas d’alerte', () => {
  const c = { pages: ['a'], s: [{ l: [100, 200, 300, 40].map((n) => ({ p: [n] })) }] }, j = '2027-02-01T00:00:00Z', un = jugerCarte(c, { a: { t: '$100 $200 $300' } }, null, j);
  assert.equal(un.etat, 'vu'); assert.equal(jugerCarte(c, { a: { t: '$100 $200 $300' } }, un, j).etat, 'vu'); assert.equal(jugerCarte(c, { a: { t: '$150 $250 $300' } }, un, j).etat, 'doute');
});
