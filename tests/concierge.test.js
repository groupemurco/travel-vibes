import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { composer, cleDe, fenetre } from '../public/js/concierge.js';
import { ecart, ouvert } from '../public/js/heures.js';
import { fuseau, REGIONS } from '../public/js/geo.js';
import { DESTINATION } from '../public/js/destination.js';
import { repondre } from '../public/js/assistant.js';
import { versIcs } from '../public/js/ics.js';
import { coder, lire } from '../public/js/partage.js';
import { bilanDepenses, depense, relireDepenses } from '../public/js/depenses.js';
const lireJson = (n) => JSON.parse(fs.readFileSync(new URL(`../public/data/${n}.json`, import.meta.url)));
const C = lireJson('contenu'), P = lireJson('plages').plages, O = lireJson('fiches').osm, L = lireJson('lieux').lieux;
const beau = { pluie: 10, code: 1, tmax: 29 }, date = '2027-02-03'; // un mercredi
const ouvertA = (o, j, m) => { const x = o.h ?? O[o.id]?.h; return x ? ouvert(x, new Date(+new Date(`${date}T00:00:00-05:00`) + j * 864e5 + m * 6e4), 'America/Cancun') : null; };
const ctx = (o = {}) => ({ pos: { nom: 'Tulum', lat: 20.2114, lon: -87.4654 }, activites: C.activites, restos: C.restos, plages: P, lieux: L, decouvertes: [], maintenant: new Date(`${date}T14:00:00Z`), heure: 9, age: 2.5, prevision: () => beau, classement: () => P.map((p) => ({ plage: p, note: 60, baignade: 'ok' })), cout: (a) => (a.prix?.adulte != null ? a.prix.adulte * 2 : null), coutRepas: () => 500, ouvertA, ...o });

test('partout, une journée se tient : pas de chevauchement, route comprise, retour à l’heure', () => {
  let pleines = 0;
  for (const r of REGIONS) for (const [debut, fin, age] of [[540, 1080, 2.5], [480, 1200, 40], [840, 1080, 2.5]]) {
    const j = composer(ctx({ pos: r }), { debut, fin, age }); if (!j.etapes.length) continue; pleines++;
    let t = j.debut; for (const e of j.etapes) { assert.ok(e.de >= t + (e.route?.auto ?? 0) - 1, `${r.nom} ${e.nom}`); assert.ok(e.a > e.de); t = e.a; }
    assert.ok(j.retour.a <= fin + 20, `${r.nom} rentre à ${j.retour.a}`); assert.notEqual(j.etapes.at(-1).genre, 'sieste');
    const cles = j.etapes.filter((e) => e.type).map(cleDe); assert.equal(new Set(cles).size, cles.length); assert.ok(!cles.some((c) => /traversier/.test(c)), r.nom);
  }
  assert.ok(pleines > 55, String(pleines));
});
test('un lieu fermé ce jour-là, ou trop tard pour la dernière entrée, n’est pas proposé', () => {
  const tz = (pos) => (o) => ecart(fuseau(pos), fuseau(o));
  for (let jour = 0; jour < 7; jour++) for (const pos of REGIONS) {
    const d = (3 + jour) % 7; for (const e of composer(ctx({ pos, ouvertA: (o, j, m) => ouvertA(o, j, m - ecart('America/Cancun', fuseau(pos))) }), { jour, sorties: 3, age: 30 }).etapes) {
      if (e.type === 'activite') { const f = fenetre(C.activites.find((a) => a.id === e.id).horaires?.v, d); assert.notEqual(f, 'ferme', e.id); if (f) { const k = tz(pos)(e); assert.ok(e.de + k >= f[0] && e.de + k <= f[1] && e.a + k <= f[2], e.id); assert.equal(e.decalage, k); } else assert.match(e.doute, /non vérifiées/); }
      if (e.type === 'resto') assert.notEqual(ouvertA(e, jour, e.de - ecart('America/Cancun', fuseau(pos))), false, e.id);
    }
  }
});
test('les horaires écrits en français se lisent sans deviner', () => {
  assert.deepEqual(fenetre('8 h à 17 h, dernière entrée à 15 h 30', 2), [480, 930, 1020]); assert.equal(fenetre('Mardi au dimanche, 9 h à 18 h', 1), 'ferme'); assert.deepEqual(fenetre('Mardi au dimanche, 9 h à 18 h', 0), [540, 1050, 1080]);
  assert.equal(fenetre('8 h 30 à 16 h 30, fermé le samedi', 6), 'ferme'); assert.ok(Array.isArray(fenetre('8 h 30 à 16 h 30, fermé le samedi', 5))); assert.equal(fenetre('Lundi au samedi', 3), null); assert.equal(fenetre(null, 3), null);
  assert.deepEqual(fenetre('Mardi, mercredi, vendredi 10 h à 18 h ; jeudi et samedi 10 h à 20 h 30', 4), [600, 1200, 1230]);
});
test('le budget est respecté et un prix inconnu est avoué', () => {
  const j = composer(ctx(), { budget: 800 }); assert.ok(j.cout <= 800); assert.equal(j.inconnus, j.etapes.filter((e) => e.type && e.cout == null).length);
  const sans = composer(ctx(), {}); assert.ok(sans.cout < 3000, 'une journée chère ne vient pas d’elle-même');
});
test('orage : aucune plage ; tout-petit : aucune activité interdite', () => {
  const j = composer(ctx({ prevision: () => ({ pluie: 90, code: 95, tmax: 27 }) }), {}); assert.ok(!j.etapes.some((e) => e.type === 'plage'));
  for (const r of REGIONS) for (const e of composer(ctx({ pos: r }), {}).etapes) if (e.type === 'activite') { const a = C.activites.find((x) => x.id === e.id); assert.ok(+(a.ageMin?.v.match(/^(\d+) ans/)?.[1] ?? 0) <= 2.5 && a.enfant.v !== 'non', a.id); }
});
test('changer une étape garde les autres', () => {
  const a = composer(ctx(), {}), s1 = a.etapes.find((e) => e.slot === 's1'), midi = a.etapes.find((e) => e.slot === 'midi');
  const b = composer(ctx(), { fixes: { s1: cleDe(s1) }, sauf: new Set([cleDe(midi)]) }); assert.equal(cleDe(b.etapes.find((e) => e.slot === 's1')), cleDe(s1)); assert.notEqual(cleDe(b.etapes.find((e) => e.slot === 'midi')), cleDe(midi));
});
test('l’assistant ouvre le concierge pour une journée, l’itinéraire pour plusieurs', () => {
  assert.equal(repondre('Organise ma journée de demain', ctx()).journee.jour, 1); assert.equal(repondre('Prépare-moi un après-midi', ctx()).journee?.debut, 840); assert.ok(repondre('Organise-moi trois jours à Bacalar', ctx()).plan?.length);
});
test('un lien de partage ne porte que lieux, dates et heures, et rejette le reste', () => {
  const l = coder({ sorties: [{ date: '2027-02-03', heure: '09:10', ref: 'activite:muyil', note: 'secret', budget: 500, lat: 20.1 }], favoris: ['resto:arca'] }), t = Buffer.from(l, 'base64url').toString();
  assert.equal(t, '{"s":[["2027-02-03","09:10","activite:muyil"]],"f":["resto:arca"]}'); assert.deepEqual(lire(l), JSON.parse(t));
  assert.deepEqual(lire(coder({ sorties: [{ date: '2027-02-03', heure: '09:10', ref: 'activite:uxmal', fuseau: 'America/Merida' }] })).s, [['2027-02-03', '09:10', 'activite:uxmal', 1]]);
  const faux = (x) => lire(Buffer.from(JSON.stringify(x)).toString('base64url'));
  for (const x of [{ s: [['2027-02-03', '09:10', '<img src=x>']] }, { s: [['hier', '09:10', 'activite:muyil']] }, { f: ['javascript:alert(1)', 3, null] }, [], null, 'x']) assert.equal(faux(x), null, JSON.stringify(x));
  assert.equal(lire('%%%'), null); assert.equal(lire('A'.repeat(10000)), null);
});
test('les dépenses gardent leur taux et refusent un faux montant', () => {
  const a = depense({ id: 'a', date: '2027-02-03', montant: '1 400,50', devise: 'MXN', poste: 'repas', note: ' tacos ' }, 14), b = depense({ id: 'b', date: '2027-02-04', montant: '10', devise: 'CAD', poste: 'xyz' }, 13);
  assert.equal(a.montant, 1400.5); assert.equal(a.note, 'tacos'); assert.equal(b.poste, 'autre'); const t = bilanDepenses([a, b], 99); assert.equal(Math.round(t.mxn), 1531); assert.equal(Math.round(t.cad), 110); assert.equal(t.jours, 2);
  for (const m of ['0', '-3', 'abc', '']) assert.equal(depense({ id: 'c', date: '2027-02-03', montant: m }, 14), null); assert.equal(bilanDepenses([depense({ id: 'd', date: '2027-02-03', montant: '5' }, null)], null).sans, 1);
  assert.equal(relireDepenses([a, null, { id: 3 }, { id: 'z', date: 'x', montant: 4 }]).length, 1); assert.deepEqual(relireDepenses('non'), []);
});
test('le calendrier respecte l’heure du Yucatán', () => {
  const s = { id: 'a', titre: 'x', date: '2027-02-03', heure: '09:00' }; assert.match(versIcs([s]), /DTSTART:20270203T140000Z/); assert.match(versIcs([{ ...s, fuseau: 'America/Merida' }]), /DTSTART:20270203T150000Z/);
});
test('la destination est décrite à un seul endroit', () => {
  assert.equal(DESTINATION.regions.length, REGIONS.length); for (const f of fs.readdirSync(new URL('../public/js/', import.meta.url)).filter((n) => n.endsWith('.js') && n !== 'destination.js')) assert.doesNotMatch(fs.readFileSync(new URL(`../public/js/${f}`, import.meta.url), 'utf8'), /America\/Cancun|America\/Merida/, f);
});
