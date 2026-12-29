import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import { distanceKm, trajet, regionDe, fuseau, ile } from '../public/js/geo.js';
import { ouvert, enFrancais, analyser } from '../public/js/heures.js';
import { noter, classer, detour, sargassesPour } from '../public/js/score.js';
import { indiceSargasses } from '../public/js/sargasses.js';
import { repondre, comprendre, itineraire } from '../public/js/assistant.js';
import { versIcs } from '../public/js/ics.js';
import { compacterLieux } from '../scripts/lieux.mjs';
const J = (f) => JSON.parse(fs.readFileSync(new URL(`../public/data/${f}`, import.meta.url)));
const plages = J('plages.json').plages, C = J('contenu.json'), lieux = J('lieux.json').lieux;
const now = Date.parse('2027-01-25T15:00:00Z');
const beau = { vague: 0.8, pluie: 10, rafales: 20, code: 1, tmax: 28, uv: 8 };
const P = (id) => plages.find((p) => p.id === id);
const ctxPlage = (o = {}) => ({ prevision: beau, recu: '2027-01-25T12:00:00Z', maintenant: now, ...o });

test('distance et région', () => {
  assert.ok(Math.abs(distanceKm({ lat: 20.21, lon: -87.46 }, { lat: 20.63, lon: -87.075 }) - 61.6) < 2);
  for (const [n, lat, lon] of [['Tulum', 20.2, -87.455], ['Holbox', 21.52, -87.38], ['Bacalar', 18.68, -88.39], ['Cozumel', 20.5, -86.95], ['Playa del Carmen', 20.63, -87.07], ['Isla Mujeres', 21.25, -86.75]]) assert.equal(regionDe({ lat, lon }), n);
  assert.equal(regionDe({ lat: 46.8, lon: -71.2 }), null);
});
test('une île exige le traversier, sans temps de route inventé', () => {
  const t = trajet({ lat: 20.63, lon: -87.07 }, { lat: 20.5, lon: -86.95 }); assert.equal(t.traversier, true); assert.equal(t.auto, null);
  assert.equal(ile({ lat: 21.15, lon: -86.78 }), null);
});
test('Valladolid est une heure plus tôt, Cobá non', () => { assert.equal(fuseau({ lat: 20.69, lon: -88.2 }), 'America/Merida'); assert.equal(fuseau({ lat: 20.49, lon: -87.726 }), 'America/Cancun'); assert.equal(fuseau({ lat: 18.68, lon: -88.39 }), 'America/Cancun'); });
test('horaires', () => {
  const d = new Date('2027-01-25T15:00:00Z'); // lundi 10 h à Cancún
  assert.equal(ouvert('Mo-Su 08:00-17:30', d, 'America/Cancun'), true);
  assert.equal(ouvert('Mo off;Tu-We,Su 08:00-17:00;Th-Sa 08:00-21:00', d, 'America/Cancun'), false);
  assert.equal(ouvert('Su-We,PH 14:00-24:00; Th-Sa 14:00-02:00', new Date('2027-01-31T06:00:00Z'), 'America/Cancun'), true); // dimanche 1 h
  assert.equal(ouvert('24/7', d, 'America/Cancun'), true);
  assert.equal(ouvert('sunrise-sunset', d, 'America/Cancun'), null); assert.equal(ouvert(undefined, d, 'America/Cancun'), null);
  assert.equal(enFrancais('Mo-Sa 08:00-13:00, 17:00-20:00; Su 08:00-12:30'), 'lun. à sam. 8 h à 13 h, 17 h à 20 h ; dim. 8 h à 12 h 30');
});
test('aucun horaire réel ne fait planter le lecteur', () => { let lus = 0; const h = lieux.filter((l) => l.h); for (const l of h) if (analyser(l.h)) lus++; assert.ok(lus / h.length > 0.85, `${lus}/${h.length}`); });

test('note : une mer calme bat une mer agitée, et les plafonds s’appliquent', () => {
  assert.ok(noter(P('isla-norte'), 0, ctxPlage()).note > noter(P('cancun-delfines'), 0, ctxPlage()).note);
  assert.ok(noter(P('cancun-delfines'), 0, ctxPlage({ prevision: { ...beau, vague: 2 } })).note <= 45);
  const o = noter(P('isla-norte'), 0, ctxPlage({ prevision: { ...beau, code: 95 } })); assert.ok(o.note <= 35); assert.equal(o.baignade, 'deconseillee');
});
test('sans météo ni vagues, aucune note n’est inventée', () => { const n = noter(P('akumal'), 0, ctxPlage({ prevision: null })); assert.equal(n.note, null); assert.equal(n.baignade, null); assert.equal(n.composantes.vagues, null); });
test('sans sargasses, la note existe mais la couverture baisse', () => { const n = noter(P('akumal'), 0, ctxPlage()); assert.equal(n.composantes.sargasses, null); assert.ok(n.note > 0 && n.couverture < 100); });
test('priorité : observation, puis relevé récent, puis satellite', () => {
  const sat = { image: '2027-01-24T12:00:00Z', plages: { akumal: { niveau: 0 } } }, rel = [{ plage: 'akumal', niveau: 2, date: '2027-01-24', source: 'x' }], obs = [{ plage: 'akumal', niveau: 3, date: '2027-01-25T14:00:00Z' }];
  const b = { satellite: sat, maintenant: now };
  assert.equal(sargassesPour(P('akumal'), 0, b).estimation, true);
  assert.equal(sargassesPour(P('akumal'), 0, { ...b, releves: rel }).niveau, 2);
  assert.equal(sargassesPour(P('akumal'), 0, { ...b, releves: rel, observations: obs }).niveau, 3);
  assert.equal(sargassesPour(P('akumal'), 0, { ...b, satellite: { ...sat, image: '2027-01-10T12:00:00Z' } }), null);
  assert.equal(sargassesPour(P('akumal'), 4, b), null);
  assert.equal(sargassesPour(P('bacalar-lagune'), 5, b).niveau, 0);
});
test('satellite : compte seulement vers le large, null si trop peu de pixels', () => {
  const g = []; for (let y = 20; y < 21; y += 0.015) for (let x = -87.4; x < -86.8; x += 0.015) g.push([y, x, x > -87 ? 0.004 : -0.001]);
  assert.equal(indiceSargasses(g, { lat: 20.5, lon: -87.02, cote: 'est' }).niveau, 3); assert.equal(indiceSargasses(g, { lat: 20.5, lon: -87.02, cote: 'ouest' }).niveau, 0); assert.equal(indiceSargasses([], { lat: 20, lon: -87 }).niveau, null);
});
test('détour : fondé sur des preuves, borné à 100', () => { for (const r of C.restos) { const d = detour(r); assert.ok(d.note >= 0 && d.note <= 100); assert.ok(d.preuves.every(([n, t]) => n > 0 && t)); } });
test('contenu : identifiants uniques, coordonnées dans la région, chaque prix sourcé', () => {
  for (const l of [C.activites, C.restos, plages]) { assert.equal(new Set(l.map((x) => x.id)).size, l.length); for (const x of l) { assert.ok(x.lat > 17.8 && x.lat < 21.7 && x.lon > -92.5 && x.lon < -86.65, x.nom); assert.equal(regionDe(x) != null, true); } }
  for (const x of C.activites) { for (const k of ['prix', 'ageMin', 'horaires', 'stationnement']) if (x[k]) assert.ok(x[k].source && x[k].url.startsWith('http'), `${x.id}.${k}`); assert.ok(['oui', 'prudence', 'non'].includes(x.enfant.v)); }
  assert.equal(C.restos.filter((r) => r.michelin).length, 31);
  for (const n of ['Tulum', 'Akumal', 'Playa del Carmen', 'Cancún', 'Holbox', 'Bacalar', 'Cozumel', 'Isla Mujeres', 'Valladolid']) assert.ok(C.activites.some((a) => a.region === n), n);
});
test('compactage : noms vides exclus, doublons fusionnés, lien dangereux écarté', () => {
  const e = (id, tags, lat = 20) => ({ type: 'node', id, lat, lon: -87, tags });
  const l = compacterLieux([e(1, { amenity: 'cafe', name: 'A' }), e(2, { amenity: 'cafe', name: 'A', website: 'a.mx' }), e(3, { amenity: 'cafe' }), e(4, { shop: 'greengrocer', name: 'F', website: 'javascript:alert(1)' })]);
  assert.equal(l.length, 2); assert.equal(l.find((x) => x.n === 'A').w, 'https://a.mx'); assert.ok(!l.find((x) => x.n === 'F').w?.startsWith('javascript'));
});

const ctx = (o = {}) => ({ pos: { lat: 20.2, lon: -87.455 }, gps: true, maintenant: new Date(now), heure: 10, plages, activites: C.activites, restos: C.restos, lieux, taux: { mxnParCad: 13.88, date: '2026-12-24' }, prevision: () => beau, classement: (j) => classer(plages, j, () => ctxPlage()), ...o });
test('assistant : les sept questions demandées', () => {
  const a = repondre('Quelle est la meilleure plage aujourd’hui ?', ctx()); assert.equal(a.cartes[0].type, 'plage'); assert.match(a.texte, /sur 100/);
  const b = repondre('Qu’est-ce qu’on peut faire avec les enfants cet après-midi ?', ctx()); assert.ok(b.cartes.length && b.cartes.every((c) => c.type === 'activite' && C.activites.find((x) => x.id === c.id).enfant.v !== 'non'));
  const c = repondre('Où manger les meilleurs tacos à moins de 15 minutes ?', ctx()); assert.equal(c.cartes[0].id, 'honorio');
  const d = repondre('Où acheter des fruits frais près de moi ?', ctx()); assert.ok(d.cartes.length); assert.ok(['fruiterie', 'marche'].includes(lieux.find((l) => l.i === d.cartes[0].id).c));
  const e = repondre('Quelle activité faire demain selon la météo ?', ctx({ prevision: () => ({ ...beau, pluie: 90 }) })); assert.match(e.texte, /Demain.*90 %/); assert.ok(e.cartes.length);
  const f = repondre('Est-ce que cette excursion convient à un tout-petit ?', ctx()); assert.match(f.texte, /De quelle sortie/);
  const f2 = repondre('Est-ce que Río Secreto convient à un tout-petit ?', ctx()); assert.match(f2.texte, /Non.*4 ans/s);
  const g = repondre('Organise-moi trois jours à Bacalar avec ma famille.', ctx()); assert.equal(g.region, 'Bacalar'); assert.equal(g.plan.length, 3); assert.ok(g.plan.every((j) => j.matin.region === 'Bacalar')); assert.match(g.texte, /mercredi/);
});
test('assistant : suit la position, admet ses limites', () => {
  const h = repondre('Quelle est la meilleure plage aujourd’hui ?', ctx({ pos: { lat: 21.52, lon: -87.38 } })); assert.match(h.cartes[0].id, /holbox/);
  assert.match(repondre('meilleure plage ?', ctx({ classement: () => classer(plages, 0, () => ctxPlage({ prevision: null })) })).texte, /pas disponibles/);
  assert.match(repondre('Combien font 500 pesos en dollars ?', ctx()).texte, /36,02\s\$\sCA/);
  assert.match(repondre('Combien font 100 dollars en pesos ?', ctx()).texte, /1\s?388 pesos/);
  assert.equal(repondre('Mon enfant a de la fièvre', ctx()).urgence, true);
  assert.ok(repondre('blabla xyz', ctx()).texte.length > 20);
  assert.equal(comprendre('tacos à moins de 15 minutes à pied').minutes, 15);
});
test('assistant : par temps de pluie, il n’annonce « à l’abri » que si c’est vrai', () => {
  const p = () => ({ ...beau, pluie: 90 });
  const r = repondre('Que faire cet après-midi ?', ctx({ prevision: p })); const a = C.activites.find((x) => x.id === r.cartes[0].id);
  assert.equal(/Je privilégie les sorties à l’abri/.test(r.texte), !!a.pluie);
  assert.match(repondre('Que faire cet après-midi ?', ctx({ prevision: p, activites: C.activites.filter((x) => !x.pluie) })).texte, /rien à l’abri/);
  assert.match(repondre('Quelle est la meilleure plage aujourd’hui ?', ctx({ prevision: p })).texte, /risque de pluie est de 90 %/);
});
test('jamais de bateau à Bacalar le mercredi, ni de parc de Cozumel le dimanche', () => {
  for (let d = 0; d < 7; d++) {
    const c = ctx({ maintenant: new Date(now + d * 864e5) }), base = new Date(now + d * 864e5 - 5 * 36e5).getUTCDay();
    for (const [r, id, f] of [['Bacalar', 'bacalar-bateau', 3], ['Cozumel', 'chankanaab', 0]]) for (const j of itineraire(c, { region: r, jours: 3 })) if ([j.matin?.id, j.apresMidi?.id].includes(id)) assert.notEqual((base + j.jour) % 7, f);
  }
});
test('temps de route estimés proches des trajets réels', () => {
  const T = { lat: 20.21, lon: -87.46 };
  for (const [lat, lon, min, max] of [[20.63, -87.075, 50, 70], [20.395, -87.315, 24, 40], [18.678, -88.392, 145, 215]]) { const m = trajet(T, { lat, lon }).auto; assert.ok(m >= min && m <= max, `${m}`); }
});
test('une fruiterie voisine passe avant une fruiterie ouverte à 15 km', () => {
  const f = [{ i: 'a', n: 'Loin', c: 'fruiterie', y: 20.335, x: -87.455, h: '24/7' }, { i: 'b', n: 'Voisine', c: 'fruiterie', y: 20.201, x: -87.455 }, { i: 'c', n: 'Ouverte', c: 'fruiterie', y: 20.21, x: -87.455, h: '24/7' }];
  assert.deepEqual(repondre('Où acheter des fruits ?', ctx({ lieux: f })).cartes.map((x) => x.id), ['c', 'b', 'a']);
});
test('commerce sans nom gardé, magasin de fruits reclassé', () => {
  const l = compacterLieux([{ type: 'node', id: 1, lat: 20, lon: -87, tags: { shop: 'greengrocer' } }, { type: 'node', id: 2, lat: 20.1, lon: -87, tags: { shop: 'supermarket', name: 'Frutas y Verduras Alex' } }]);
  assert.deepEqual(l.map((x) => x.c), ['fruiterie', 'fruiterie']);
});
test('calendrier : rappels et caractères protégés', () => { const t = versIcs([{ id: '1', titre: 'Plage, Akumal; matin', date: '2027-01-25', heure: '09:00', apporter: ['Eau'], rappel: 60 }]); assert.match(t, /DTSTART:20270125T140000Z/); assert.match(t, /SUMMARY:Plage\\, Akumal\\; matin/); assert.match(t, /TRIGGER:-PT60M/); assert.ok(t.split('\r\n').every((l) => new TextEncoder().encode(l).length <= 75)); });
test('orage ou mauvaises conditions : la plage n’est pas recommandée', () => {
  const q = 'Quelle est la meilleure plage aujourd’hui ?', dit = (p) => repondre(q, ctx({ prevision: () => p, classement: (j) => classer(plages, j, () => ctxPlage({ prevision: p })) })).texte;
  const orage = dit({ ...beau, code: 96, pluie: 100 }); assert.match(orage, /déconseille la baignade/); assert.doesNotMatch(orage, /je choisirais/);
  assert.match(dit(beau), /je choisirais/);
});
