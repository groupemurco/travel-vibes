import { test } from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
const mem = {}; globalThis.localStorage = { getItem: (k) => mem[k] ?? null, setItem: (k, v) => { mem[k] = v; } };
const { NEUTRE, aCombien, groupe, libelleAge, plusJeune, pourToi, profil, propre, reglerProfil, toutPetit, total } = await import('../public/js/profil.js');
const pose = (x) => reglerProfil({ ...NEUTRE, pret: true, ...x });

test('profil : neutre au départ, rien de personnel dans le code', () => {
  assert.equal(profil().pret, false); assert.equal(profil().adultes, 2); assert.deepEqual(profil().enfants, []); assert.equal(toutPetit(), false);
});
test('profil : une valeur abîmée ou importée ne casse rien', () => {
  const p = propre({ adultes: 99, enfants: ['x', 3, 400], gouts: ['inconnu'], rythme: 'fusée', secret: '<b>' });
  assert.ok(p.adultes <= 8 && p.adultes >= 1); assert.ok(p.enfants.every((a) => typeof a === 'number' && a >= 0 && a < 18)); assert.deepEqual(p.gouts, []); assert.equal(p.secret, undefined); assert.ok(propre(null));
});
test('profil : le total suit le groupe et avoue un tarif enfant inconnu', () => {
  pose({ adultes: 2, enfants: [3] });
  assert.deepEqual(total({ a: [100, 200], e: 50 }).total, [250, 450]);
  const t = total({ a: [100, 100], e: null }); assert.deepEqual(t.total, [200, 200]); assert.ok(t.inconnus);
  assert.deepEqual(total({ a: [100, 100], e: 0 }, { groupe: [50, 50], tete: [10, 10] }).total, [270, 270]);
  pose({ adultes: 1, enfants: [] }); assert.deepEqual(total({ a: [100, 100], e: null }).total, [100, 100]); assert.equal(aCombien(1), 'en solo');
});
test('profil : l’âge exact n’est repris que dans la tranche évaluée', () => {
  pose({ enfants: [3, 7] }); assert.equal(plusJeune(), 3); assert.ok(toutPetit()); assert.match(libelleAge(), /3 ans/);
  pose({ enfants: [1] }); assert.equal(libelleAge(), 'Avec un tout-petit'); assert.ok(groupe().length);
});
test('choisi pour toi : rien sans indice, une raison à chaque proposition', () => {
  const l = ['a', 'b', 'c'].map((id) => ({ cle: `activite:${id}`, id, nom: id, type: 'activite', region: 'Tulum', x: { types: ['cenote'], enfant: { v: 'oui' } } }));
  pose({}); const outils = { qualite: () => 60, distance: () => ({ km: 5, auto: 8 }), rare: () => false }, vide = { favoris: new Set(), notes: {}, visites: {}, trouver: (c) => l.find((x) => x.cle === c) };
  assert.equal(pourToi(l, vide, outils).length, 0);
  const r = pourToi(l, { ...vide, favoris: new Set(['activite:a']) }, outils); assert.ok(r.every((x) => x.raison && x.o.cle !== 'activite:a'));
});
// Les mots à ne jamais publier restent dans prive.txt, ignoré par Git. Sans ce fichier, seules les clés sont cherchées.
test('dépôt public : aucune clé ni mot privé', () => {
  const lire = (u) => fs.readFileSync(new URL(u, import.meta.url), 'utf8'); let mots = [];
  try { mots = lire('../prive.txt').split('\n').map((x) => x.trim()).filter(Boolean); } catch {}
  const re = new RegExp(['AIza[\\w-]{30}', 'gh[pousr]_\\w{30}', ...mots].join('|'), 'i');
  const l = ['public', 'scripts', 'tests', '.github', '.claude/skills'].flatMap((d) => fs.readdirSync(new URL(`../${d}`, import.meta.url), { recursive: true, withFileTypes: true }).filter((f) => f.isFile() && /\.(js|mjs|json|yml|md|html|css|webmanifest)$/.test(f.name)).map((f) => `${f.parentPath}/${f.name}`)).filter((f) => !/vendor|skill-creator|lieux\.json/.test(f));
  assert.ok(l.length > 60); for (const f of l) assert.doesNotMatch(fs.readFileSync(f, 'utf8'), re, f);
  assert.doesNotMatch(lire('../LISEZ-MOI.md'), re);
});
