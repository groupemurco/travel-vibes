import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import { REGIONS, ETATS, etatDe, fuseau, hache, regionDe, distanceKm } from '../public/js/geo.js';
import { noter, classer } from '../public/js/score.js';
import { convient, endroitDans, itineraire, minutesDe, repondre, suggerer } from '../public/js/assistant.js';
import { assembler, classer as ranger, lireEtoiles, lireListes, propre } from '../scripts/decouvertes.mjs';
import { disparus } from '../scripts/enrichir.mjs';
import { plagesAuto, PLAGES } from '../scripts/plages.mjs';
const J = (f) => JSON.parse(fs.readFileSync(new URL(`../public/data/${f}`, import.meta.url)));
const plages = J('plages.json').plages, C = J('contenu.json'), dec = J('decouvertes.json');
const beau = { vague: 0.5, pluie: 10, rafales: 20, code: 1, tmax: 28, uv: 8 }, now = Date.parse('2027-01-25T15:00:00Z');
const ctxP = (o = {}) => ({ prevision: beau, recu: '2027-01-25T12:00:00Z', maintenant: now, ...o });

test('les trois États sont couverts, chaque région connaît le sien', () => {
  assert.ok(REGIONS.length >= 25); assert.ok(REGIONS.every((r) => ETATS.includes(r.etat))); assert.equal(new Set(REGIONS.map((r) => r.nom)).size, REGIONS.length);
  assert.equal(etatDe('Mérida'), 'Yucatán'); assert.equal(etatDe('Calakmul'), 'Campeche'); assert.equal(etatDe('Mahahual'), 'Quintana Roo');
  for (const e of ETATS) assert.ok(plages.some((p) => etatDe(p.region) === e), e);
});
test('heure locale de chaque côté de la limite du Quintana Roo', () => {
  const M = 'America/Merida', Q = 'America/Cancun';
  for (const [n, lat, lon, z] of [['Tihosuco', 20.19, -88.37, Q], ['J. M. Morelos', 19.75, -88.71, Q], ['Kantunilkín', 21.1, -87.49, Q], ['Holbox', 21.52, -87.38, Q], ['Xcalak', 18.27, -87.83, Q], ['Chetumal', 18.5, -88.3, Q], ['El Cuyo', 21.516, -87.678, M], ['Chemax', 20.655, -87.94, M], ['Peto', 20.13, -88.92, M], ['Mérida', 20.97, -89.62, M], ['Campeche', 19.84, -90.53, M], ['Xpujil', 18.507, -89.394, M]]) assert.equal(fuseau({ lat, lon }), z, n);
});
test('plage non évaluée : critères retirés, jamais inventés', () => {
  const p = plages.find((x) => x.auto), n = noter(p, 0, ctxP()); assert.ok(p); assert.equal(p.enfant, null); assert.equal(p.abri, null);
  assert.equal(n.composantes.enfant, null); assert.match(n.composantes.vagues.detail, /non évalué/); assert.ok(n.couverture < 100);
});
test('eau non conforme : la plage ne peut pas être recommandée', () => {
  const p = plages.find((x) => x.id === 'telchac'), t = Date.parse('2027-01-25T12:00:00Z'), n = noter(p, 0, ctxP({ maintenant: t })); assert.ok(n.note <= 15); assert.equal(n.baignade, 'deconseillee'); assert.match(n.alertes.join(), /non apte/);
});
test('découverte automatique de plages : ni hôtel, ni doublon', () => {
  const l = plagesAuto([{ i: 'n1', n: 'Playa Mahahual', c: 'plage', y: 18.7176, x: -87.7065 }, { i: 'n2', n: 'Hotel Beach Club', c: 'plage', y: 19.3, x: -87.45 }, { i: 'n3', n: 'Playa Nueva', c: 'plage', y: 19.3, x: -87.45 }]);
  assert.deepEqual(l.map((x) => x.id), ['osm-n3']); assert.equal(new Set(plages.map((p) => p.id)).size, plages.length); assert.ok(PLAGES.length >= 40);
});
test('Wikivoyage : modèles imbriqués, liens et mise en forme', () => {
  const l = lireListes({ titre: 'X', texte: "{{see\n| name='''Cenote''' [[Foo|Bar]] | url=https://a.mx | lat=20.1 | long=-88.2 | price={{MXN|50}} | lastedit=2024-01-02\n| content=Quiet [[cave|place]] with {{km|2}} of trail.\n}}\n* {{marker|type=eat|name=Lonchería|lat=20.2|long=-88.3}}, homemade panuchos. {{see|name=Sans position|content=x}}" });
  assert.equal(l.length, 2); assert.equal(l[0].n, 'Cenote Bar'); assert.equal(l[0].p, '50 MXN'); assert.equal(l[0].an, 2024); assert.equal(l[0].d, 'Quiet place with 2 of trail.'); assert.equal(l[1].g, 'manger'); assert.match(l[1].d, /homemade panuchos/);
  assert.equal(propre('<b>a</b><script>x</script>'), 'a x');
});
test('rangs : il faut une preuve', () => {
  assert.equal(ranger({ unesco: true }).e, 'incontournable'); assert.equal(ranger({ s: 30 }).e, 'incontournable'); assert.equal(ranger({ s: 8 }).e, 'populaire');
  assert.equal(ranger({ d: 'A quiet, beautiful beach.', g: 'faire', region: 'Sisal' }).e, 'tresor');
  assert.equal(ranger({ d: 'A beach.', g: 'faire', region: 'Sisal' }), null); assert.equal(ranger({ d: 'Best souvenir shop, popular with tourists and locals.', g: 'acheter', region: 'Cancún' }), null);
  for (const x of dec.liste) if (x.e) assert.ok(x.r.length, x.n);
});
test('filtre de qualité : hôtels, fiches vides, vieux restos introuvables et fermés sont écartés', () => {
  const b = { y: 20.9, x: -89.6, d: 'A nice family-run place with excellent regional food and a patio.', page: 'Mérida', h: null, p: null, t: null, u: null };
  const r = assembler({ annee: 2026, guide: [], lieux: [{ i: 'n9', n: 'Vieux Connu', c: 'resto', y: 20.9, x: -89.6 }], wikidata: [], listes: [{ ...b, n: 'Hotel X', g: 'manger', an: 2026 }, { ...b, n: 'Court', g: 'voir', d: 'Nice.', an: 2026 }, { ...b, n: 'Perdu', g: 'manger', an: 2015 }, { ...b, n: 'Vieux Connu', g: 'manger', an: 2015 }, { ...b, n: 'Fini', g: 'manger', an: 2026, d: 'This place is now closed after many years of good food.' }, { ...b, n: 'Loin', g: 'voir', y: 46.8, x: -71.2, an: 2026 }] });
  assert.deepEqual(r.liste.map((x) => x.n), ['Vieux Connu']); assert.equal(r.liste[0].i, 'n9');
});
test('découvertes livrées : dans la région, sourcées, identifiants uniques', () => {
  assert.ok(dec.liste.length > 250); assert.equal(new Set(dec.liste.map((x) => x.id)).size, dec.liste.length);
  for (const x of dec.liste) { assert.ok(regionDe({ lat: x.y, lon: x.x }), x.n); assert.ok(x.src.length && x.src.every((s) => s.u.startsWith('https://')), x.n); assert.ok(!x.u || /^https?:/.test(x.u)); if (x.photo) assert.ok(x.photo.auteur && x.photo.licence && x.photo.page, x.n); }
});
test('fermetures : signale un départ, pas un simple changement d’identifiant ni une panne', () => {
  const a = Array.from({ length: 50 }, (_, i) => ({ i: `n${i}`, n: `Resto ${i}`, c: 'resto', y: 20 + i / 100, x: -87.4 })), d = '2027-01-10T00:00:00Z';
  assert.deepEqual(disparus(a, a.slice(1), [], d).map((x) => x.i), ['n0']);
  assert.equal(disparus(a, [{ ...a[0], i: 'w77' }, ...a.slice(1)], [], d).length, 0);
  assert.equal(disparus(a, a.slice(1), [{ i: 'zz', n: 'Ancien', c: 'resto', y: 21, x: -88, vu: '2026-01-01T00:00:00Z' }], d).length, 1);
  const gros = Array.from({ length: 400 }, (_, i) => ({ i: `n${i}`, n: `R${i}`, c: 'resto', y: 20 + i / 500, x: -87.4 })); assert.equal(disparus(gros, gros.slice(200), [], d).length, 0);
});
test('étoiles Michelin lues sur Wikipédia', () => {
  const l = lireEtoiles('x\n|-\n! scope="row" | {{sort|Barra|[[La Barra de Huniik]]}}\n| Mex\n| [[Yucatán]] – [[Mérida, Yucatán|Mérida]]\n| {{Michelin stars table cell|stars=none}}\n| {{Michelin stars table cell|stars=1|none}}\n|-\n! scope="row" | [[Pujol]]\n| [[Mexico City]]\n| {{Michelin stars table cell|stars=2}}');
  assert.equal(l.length, 1); assert.equal(l[0].n, 'La Barra de Huniik'); assert.equal(l[0].etoiles, 1);
});

const rangs = (t, id) => (t === 'decouverte' ? dec.liste.find((x) => x.id === id)?.e : null);
const objets = dec.liste.map((x) => ({ type: 'decouverte', id: x.id, nom: x.n, lat: x.y, lon: x.x, g: x.g, region: regionDe({ lat: x.y, lon: x.x }), x }));
const ctx = (o = {}) => ({ pos: { lat: 20.2, lon: -87.455 }, maintenant: new Date(now), heure: 9, plages, activites: C.activites, restos: C.restos, lieux: [], villes: J('villes.json').villes, taux: { mxnParCad: 13.8, date: '2026-12-24' }, prevision: () => beau, classement: (j) => classer(plages, j, () => ctxP()), decouvertes: objets, tous: objets, rangDe: (x) => (x.x.e ? { e: x.x.e } : null), rang: rangs, cout: (a) => (a.prix?.adulte != null ? a.prix.adulte * 2 + (a.prix.enfant ?? 0) : a.types.includes('gratuit') ? 0 : null), ...o });
test('durées et âge', () => {
  assert.equal(minutesDe('1 h 30 à 2 h'), 90); assert.equal(minutesDe('2 à 3 h'), 120); assert.equal(minutesDe('Environ 20 min'), 20); assert.equal(minutesDe('Une demi-journée'), 240); assert.equal(minutesDe('Une journée ou plus'), 420); assert.equal(minutesDe(undefined), null);
  const a = { enfant: { v: 'non' }, ageMin: { v: '4 ans' } }; assert.equal(convient(a, 2.5), 'non'); assert.equal(convient(a, 6), 'prudence');
});
test('suggestions : temps, budget, âge et pluie sont respectés', () => {
  const l = suggerer(ctx(), { pos: ctx().pos, temps: 150, budget: 300, n: 9 }); assert.ok(l.length >= 2); assert.ok(l.every((x) => x.total <= 150 && !(x.cout > 300)));
  for (const x of l) if (x.type === 'activite') assert.notEqual(C.activites.find((a) => a.id === x.id).enfant.v, 'non');
  const p = suggerer(ctx({ prevision: () => ({ ...beau, pluie: 90 }) }), { pos: ctx().pos, temps: 540, n: 9 }); assert.ok(!p.some((x) => x.type === 'plage')); assert.ok(p[0].abri);
  assert.ok(!suggerer(ctx(), { pos: { lat: 21.28, lon: -89.26 }, temps: 200, n: 9 }).some((x) => x.id === 'telchac'));
});
test('assistant : destinations nouvelles, trésors, temps et budget', () => {
  const t = repondre('Quels sont les trésors cachés près de Mérida ?', ctx()); assert.ok(t.cartes.length); assert.ok(t.cartes.every((c) => rangs(c.type, c.id) === 'tresor'));
  const s = repondre('Que faire en 3 heures avec 500 pesos ?', ctx()); assert.ok(s.cartes.length); assert.match(s.texte, /500 pesos/);
  assert.equal(endroitDans('ou manger a homun', ctx().villes)?.nom, 'Homún'); assert.equal(endroitDans('ou manger a moins de 15 minutes', ctx().villes), null);
  const pl = itineraire(ctx({ activites: C.activites.filter((x) => x.region !== 'Uxmal') }), { region: 'Uxmal', jours: 1 }); assert.ok(pl[0].matin); assert.equal(pl[0].matin.type, 'decouverte');
  assert.match(repondre('1000 pesos en dollars', ctx()).texte, /\$\sCA/);
});
test('la clé des traductions est stable', () => { assert.equal(hache('abc'), hache('abc')); assert.notEqual(hache('abc'), hache('abd')); const k = new Set(dec.liste.filter((x) => x.d).map((x) => hache(x.d))); assert.ok(Object.keys(J('traductions.json').t).filter((x) => k.has(x)).length > 0); });
test('plages dans un rayon : Mahahual et Xcalak sont à portée', () => { const o = REGIONS.find((r) => r.nom === 'Mahahual'), n = (km) => plages.filter((p) => distanceKm(o, p) <= km).length; assert.ok(n(10) >= 2 && n(100) >= n(50) && n(50) >= n(10)); });
