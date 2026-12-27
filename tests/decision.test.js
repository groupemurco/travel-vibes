import { test } from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import { compiler } from '../scripts/syntheses.mjs';
import { juger, montants } from '../scripts/verifier-sources.mjs';
const lire = (n) => JSON.parse(fs.readFileSync(new URL(`../public/data/${n}.json`, import.meta.url), 'utf8'));
const S = compiler(), C = lire('contenu'), P = lire('plages').plages;
const ids = new Set([...C.activites.map((x) => `activite:${x.id}`), ...C.restos.map((x) => `resto:${x.id}`), ...P.map((x) => `plage:${x.id}`)]);
const phrases = (x) => [...x.plus, ...x.moins, ...Object.values(x.th), ...Object.values(x.bon), x.tn, x.rn].filter(Boolean);

test('chaque synthèse vise une fiche existante, cite des sources réelles et tranche', () => {
  for (const [k, x] of Object.entries(S)) {
    assert.ok(ids.has(k), k); if (x.ref) { assert.ok(S[x.ref] && !S[x.ref].ref, k); continue; }
    assert.ok(['oui', 'selon', 'non'].includes(x.v) && x.p.length < 110, k); assert.ok(x.src.length, k);
    for (const s of x.src) assert.match(s.u, /^https?:\/\//, k);
    for (const f of [...phrases(x), ...x.x]) for (const i of f.s ?? []) assert.ok(x.src[i], `${k} : source ${i} absente`);
  }
});
test('les avis et les prix portent toujours une source, et aucune source interdite', () => {
  for (const [k, x] of Object.entries(S)) {
    if (x.ref) continue;
    for (const f of [...x.plus, ...x.moins]) assert.ok(f.s?.length, `${k} : « ${f.t} » sans source`);
    if (x.t) assert.ok(x.tn?.s?.length, `${k} : prix sans source`); if (x.r) assert.ok(x.rn?.s?.length, `${k} : repas sans source`);
    for (const s of x.src) assert.doesNotMatch(new URL(s.u).host, /tripadvisor|yelp|google|guide\.michelin/, k);
    for (const r of [x.t?.a, x.r?.a]) if (r) assert.ok(r[0] <= r[1], k);
  }
});
test('contrôle des sources : absent seulement si toutes les pages citées ont été lues', () => {
  const x = { src: [{ n: 'A', u: 'a' }, { n: 'B', u: 'b' }], tn: { t: 'Entrée à 300 pesos en 2026.', s: [0, 1] }, x: [] }, j = '2027-02-01T00:00:00Z';
  assert.deepEqual(montants(x).map((m) => m.n), [300]);
  assert.equal(juger(x, { a: { t: 'Entrada $300 MXN' }, b: { refuse: true } }, null, j).etat, 'vu');
  assert.equal(juger(x, { a: { t: 'Entrada $450 MXN' }, b: { refuse: true } }, { etat: 'vu', date: 'avant' }, j).etat, 'vu');
  assert.equal(juger(x, { a: { t: 'Entrada $450 MXN' }, b: { refuse: true } }, { etat: 'vu', date: 'avant' }, j).date, 'avant');
  const d = juger(x, { a: { t: 'Entrada $450' }, b: { t: 'cerrado' } }, null, j); assert.equal(d.etat, 'doute'); assert.deepEqual(d.absents, [300]);
  assert.equal(juger(x, {}, null, j).etat, 'illisible');
});
test('galeries : photos libres, créditées, hébergées par Wikimedia et rattachées à une fiche', () => {
  const G = lire('galeries');
  for (const [k, l] of Object.entries(G)) {
    assert.ok(ids.has(k), k); assert.ok(l.length <= 7, k); assert.equal(new Set(l.map((p) => p.url)).size, l.length, k);
    for (const p of l) { assert.match(p.url, /^https:\/\/(upload|thumb)\.wikimedia\.org\//, k); assert.match(p.page, /^https:\/\/commons\.wikimedia\.org\//, k); assert.match(p.licence, /^(CC0|Public domain|CC BY(-SA)? \d)/i, k); assert.ok(p.auteur && p.legende, `${k} : crédit ou légende absent`); }
  }
});
test('galeries : licence libre, auteur, légende et lieu existant pour chaque photo', async () => {
  const g = JSON.parse(await (await import('node:fs/promises')).readFile(new URL('../public/data/galeries.json', import.meta.url), 'utf8')), l = Object.entries(g.galeries ?? g).filter(([k]) => k.includes(':'));
  assert.ok(l.length > 40);
  for (const [k, photos] of l) { assert.ok(photos.length <= 7, k); assert.equal(new Set(photos.map((p) => p.page)).size, photos.length, `${k} : doublon`);
    for (const p of photos) { assert.ok(p.auteur && p.legende, k); assert.match(p.licence, /^(CC BY|CC0|CC-BY|Public domain|Domaine public)/i, k); assert.doesNotMatch(p.licence, /NC|ND/, k); assert.match(p.page, /^https:\/\/commons\.wikimedia\.org\//); } }
});
