import { test } from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import { compiler } from '../scripts/cartes.mjs';
import { jugerCarte, jugerFichier, jugerMenu } from '../scripts/verifier-sources.mjs';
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
  assert.equal(jugerFichier('lundi|512', { etat: 'inchange', marque: 'mardi|512' }, j).etat, 'inchange'); assert.equal(jugerFichier('m1', null, j).etat, 'inchange'); assert.equal(jugerFichier('m2', { etat: 'inchange', marque: 'm1' }, j).etat, 'change'); assert.equal(jugerFichier(null, { etat: 'inchange', date: 'avant', marque: 'm1' }, j).date, 'avant');
});
test('contrôle d’une carte : une page partiellement lue sert de repère, pas d’alerte', () => {
  const c = { pages: ['a'], s: [{ l: [100, 200, 300, 40].map((n) => ({ p: [n] })) }] }, j = '2027-02-01T00:00:00Z', un = jugerCarte(c, { a: { t: '$100 $200 $300' } }, null, j);
  assert.equal(un.etat, 'vu'); assert.equal(jugerCarte(c, { a: { t: '$100 $200 $300' } }, un, j).etat, 'vu'); assert.equal(jugerCarte(c, { a: { t: '$150 $250 $300' } }, un, j).etat, 'doute');
});
test('recherche par plat : sans accent, en français ou en espagnol, le recommandé et le proche d’abord', async () => {
  const { chercherPlats } = await import('../public/js/recherche.js'), l = chercherPlats(C, R, 'cochinita');
  assert.ok(l.some((x) => x.o.id === 'cochi-loka')); assert.ok(l.every((x) => /cochinita/i.test(`${x.x.n} ${x.x.f}`))); assert.equal(l[0].x.r, 1);
  assert.ok(chercherPlats(C, R, 'crevettes').length); assert.equal(chercherPlats(C, R, 'le menu').length, 0); assert.ok(chercherPlats(null, R, 'cochinita').every((x) => !x.x.p.length));
});
test('assistant : un plat précis mène au bon menu, avec son prix', async () => {
  const { repondre } = await import('../public/js/assistant.js'), ctx = (o) => ({ pos: { lat: 20.62, lon: -87.08 }, plages: [], activites: [], restos: R, lieux: [], cartes: C, prevision: () => null, classement: () => [], maintenant: new Date('2027-02-10T18:00:00Z'), heure: 13, ...o });
  const a = repondre('Où manger de la cochinita ?', ctx()); assert.match(a.texte, /cochinita.*29.*MXN/i); assert.ok(a.cartes.some((c) => c.id === 'cochi-loka'));
  const b = repondre('Où manger de la cochinita à Mérida ?', ctx()); assert.ok(b.cartes.every((c) => R.find((r) => r.id === c.id).region === 'Mérida'));
  const d = repondre('Où manger des tacos ?', ctx()); assert.match(d.texte, /avis recoupés/);
  assert.doesNotMatch(repondre('Où manger du homard thermidor à Bacalar ?', ctx()).texte, /menus que j’ai lus/);
});
test('menu officiel sans prix : plats retirés, prix qui apparaissent, page illisible sans effet', () => {
  const P = [['Taco de jaiba', 'a'], ['Pulpo a la leña', 'b'], ['Flan', 'c']], j = '2027-02-01T00:00:00Z', un = jugerMenu(P, { t: 'TACO DE JAIBA mango PULPO A LA LEÑA quesillo FLAN' }, null, 'avant');
  assert.deepEqual([un.etat, un.base.length, un.partis, un.prix], ['vu', 3, undefined, undefined]);
  assert.deepEqual(jugerMenu(P, { t: 'Taco de jaiba mango $240 Pulpo a la leña $1,250 Postres' }, un, j), { etat: 'vu', date: j, base: un.base, partis: ['Flan'], prix: { 'Taco de jaiba': 240, 'Pulpo a la leña': 1250 } });
  assert.equal(jugerMenu(P, { t: 'Taco de jaiba $12 USD Pulpo a la leña $25 Flan $9' }, un, j).prix, undefined);
  assert.equal(jugerMenu(P, { t: 'Menú nuevo, flan' }, un, j).etat, 'doute'); assert.deepEqual([jugerMenu(P, {}, un, j).etat, jugerMenu(P, {}, un, j).date], ['vu', 'avant']); assert.equal(jugerMenu(P, {}, null, j).etat, 'illisible');
});
test('plats sans prix : courts, traduits, avec un menu officiel, et trouvables', async () => {
  for (const [id, t] of Object.entries(T)) if (t.plats) { assert.ok(t.menus?.length, id); assert.ok(!C[id], `${id} a déjà une carte avec prix`); for (const [n, f] of t.plats) assert.ok(n && f && n.length < 45 && f.length < 70, `${id} : ${n}`); }
  const { chercherPlats } = await import('../public/js/recherche.js'), l = chercherPlats(C, R, 'pastor negro'); assert.ok(l.some((x) => x.o.id === 'kisin' && !x.x.p.length));
});
