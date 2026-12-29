import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { aVenir, bornes, calendrier, lesJours, tombe } from '../public/js/agenda.js';
import { arrets, lienArrets, surLigne } from '../public/js/chemin.js';
import { clubsDuJour, coucherSoleil, dans, filtresDe, genre, miseClub, service, UNIVERS, unite, valeurClub } from '../public/js/genres.js';
import { raccourciDe } from '../public/js/recherche.js';
import { candidats, repondre } from '../public/js/assistant.js';
import { ambianceDe, THEMES } from '../public/js/images.js';
import { LIEUX } from '../public/js/ambiance.js';
import { heureDe, lireDetailYT, lireTulumNow, lireVamos, lireYucatanToday, trouver, villeDe } from '../scripts/agendas.mjs';
import { BESOINS, dureeMax } from '../public/js/enfants.js';
import { choisirAnnonces, EVENEMENTS, HEBDO, jugerEvenement } from '../scripts/evenements.mjs';
const lire = (n) => JSON.parse(fs.readFileSync(new URL(`../public/data/${n}.json`, import.meta.url)));
const C = lire('contenu').activites, EV = lire('evenements'), LX = lire('lieux').lieux, tulum = { nom: 'Tulum', lat: 20.2114, lon: -87.4654 };
const objets = [...C.map((x) => ({ cle: `activite:${x.id}`, type: 'activite', id: x.id, nom: x.nom, lat: x.lat, lon: x.lon, region: x.region, x })), ...lire('plages').plages.map((x) => ({ cle: `plage:${x.id}`, type: 'plage', id: x.id, nom: x.nom, lat: x.lat, lon: x.lon, region: x.region, x })), ...LX.map((l) => ({ cle: `lieu:${l.i}`, type: 'lieu', id: String(l.i), nom: l.n, lat: l.y, lon: l.x, c: l.c, x: l }))];
const ctx = (o = {}) => ({ pos: tulum, activites: C, restos: lire('contenu').restos, plages: lire('plages').plages, lieux: LX, tous: objets, decouvertes: [], maintenant: new Date('2027-02-10T15:00:00Z'), heure: 10, minute: 600, age: 2.5, taux: { mxnParCad: 12.6, mxnParUsd: 17.5, date: '2027-02-10' }, prevision: () => ({ pluie: 10, code: 1, tmax: 29 }), classement: () => [], rangDe: () => null, engage: (a) => miseClub(a.club, 17.5)?.mise ?? null, evenements: () => [], ...o });

test('chaque filtre mène à quelque chose, avec une photo et des mots pour Google Maps', () => {
  for (const [u, [d, , , mots]] of Object.entries(UNIVERS)) { assert.ok(THEMES[d.split('.')[0]], d); if (!['visiter', 'agenda'].includes(u)) assert.ok(mots, u); for (const [f, [nom, , m]] of Object.entries(filtresDe(u))) { assert.ok(objets.some(dans(u, f)), `${u} ${f}`); if (u !== 'clubs') assert.ok(m, `${nom} sans mots`); } }
});
test('photo d’ambiance : le fichier existe, il est crédité, et ne montre jamais un autre endroit précis', () => {
  const credits = lire('ambiance'), la = (id, s = '') => fs.existsSync(new URL(`../public/photos/a/${id}${s}.webp`, import.meta.url));
  for (const [k, l] of Object.entries(THEMES)) { assert.ok(l.length, k); for (const id of l) { assert.ok(la(id) && la(id, '-s'), id); const [leg, auteur, licence, page] = credits[id]; assert.ok(leg && auteur && licence, id); assert.match(page, /^https:\/\/(commons\.wikimedia\.org|www\.shopify\.com|burst\.shopify\.com|www\.flickr\.com)/, id); } }
  for (const o of [...objets, ...lire('contenu').restos.map((x) => ({ cle: `resto:${x.id}`, type: 'resto', id: x.id, nom: x.nom, lat: x.lat, lon: x.lon, x }))]) { const { id } = ambianceDe(o); assert.ok(la(id), o.cle); assert.ok(!LIEUX.has(id), `${o.cle} illustré par un autre lieu : ${id}`); }
});
test('un bar, un gym ou un beach club n’est jamais une idée familiale par défaut', () => {
  const l = candidats(ctx(), { pos: tulum }).filter((c) => c.type === 'activite'); assert.ok(l.length > 5);
  for (const c of l) assert.ok(!service(c.x), c.id);
  assert.ok(C.filter(service).length > 40);
});
test('beach clubs : la note suit l’argent engagé et reste absente sans prix', () => {
  const c = (club, v = 'oui') => ({ club, enfant: { v } });
  assert.equal(valeurClub(c({ mise: null })), null); assert.equal(miseClub({ mise: [50, 60], dev: 'USD' }, undefined), null);
  assert.deepEqual(miseClub({ mise: [1400, 1400], rendu: 1300 }), { mise: 1400, haut: 1400, rendu: 1300, perdu: 100 });
  assert.equal(miseClub({ mise: [500, 500] }).perdu, null);
  const n = (k) => valeurClub(c(k)).note; assert.ok(n({ mise: [0, 0] }) > n({ mise: [500, 500], rendu: 'tout' })); assert.ok(n({ mise: [500, 500], rendu: 'tout' }) > n({ mise: [500, 500], rendu: 0 })); assert.ok(n({ mise: [800, 800], rendu: 800 }) > n({ mise: [2500, 2500], rendu: 1250 }));
  for (const a of C.filter((x) => x.club)) { const v = valeurClub(a, { usd: 17.5, petit: true }); if (v) assert.ok(v.note >= 0 && v.note <= 100, a.id); }
  const deux = clubsDuJour([{ id: 'a', lat: 20.15, lon: -87.46, ...c({ mise: [500, 500], rendu: 'tout' }) }, { id: 'b', lat: 20.6, lon: -87.1, ...c({ mise: [500, 500], rendu: 'tout' }) }], { classement: [{ note: 20, plage: { lat: 20.15, lon: -87.46 } }, { note: 90, plage: { lat: 20.6, lon: -87.1 } }] });
  assert.equal(deux[0].a.id, 'b');
});
test('le mot du prix dit ce qu’on paie', () => {
  const de = (id) => unite(C.find((a) => a.id === id)); assert.equal(de('la-zebra'), 'Minimum'); assert.equal(de('el-paraiso-club'), 'Chaise'); assert.equal(de('yaan'), 'Séance'); assert.equal(de('kibok'), 'Boisson');
  assert.equal(genre({ types: ['cenote'] }), null);
});
test('coucher du soleil à Tulum, à trois minutes près des almanachs', () => {
  for (const [iso, min] of [['2027-01-20', 18 * 60 + 33], ['2027-03-20', 18 * 60 + 59], ['2027-04-30', 19 * 60 + 14]]) assert.ok(Math.abs(coucherSoleil(tulum, iso) - min) <= 3, `${iso} ${coucherSoleil(tulum, iso)}`);
});
test('événements : dates valides, source citée, passé retiré, doute annoncé', () => {
  for (const e of [...EV.liste, ...EV.hebdo]) { assert.match(e.src[1], /^https:\/\//, e.id); }
  for (const e of EV.liste) assert.ok(e.du <= e.au, e.id); for (const e of EV.hebdo) assert.ok(e.jours.length && e.jours.every((j) => j >= 0 && j < 7), e.id);
  const l = { liste: [{ id: 'x', du: '2027-02-01', au: '2027-02-05', conf: true }, { id: 'v', du: '2027-01-01', au: '2027-01-02', conf: true }, { id: 'n', du: '2027-03-01', au: '2027-03-02', conf: false }], hebdo: [{ id: 'h', jours: [2, 4], heure: '19:00' }] };
  const a = aVenir(l, { h: { etat: 'doute' } }, '2027-02-03'); // un mercredi
  assert.deepEqual(a.fetes.map((e) => [e.id, e.sur, e.date]), [['x', true, '2027-02-03'], ['n', false, '2027-03-01']]);
  assert.deepEqual(a.semaine.map((e) => [e.date, e.sur]), [['2027-02-04', false]]);
  assert.deepEqual(aVenir(undefined, undefined, '2027-02-03'), { semaine: [], fetes: [] });
});
test('une page d’événement en panne ne change rien, une date disparue met en doute', () => {
  const e = [...EVENEMENTS, ...HEBDO][0], ancien = { etat: 'vu', date: '2027-01-01T00:00:00Z' }, j = '2027-02-01T00:00:00Z';
  for (const p of [null, { refuse: true }]) { const x = jugerEvenement(e, p, ancien, j); assert.equal(x.etat, 'vu'); assert.equal(x.date, ancien.date); }
  assert.equal(jugerEvenement(e, { t: 'página en construcción' }, ancien, j).etat, 'doute');
  assert.deepEqual(choisirAnnonces([], (x) => x, j), []);
});
test('en chemin : proche de la route, détour compté, ni au départ ni à l’arrivée', () => {
  const bacalar = { lat: 18.678, lon: -88.392 }, l = [tulum, { lat: 19.579, lon: -88.045 }, bacalar];
  const m = surLigne({ lat: 19.6, lon: -88.04 }, l); assert.ok(m.d < 3 && m.km > 60 && m.km < 110);
  const r = arrets(objets.filter((o) => o.type === 'activite'), tulum, bacalar, l, { max: 30, n: 40 }); assert.ok(r.length); for (const x of r) { assert.ok(x.detour <= 45 && x.d <= 20, x.o.nom); assert.ok(!/Cozumel|Holbox|Mérida/.test(x.o.region), x.o.nom); }
  const u = new URL(lienArrets(tulum, bacalar, Array.from({ length: 12 }, () => ({ lat: 19.5, lon: -88 })))); assert.equal(u.searchParams.get('waypoints').split('|').length, 9);
});
test('la recherche reconnaît les mots du quotidien', () => {
  for (const [q, v] of [['pilates', 'u:forme;fu:yoga'], ['beach club', 'u:clubs'], ['rooftop', 'u:soir;fu:rooftop'], ['poterie', 'u:petits;fu:poterie'], ['smoothie', 'u:soir;fu:jus'], ['tennis', 'u:forme;fu:padel']]) assert.equal(raccourciDe(q)?.v, `activites|${v}`, q);
  assert.equal(raccourciDe('sushi'), null); assert.equal(raccourciDe('pharmacie'), null);
});
test('les six questions du quotidien reçoivent une vraie réponse', () => {
  const r = (q, o) => repondre(q, ctx(o)), a = (x) => C.find((y) => y.id === x.id);
  const soleil = r('Où prendre un verre au coucher du soleil ?'); assert.match(soleil.texte, /18 h \d\d/); assert.ok(soleil.cartes.length && soleil.cartes.every((x) => a(x).types.includes('coucher')));
  const club = r('Quel beach club offre le meilleur rapport qualité-prix aujourd’hui ?'); assert.match(club.texte, /calculé par le guide/); assert.ok(a(club.cartes[0]).club); assert.ok(club.cartes.every((x) => a(x).enfant.v !== 'non'));
  const yoga = r('Où faire du yoga demain matin ?'); assert.match(yoga.texte, /yoga.*demain matin/); assert.ok(a(yoga.cartes[0]).types.includes('yoga'));
  const deux = r('Que faire pendant les deux prochaines heures avec les enfants ?'); assert.match(deux.texte, /2 prochaines heures/); assert.ok(deux.cartes.length); for (const c of deux.cartes) if (c.type === 'activite') assert.notEqual(a(c).enfant.v, 'non');
  const couple = r('Où aller pour une soirée en couple ?'); assert.ok(couple.cartes.length >= 2); assert.match(couple.texte, /souper chez/);
  const prix = r('Quelles activités intéressantes coûtent moins de 500 pesos ?', { cout: (x) => (x.types.includes('gratuit') ? 0 : 900) }); assert.ok(prix.cartes.length); for (const c of prix.cartes) if (c.type === 'activite') assert.ok(a(c).types.includes('gratuit'));
});
test('comparer, en chemin et questions sans réponse', () => {
  assert.deepEqual(repondre('Compare La Zebra et Ziggy', ctx()).comparer, ['activite:la-zebra', 'activite:ziggys']); assert.equal(repondre('Compare', ctx()).comparer, undefined);
  assert.equal(repondre('Quels arrêts en route vers Bacalar ?', ctx()).chemin, 'Bacalar');
  assert.match(repondre('Où faire du yoga ?', ctx({ tous: [] })).texte, /rien trouvé/);
  assert.match(repondre('Quels événements ce soir ?', ctx()).texte, /aucun événement vérifié/);
});

test('calendrier : les périodes tombent sur les bons jours', () => {
  const lundi = '2026-12-28', dimanche = '2027-01-03';
  assert.deepEqual(bornes('auj', lundi), [lundi, lundi]); assert.deepEqual(bornes('demain', lundi), ['2026-12-29', '2026-12-29']); assert.deepEqual(bornes('semaine', lundi), [lundi, dimanche]);
  assert.deepEqual(bornes('fin', lundi), ['2027-01-01', dimanche]); assert.deepEqual(bornes('fin', '2027-01-02'), ['2027-01-02', dimanche]); assert.deepEqual(bornes('fin', dimanche), [dimanche, dimanche]);
  assert.deepEqual(bornes('mois', '2027-02-10'), ['2027-02-10', '2027-02-28']); assert.deepEqual(bornes('mois', lundi), [lundi, '2026-12-31']);
  assert.deepEqual(bornes('dates', lundi, '2027-02-01', '2027-02-05'), ['2027-02-01', '2027-02-05']); assert.deepEqual(bornes('dates', lundi, '2020-01-01', '2019-01-01'), [lundi, dimanche]);
});
test('calendrier : un rendez-vous hebdomadaire revient, une exposition n’est écrite qu’une fois', () => {
  const l = [{ id: 'h', jours: [2], heure: '20:00' }, { id: 'x', du: '2026-11-01', au: '2027-02-28' }, { id: 'd', du: '2026-12-30', au: '2026-12-30' }, { id: 'm', dates: ['2027-01-02', '2027-02-06'], du: '2027-01-02', au: '2027-02-06' }];
  const c = calendrier(l, '2026-12-28', '2027-01-03'); assert.deepEqual(c.jours.map(([d, x]) => [d, x.map((e) => e.id).join()]), [['2026-12-29', 'h'], ['2026-12-30', 'd'], ['2027-01-02', 'm']]); assert.deepEqual(c.longs.map((e) => e.id), ['x']);
  const g = calendrier(l, '2026-12-28', '2027-01-28'); assert.deepEqual(g.semaine.map((e) => e.id), ['h']); assert.ok(!g.jours.some(([, x]) => x.some((e) => e.id === 'h')));
  assert.ok(tombe(l[3], '2027-02-06') && !tombe(l[3], '2027-01-15')); assert.equal(lesJours([1, 2, 3, 4, 5, 6]), 'Du lundi au samedi'); assert.equal(lesJours([0, 4]), 'Tous les jeudis et dimanches'); assert.equal(lesJours([0, 1, 2, 3, 4, 5, 6]), 'Tous les jours');
});
test('agendas publics : une heure, une ville ou un prix absents restent absents', async () => {
  assert.equal(heureDe('Todos los domingos, de 8 am a 12 pm'), '08:00'); assert.equal(heureDe('8:30 pm'), '20:30'); assert.equal(heureDe('de 8 a 12 pm'), null); assert.equal(heureDe('Entrada libre'), null);
  assert.equal(villeDe('Parque La Plancha').nom, 'Mérida'); assert.equal(villeDe('Carr. Mérida - Progreso, 97115 Mérida, Yuc.').nom, 'Mérida'); assert.equal(villeDe('Salón de usos múltiples'), null);
  const carte = (n, d, r = '') => `<article date-start="${d}" date-end="${d}" class="cardEventDB" data-recurrencia="${r}" data-day=""><span class="category">Danza</span><h3 class="title-event">${n}</h3><a href="https://yucatantoday.com/eventos/${n.toLowerCase().replace(/ /g, '-')}?event-start=x" class="full-link"></a></article>`;
  const liste = carte('Baile A', '2027/ene/05', 'Semana') + carte('Baile A', '2027/ene/12', 'Semana') + carte('Baile B', '2027/feb/02') + carte('Reuniones de Alcohólicos Anónimos', '2027/ene/05') + carte('Vaquería Yucateca', '2027/ene/05'), l = lireYucatanToday(liste);
  assert.deepEqual(l.map((e) => [e.nom, e.jours, e.du]), [['Baile A', [2], '2027-01-05'], ['Baile B', null, '2027-02-02']]);
  const detail = '<p><strong>Ubicación</strong></p> <p>Izamal</p><div class="cost"><div class="label"><p>Evento gratuito</p></div></div><div class="description"><p>Hermoso.</p></div>'; assert.deepEqual(lireDetailYT(detail), { lieu: 'Izamal', heure: null, prix: 'Gratuit', ville: 'Izamal' });
  const tn = lireTulumNow('<li class="geodir-post post-1" data-post-id="1"><h2 class="geodir-entry-title "><a href="u">Live Music at Batey</a></h2><span class="geodir-schedule-start">January 5, 2027, 7:00 pm</span></li>'); assert.deepEqual([tn[0].nom, tn[0].lieu, tn[0].du, tn[0].heure, tn[0].prix], ['Live Music', 'Batey', '2027-01-05', '19:00', null]);
  assert.equal(lireVamos('<script type="application/ld+json">{"@type":"Event","name":"X","startDate":"2027-01-05","url":"/x","location":{"name":"Y","address":{"addressCountry":"ES"}}}</script>', 'Mérida').length, 0);
  const pages = { 'https://yucatantoday.com/eventos': liste }, f = async (u) => { if (pages[u]) return pages[u]; if (/yucatantoday/.test(u)) return detail; throw new Error('panne'); }, vieux = { id: 'v', nom: 'V', region: 'Tulum', du: '2027-01-09', au: '2027-01-09', src: ['Tulum Now', 'u'] };
  const t = await trouver([vieux, { ...vieux, id: 'passe', au: '2026-12-01' }], '2027-01-01', { lire: f }); assert.ok(t.l.some((e) => e.id === 'v')); assert.ok(!t.l.some((e) => e.id === 'passe')); assert.equal(t.l.find((e) => e.nom === 'Baile B').region, 'Izamal'); assert.match(t.etat['Tulum Now'], /panne/);
});
test('événements trouvés : chacun a une page, une date et une ville', () => { for (const e of lire('agenda').trouves ?? []) { assert.match(e.src[1], /^https:/, e.id); assert.match(e.du, /^\d{4}-\d\d-\d\d$/); assert.ok(e.region && e.lat && e.approx, e.nom); assert.ok(e.jours || e.au >= e.du, e.nom); } });
test('avec un enfant : un besoin non vérifié n’est jamais comblé', () => {
  const vide = { type: 'activite', x: { types: [], enfant: { v: 'oui' } } }; for (const [k, [, f]] of Object.entries(BESOINS)) assert.ok(!f(vide, null), k);
  assert.ok(BESOINS.toilettes[1](vide, { bon: { toilettes: { t: 'Propres, à l’entrée' } } })); assert.ok(!BESOINS.toilettes[1](vide, { bon: { toilettes: { t: 'Peu nombreuses' } } }));
  for (const [t, m] of [['1 h 30 à 2 h', 120], ['30 à 90 min', 90], ['2 à 3 h', 180], ['Une journée', 480], [null, null]]) assert.equal(dureeMax(t), m, t);
});
