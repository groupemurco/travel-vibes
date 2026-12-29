import { test } from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs/promises';
import { couvrir } from '../scripts/couverture.mjs'; import { GUIDES_SORTIES, repererSorties } from '../scripts/reperage.mjs'; import { horsSujet } from '../scripts/lieux.mjs';
const lire = async (n) => JSON.parse(await fs.readFile(new URL(`../public/data/${n}.json`, import.meta.url), 'utf8')), rien = { activites: [], restos: [], plages: [], lieux: [], evenements: [] };
test('couverture : une fiche remplit un genre, un point sur la carte n’en remplit qu’une part', () => {
  const vide = couvrir(rien), musee = { i: 'n1', n: 'Museo X', c: 'musee', y: 20.97, x: -89.62, w: 'https://exemple.mx' }, carte = couvrir({ ...rien, lieux: [musee] });
  const v = (c) => c.villes.find((x) => x.nom === 'Mérida'); assert.equal(v(vide).note, 0); assert.ok(v(carte).note > 0 && v(carte).note < 25);
  assert.ok(carte.manques.some((m) => m.ville === 'Mérida' && m.pistes?.[0][1] === 'https://exemple.mx')); assert.ok(vide.manques.every((m, i, l) => !i || l[i - 1].rang >= m.rang));
});
test('couverture : pas de plage attendue dans une ville de l’intérieur, aucun repas offert comme sortie', () => {
  const c = couvrir(rien); for (const n of ['Valladolid', 'Mérida', 'Calakmul']) assert.ok(!c.manques.some((m) => m.ville === n && m.genre === 'plage'), n);
  const r = couvrir({ ...rien, restos: [{ nom: 'A', region: 'Mérida', styles: ['tacos'] }] }).villes.find((x) => x.nom === 'Mérida'); assert.equal(Object.values(r.cases).filter(([f]) => f).length, 1);
});
test('couverture publiée : notes plausibles et chaque genre nommé', async () => {
  const c = await lire('couverture'); assert.ok(c.villes.length >= 20); for (const v of c.villes) { assert.ok(v.note >= 0 && v.note <= 100, v.nom); for (const k of Object.keys(v.cases)) assert.ok(c.genres[k], k); }
});
test('sorties repérées : deux guides indépendants, un seul ne suffit pas', () => {
  const [a, b] = GUIDES_SORTIES.filter((g) => g[0]?.includes?.('Mérida') || g.r?.[0] === 'Mérida'), l = { i: 'n9', n: 'Museo Quetzalcoyotl', c: 'musee', y: 20.97, x: -89.62 }, base = { lieux: [l], restos: [], avant: null, maintenant: '2027-02-01T00:00:00Z' }, p = { [a.u]: { t: 'visit Museo Quetzalcoyotl' }, [b.u]: { t: 'the Museo Quetzalcoyotl is free' } };
  assert.equal(repererSorties({ ...base, pages: p }).liste.length, 1); assert.equal(repererSorties({ ...base, pages: { [a.u]: p[a.u] } }).liste.length, 0);
});
test('carte : les bibliothèques d’école et les bazars ne passent pas pour des sorties', async () => {
  for (const [c, n] of [['musee', 'Bazar del Centro'], ['biblio', 'Biblioteca Universitaria'], ['nautique', 'Skydive Playa']]) assert.ok(horsSujet({ c, n }), n);
  assert.ok(!horsSujet({ c: 'musee', n: 'Gran Museo del Mundo Maya' })); const l = await lire('lieux'); assert.equal((l.lieux ?? l.liste ?? l).filter(horsSujet).length, 0);
});
