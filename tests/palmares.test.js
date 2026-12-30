import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { LISTES, classer, cote } from '../public/js/palmares.js';
const lire = (n) => JSON.parse(fs.readFileSync(new URL(`../public/data/${n}.json`, import.meta.url)));
const C = lire('contenu'), S = lire('syntheses'), K = lire('commander'), objet = (type) => (x) => ({ cle: `${type}:${x.id}`, type, id: x.id, nom: x.nom, region: x.region, lat: x.lat, lon: x.lon, x });
const O = [...C.restos.map(objet('resto')), ...C.activites.map(objet('activite'))], synthese = (o) => { const s = S[o.cle]; return s?.ref ? S[s.ref] : s ?? null; }, i = { commander: K, synthese };

test('chaque classement est assez fourni et ne montre rien de déconseillé', () => {
  for (const [k, L] of Object.entries(LISTES)) {
    const l = classer(k, O, i); if (process.env.VOIR) console.log(`\n${L.t} : ${l.map((x) => `${x.o.nom} ${Math.round(x.n)}/${x.sources}`).join(', ')}`);
    assert.ok(l.length >= (L.max === 20 ? 20 : 8), `${k} : ${l.length}`); assert.ok(l.length <= L.max); assert.equal(new Set(l.map((x) => x.o.cle)).size, l.length);
    for (const x of l) { assert.notEqual(synthese(x.o)?.v, 'non', x.o.cle); assert.ok(x.sources > 0, x.o.cle); if (L.lieu) assert.equal(x.o.region, L.lieu, x.o.cle); }
  }
});
test('le nombre de sources pèse plus qu’un avis isolé, et un classement change avec les données', () => {
  const fausse = (id, n) => ({ cle: `resto:${id}`, type: 'resto', id, region: 'Tulum', x: { styles: ['tacos'], guides: Array.from({ length: n }, (_, j) => ({ nom: `g${j}`, url: `https://g${j}.com/` })) } }), un = fausse('un', 1), six = fausse('six', 6);
  const v = { synthese: () => ({ v: 'oui', src: [], plus: [], moins: [] }) }; assert.ok(cote(six, v).p > cote(un, v).p + 20);
  assert.deepEqual(classer('tacos', [un, six], v).map((x) => x.o.id), ['six', 'un']);
  assert.deepEqual(classer('tacos', [un, six], { ...v, note: (c) => (c === 'resto:un' ? 5 : null) }).map((x) => x.o.id)[0], 'un', 'ta note compte'); assert.deepEqual(classer('tacos', [un, six], { ...v, note: (c) => (c === 'resto:six' ? 2 : null) }).map((x) => x.o.id), ['un']);
  assert.deepEqual(classer('tacos', [un, six], { ...v, ecarte: (o) => o.id === 'six' }).map((x) => x.o.id), ['un']);
  const meme = { ...fausse('meme', 0), x: { styles: ['tacos'], guides: [1, 2, 3].map((j) => ({ nom: 'x', url: `https://seul.com/${j}` })) } }; assert.equal(cote(meme, v).n, 1, 'trois pages du même site font une source');
});
test('« quoi commander » ne nomme jamais un plat sans source ouverte', () => {
  for (const [cle, k] of Object.entries(K)) {
    assert.ok(O.some((o) => o.cle === cle), cle); assert.ok(k.src.length, cle); assert.ok((k.top?.length ?? 0) <= 3, cle); if (!k.top) assert.ok(k.sp?.s?.length || k.boire?.s?.length, cle);
    for (const t of k.top ?? []) assert.ok(t.s?.length, `${cle} : ${t.t}`); for (const c of ['sp', 'prix', 'boire', 'dessert', 'eviter']) if (k[c]) assert.ok(k[c].s?.length, `${cle} ${c}`);
    assert.ok(k.moi?.t, cle); for (const x of k.src) { assert.match(x.u, /^https?:\/\//); assert.doesNotMatch(x.u, /google\.|tripadvisor|yelp\.|guide\.michelin|tomato\.mx|bistroalegria\.com|lahojaverde\.com|lapebeta\.com|rawlovetulum\.com|asianbodega\.com\/menu/, cle); }
    if (k.cafe) assert.match(k.cafe.v, /^(oui|bon|decor)$/);
  }
});
