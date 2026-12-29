import { test } from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
const mem = {}; globalThis.localStorage = { getItem: (k) => mem[k] ?? null, setItem: (k, v) => { mem[k] = v; } };
const avant = globalThis.fetch; globalThis.fetch = async (u) => ({ ok: true, json: async () => JSON.parse(fs.readFileSync(new URL(`../public/${u}`, import.meta.url), 'utf8')) });
await import('../public/js/vues.js'); // Les écrans s'importent l'un l'autre : celui-ci d'abord.
const { chargerBase, chargerReste, D, isoJour } = await import('../public/js/donnees.js'), et = await import('../public/js/etat.js'), H = await import('../public/js/humeurs.js'), P = await import('../public/js/profil.js'), G = await import('../public/js/agenda.js');
await chargerBase(); await chargerReste(); globalThis.fetch = avant; et.reindexer();
const { E } = et, a = (h) => ({ ...et.contexte(), heure: h, minute: h * 60 }), raz = (x = {}) => { Object.assign(E, { favoris: new Set(), visites: {}, notes: {}, masques: {}, humeur: null, montres: null, surpris: [], vus: null }); P.reglerProfil({ ...P.NEUTRE, pret: true, adultes: 2, enfants: [3], ...x }); };

test('programme : une raison et un moment à chaque idée, jamais deux fois le même lieu', () => {
  for (const h of [null, ...Object.keys(H.HUMEURS)]) for (const heure of [7, 10, 13, 18, 22]) {
    raz(); const { l } = H.programme(a(heure), h); assert.ok(l.length >= 1, `${h} à ${heure} h`);
    for (const x of l) { assert.ok(x.raison?.length > 8 && x.quand && x.bas, `${x.o.nom} sans explication`); assert.doesNotMatch(`${x.raison} ${x.bas}`, /undefined|null|NaN|Wikip/); }
    assert.equal(new Set(l.map((x) => x.o.cle)).size, l.length);
  }
});
test('sécurité : ce qui est déconseillé à un tout-petit ne sort pas, sauf un service entre adultes demandé et annoncé', () => {
  for (const h of [null, ...Object.keys(H.HUMEURS)]) for (const heure of [10, 18]) {
    raz(); const l = H.programme(a(heure), h).l; for (let i = 0; i < 6; i++) { const s = H.surprise(a(heure), h, () => i / 6); if (s) l.push(s); }
    for (const { o, raison } of l) { if (o.type === 'resto') assert.notEqual(o.x.enfant, 'non', o.nom); if (o.type === 'activite' && o.x.enfant.v === 'non') { assert.ok(['romantique', 'bienetre'].includes(h), `${o.nom} sort en humeur ${h}`); assert.match(raison, /entre adultes/); } }
  }
});
test('masqué : absent des idées, des surprises et des tables, puis de retour', () => {
  raz({ plats: ['Cochinita'] }); const ctx = a(10), un = H.programme(ctx, null).l[0].o.cle, table = H.tablesDesPlats(ctx)[0]; assert.ok(table); assert.match(table.raison, /cochinita/i);
  E.masques[un] = isoJour(0); E.masques[table.o.cle] = isoJour(0); assert.ok(!H.programme(a(10), null).l.some((x) => x.o.cle === un)); assert.ok(!H.tablesDesPlats(a(10)).some((x) => x.o.cle === table.o.cle)); assert.equal(et.visible(et.tous().get(un)), false);
  E.masques = {}; assert.equal(et.visible(et.tous().get(un)), true);
});
test('surprise : jamais un favori, une visite, ni deux fois la même de suite', () => {
  raz(); E.favoris = new Set(['resto:hartwood']); E.visites = { 'activite:cenote-azul': isoJour(0) }; const vus = [];
  for (let i = 0; i < 15; i++) { const x = H.surprise(a(11), null); assert.ok(x.raison); vus.push(x.o.cle); } assert.equal(new Set(vus).size, 15); assert.ok(!vus.includes('resto:hartwood') && !vus.includes('activite:cenote-azul'));
});
test('apprentissage : une bonne note monte, une mauvaise baisse, oublier efface sans toucher aux notes', () => {
  raz(); E.notes = { 'activite:cenote-azul': { q: 5 }, 'activite:xelha': { q: 1 } }; let v = H.appris(); assert.ok(v.aime.some((x) => x.t === 'cenote' && x.p[0].nom === 'Cenote Azul')); assert.ok(v.moins.length);
  P.reglerProfil({ sauf: ['cenote'] }); assert.ok(!H.appris().aime.some((x) => x.t === 'cenote')); P.reglerProfil({ apprendre: false }); v = H.appris(); assert.equal(v.aime.length + v.moins.length, 0); assert.equal(E.notes['activite:cenote-azul'].q, 5);
});
test('meilleures découvertes : la note d’abord, puis la visite la plus récente', () => {
  raz(); E.notes = { 'resto:hartwood': { q: 4 }, 'activite:cenote-azul': { q: 5 }, 'resto:arca': { q: 5 }, 'activite:xelha': { q: 2 } }; E.visites = { 'resto:arca': '2026-12-01', 'activite:cenote-azul': '2026-12-20', 'resto:cetli': '2026-12-02' };
  const m = H.meilleures(); assert.deepEqual(m.classees.map((x) => x.o.id), ['cenote-azul', 'arca', 'hartwood']); assert.deepEqual(m.moins.map((x) => x.o.id), ['xelha']); assert.deepEqual(m.sans.map((o) => o.id), ['cetli']);
});
test('alerte plage : seulement une mer connue, favorable et bien notée', () => {
  raz(); for (const heure of [8, 18]) for (const x of H.bellesMers(a(heure), 9)) { assert.ok(x.c.note >= 78 && x.c.baignade === 'favorable' && x.c.composantes.sargasses.niveau <= 1); assert.equal(x.c.alertes.length, 0); assert.ok(heure < 16 || x.j === 1); assert.match(x.raison, /sargasses : .+ pluie \d+/); }
});
test('humeur : elle vaut pour la journée', () => { raz(); E.humeur = { v: 'aventure', jour: isoJour(0) }; assert.equal(H.humeur(), 'aventure'); E.humeur = { v: 'aventure', jour: '2020-01-01' }; assert.equal(H.humeur(), null); });
test('résumé du jour : rien n’est nouveau la première fois, puis seulement l’inédit', () => {
  const evts = [{ id: 'x', date: '2027-02-02' }, { id: 'y', date: '2027-02-01' }], offres = [{ id: 'p', date: '2027-02-01' }, { id: 'q', date: '2027-02-05' }];
  assert.equal(G.trier({ evts, offres, avant: null, jour: '2027-02-01' }).neufs.size, 0); const r = G.trier({ evts, offres, avant: ['y', 'p', 'q'], jour: '2027-02-01' }); assert.deepEqual([...r.neufs], ['x']); assert.deepEqual(r.offres.map((e) => e.id), ['p']); assert.equal(r.evts[0].id, 'y');
});
test('mot du matin : un texte par région, sans valeur absente', () => {
  const m = JSON.parse(fs.readFileSync(new URL('../public/data/matin.json', import.meta.url), 'utf8')); for (const j of Object.values(m.jours)) for (const [r, x] of Object.entries(j)) { assert.ok(x.titre && x.texte, r); assert.doesNotMatch(`${x.titre} ${x.texte}`, /undefined|null|NaN/); }
});
