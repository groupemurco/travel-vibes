import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import '../public/js/vues.js';
import { D } from '../public/js/donnees.js';
import { E, nbFiltres, ouvertMaintenant, passe, RAPIDES, reindexer, tous, trouver } from '../public/js/etat.js';
import { AMBIANCES, BUDGETS, parPlat, PLATS, repasAdulte, valeurTable } from '../public/js/tables.js';
import { chercherZone, contient } from '../public/js/zone.js';
import { plansAVenir } from '../public/js/agenda.js';
import { analyser } from '../public/js/heures.js';
import { horaireFr } from '../scripts/heures-fr.mjs';
import { lireDetailSQ, lireSiturq } from '../scripts/agendas.mjs';
import { compiler } from '../scripts/evenements.mjs';
const lire = (n) => JSON.parse(fs.readFileSync(new URL(`../public/data/${n}.json`, import.meta.url)));
const c = lire('contenu');
Object.assign(D, { plages: lire('plages').plages, activites: c.activites, restos: c.restos, lieux: lire('lieux').lieux, maps: c.maps, syntheses: lire('syntheses'), galeries: lire('galeries'), decouvertes: lire('decouvertes'), fiches: lire('fiches'), cartes: lire('cartes'), taux: { mxnParCad: 12.6, mxnParUsd: 17.5 }, copies: new Set() }); reindexer();
const filtrer = (f, g = () => true) => { E.filtres = f; const l = [...tous().values()].filter((o) => g(o) && passe(o)); E.filtres = {}; return l; };

test('horaire écrit en français : compris en entier, ou pas du tout', () => {
  assert.equal(horaireFr('Tous les jours, 8 h à 17 h'), ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'].map((j) => `${j} 08:00-17:00`).join('; '));
  assert.match(horaireFr('16 h à 23 h, fermé le mardi'), /Tu off; We 16:00-23:00/);
  assert.match(horaireFr('Mardi au dimanche, 12 h à minuit'), /Mo off; Tu 12:00-24:00/);
  assert.match(horaireFr('Lundi au samedi 8 h à 13 h et 17 h à 20 h ; dimanche 8 h à 12 h 30'), /Sa 08:00-13:00,17:00-20:00; Su 08:00-12:30/);
  for (const x of ['8 h à 19 h ou 20 h', '7 h à 18 h environ', 'Dès 7 h', 'Lundi au samedi', 'Yoga tous les jours à 8 h, une heure', 'Le matin, jusqu’à environ 15 h', 'Fermé depuis le 20 octobre 2026, aucune date de réouverture trouvée', '', null]) assert.equal(horaireFr(x), null, String(x));
  for (const x of [...c.activites, ...c.restos]) if (x.h) assert.ok(analyser(x.h), x.id);
});
test('filtres rapides : chacun trouve quelque chose, ils se cumulent, et un lieu fermé ne passe jamais pour ouvert', () => {
  assert.deepEqual(Object.values(RAPIDES).map(([n]) => n), ['Ouvert maintenant', 'À moins de 15 minutes', 'Gratuit', 'Avec les enfants', 'Ça vaut le détour', 'Trésors cachés']);
  const guide = (o) => o.type !== 'lieu', total = filtrer({}, guide).length;
  for (const k of Object.keys(RAPIDES)) if (k !== 'ouvert') { const n = filtrer({ [k]: true }, guide).length; assert.ok(n > 5 && n < total, `${k} : ${n}`); }
  const deux = filtrer({ proche: true, enfants: true }, guide); assert.ok(deux.length && deux.length <= filtrer({ proche: true }, guide).length);
  assert.equal(ouvertMaintenant(trouver('activite', 'rapidos')), false);
  E.filtres = { gratuit: true, proche: true }; const r = [...tous().values()].find((o) => o.cle === 'resto:burrito-amor'); assert.equal(passe(r), false); assert.equal(passe(r, ['gratuit']), true); assert.equal(nbFiltres(), 2); assert.equal(nbFiltres(['gratuit']), 1); E.filtres = {};
});
test('restaurants : chaque plat, budget et ambiance proposés mènent à des tables', () => {
  const l = [...tous().values()].filter((o) => o.type === 'resto');
  for (const p of PLATS) assert.ok(parPlat(l, p, D.cartes).size >= 2, `${p} : ${parPlat(l, p, D.cartes).size}`);
  for (const [k, [, f]] of Object.entries(AMBIANCES)) assert.ok(l.filter(f).length >= 3, k);
  for (const b of BUDGETS) assert.ok(l.filter((o) => repasAdulte(o) <= b && repasAdulte(o) != null).length >= 5, String(b));
  assert.equal(parPlat(l, 'ab', D.cartes), null); assert.equal(parPlat(l, 'fondue savoyarde', D.cartes).size, 0);
  assert.ok(l.some((o) => valeurTable(o) == null), 'un prix inconnu ne se classe pas');
  assert.ok(parPlat(l, 'cochinita', D.cartes).get('resto:honorio')?.dit);
});
test('rechercher dans cette zone : rien hors du cadre, les fiches avant la carte libre, sans banque ni pharmacie', () => {
  const b = { n: 18.72, s: 18.64, e: -88.36, o: -88.42 }, { l, guide, carte } = chercherZone(b);
  assert.ok(guide.length > 8 && carte.length > 3, `${guide.length} ${carte.length}`); assert.ok(l.every((o) => contient(b, o))); assert.ok(l.findIndex((o) => o.type === 'lieu') >= guide.length); assert.ok(!l.some((o) => ['banque', 'pharmacie', 'essence'].includes(o.c)));
  E.f.groupe = 'resto'; assert.ok(chercherZone(b).l.every((o) => o.type === 'resto' || ['resto', 'cafe', 'glace'].includes(o.c))); delete E.f.groupe;
  assert.equal(chercherZone({ n: 10, s: 9, e: -80, o: -81 }).l.length, 0);
});
test('bons plans : le prochain jour utile, jamais une offre déjà finie ce soir', () => {
  const p = [{ id: 'a', jours: [2], heure: '16:00', fin: '19:00', conf: true }, { id: 'b', jours: [2], heure: null, conf: false }, { id: 'c', jours: [2], au: '2026-12-01', conf: true }], de = (min) => plansAVenir({ plans: p }, {}, '2026-12-29', min);
  assert.deepEqual(de(17 * 60).map((e) => [e.id, e.date, e.enCours, e.sur]), [['a', '2026-12-29', true, true], ['b', '2026-12-29', false, false]]);
  assert.deepEqual(de(20 * 60).find((e) => e.id === 'a').date, '2027-01-05');
  assert.equal(plansAVenir({ plans: p }, { a: { etat: 'doute' } }, '2026-12-29', 0).find((e) => e.id === 'a').sur, false);
  for (const e of compiler().plans) { assert.match(e.src[1], /^https:/, e.id); assert.ok(e.jours.length && e.lieu && e.region && e.d, e.id); if (e.conf) assert.ok(e.prix, `${e.id} : une offre sûre dit ce qu’on paie`); }
});
test('calendrier de l’État : la date du jour de lecture n’est pas une date de fin', () => {
  const page = (a, b, h = '00:00') => `<div class="events-details"><span>${a} - ${b}</span></div>Dirección: <span class="x">Parque Fundadores</span> Horario: ${h}`;
  assert.deepEqual(lireDetailSQ(page('5 de diciembre del 2026', '29 de diciembre del 2026'), '2026-12-05', '2026-12-29'), { du: '2026-12-05', au: '2026-12-05', lieu: 'Parque Fundadores', heure: null });
  assert.equal(lireDetailSQ(page('15 de diciembre del 2026', '7 de enero del 2027', '19:00'), '2026-12-15', '2026-12-29').au, '2027-01-07');
  assert.equal(lireDetailSQ(page('15 de diciembre del 2026', '7 de enero del 2027', '19:00'), '2026-12-15', '2026-12-29').heure, '19:00');
  assert.deepEqual(lireSiturq('<p>en panne</p>'), []);
});
test('photo d’ouverture : un fichier du guide, le même dans l’annonce et dans la page', () => {
  const s = [...fs.readFileSync(new URL('../public/index.html', import.meta.url), 'utf8').matchAll(/photos\/[^"]+/g)].map(([x]) => x);
  assert.equal(new Set(s.map((x) => x.split('.')[0])).size, 1); for (const x of s) assert.ok(fs.existsSync(new URL(`../public/${x}`, import.meta.url)), x);
  // La version légère est annoncée d'avance, et le WebP reste pour les vieux téléphones.
  assert.match(s[0], /\.avif$/); assert.ok(s.some((x) => x.endsWith('.webp')));
});
