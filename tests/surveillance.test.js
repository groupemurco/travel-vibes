import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import { bilan, DELAIS, etatSource } from '../public/js/fraicheur.js';
import { consigner, noter, problemes } from '../scripts/journal.mjs';
import { rapport, signaler, verifierSite } from '../scripts/surveillance.mjs';
import { choisir, lireFlux, traduireTitres } from '../scripts/presse.mjs';
import { compter, compte, compteJour, jourGoogle, lienMaps, limiteJour, mapsDe, plein, regler } from '../public/js/google.js';
const T = Date.parse('2027-02-01T12:00:00Z'), il = (h) => new Date(T - h * 36e5).toISOString(), sain = () => Object.fromEntries(Object.keys(DELAIS).map((n) => [n, { ok: true, essai: il(2), reussite: il(2) }]));
test('une panne garde la dernière réussite et compte les échecs', () => {
  let s = noter(undefined, il(9), { detail: 'bien' }); s = noter(s, il(6), { erreur: 'HTTP 500' }); s = noter(s, il(3), { erreur: 'HTTP 502' });
  assert.deepEqual([s.ok, s.reussite, s.echecs, s.depuis, s.detail], [false, il(9), 2, il(6), 'HTTP 502']); s = noter(s, il(0), { detail: 'revenu' }); assert.deepEqual([s.ok, s.echecs, s.depuis], [true, undefined, undefined]);
  assert.equal(noter(undefined, il(1), { erreur: 'pas de clé', inactif: true }).echecs, undefined);
});
test('indicateur : à jour, source en pause, retard, arrêt complet', () => {
  const s = sain(); assert.equal(bilan(s, T).etat, 'bon'); s.taux = { ...s.taux, ok: false }; assert.deepEqual([bilan(s, T).etat, bilan(s, T).echec], ['echec', ['taux']]);
  s.avis.reussite = il(40); assert.deepEqual([bilan(s, T).etat, bilan(s, T).retard], ['retard', ['avis']]); assert.equal(bilan(sain(), T + 48 * 36e5).etat, 'arret'); assert.equal(bilan({}, T).etat, 'arret');
  assert.equal(etatSource('lieux', { ok: true, reussite: il(100) }, T), 'bon'); assert.equal(etatSource('reservables', { inactif: true }, T), 'inactif');
});
test('journal : les étapes d’un même passage forment une ligne, et le journal reste borné', () => {
  const st = { a: { ok: true }, b: { ok: false, detail: 'x' }, c: { ok: false, inactif: true } }; let j = consigner(null, il(5), ['a'], st); j = consigner(j, il(4.9), ['b', 'c'], st);
  assert.deepEqual(j.passages, [{ date: il(5), ok: 1, echecs: [{ n: 'b', detail: 'x' }] }]); for (let i = 0; i < 80; i++) j = consigner(j, new Date(T + i * 36e5).toISOString(), ['a'], st); assert.equal(j.passages.length, 60);
});
test('surveillance : rien pour un échec isolé, une alerte à trois ou en retard', () => {
  const s = sain(); s.taux = { ...s.taux, ok: false, echecs: 2, depuis: il(9) }; assert.deepEqual(problemes(s, T), []); s.taux.echecs = 3; assert.equal(problemes(s, T)[0].n, 'taux'); s.taux = { ok: false, essai: il(1) }; assert.match(problemes(s, T)[0].quoi, /aucune réussite/);
  assert.equal(rapport([]), null); assert.match(rapport([{ n: 'taux', quoi: '3 échecs', detail: 'a`b\nc' }]), /Taux de change\*\* : 3 échecs.*`a b c`/);
});
test('alerte GitHub : une seule, mise à jour, puis fermée', async () => {
  const faire = (l) => { const vu = []; return { vu, o: { depot: 'x/y', jeton: 't', appel: async (u, q) => { vu.push(`${q.method} ${u.split('/x/y/')[1].split('?')[0]}`); return { ok: true, json: async () => (q.method === 'GET' ? l : {}) }; } } }; };
  let f = faire([]); assert.equal(await signaler('T', 'c', f.o), 'ouverte'); assert.deepEqual(f.vu, ['GET issues', 'POST issues']); f = faire([{ title: 'T', number: 4, body: 'c' }]); assert.equal(await signaler('T', 'c', f.o), 'rien à faire'); assert.equal(await signaler('T', 'd', f.o), 'mise à jour'); assert.equal(await signaler('T', null, f.o), 'fermée');
});
test('site publié : fichier manquant et données arrêtées sont vus', async () => {
  const site = (h, casse) => (u) => ({ ok: !u.endsWith(casse), status: 404, text: async () => (u.endsWith('statut.json') ? JSON.stringify({ taux: { essai: il(h) } }) : '{}') });
  assert.deepEqual(await verifierSite('https://e.x/g', site(3, 'rien'), T), []); assert.match((await verifierSite('https://e.x/g', site(3, 'sw.js'), T))[0].n, /sw\.js/); assert.match((await verifierSite('https://e.x/g', site(60, 'rien'), T))[0].quoi, /60 heures/);
});
test('presse : adresse directe, doublons écartés, vieilles nouvelles ignorées, traduction reprise', async () => {
  const it = (t, l, h, src = '') => `<item><title>${t}</title><link>${l}</link><pubDate>${new Date(T - h * 36e5).toUTCString()}</pubDate>${src}</item>`, dec = (x) => x.replaceAll('&amp;', '&');
  const l = lireFlux([it('Sargazo llega a playas de Tulum', 'http://www.bing.com/news/apiclick.aspx?a=1&amp;url=https%3a%2f%2fdiario.mx%2fa&amp;c=2', 5), it('Llega sargazo a las playas de Tulum hoy - Diario', 'https://news.google.com/z', 3, '<source url="x">Diario</source>'), it('Sargazo antiguo en Cancún', 'https://a.mx/b', 900), it('Precio del dólar', 'https://a.mx/c', 2)].join(''), dec, T);
  assert.equal(l.length, 3); const c = choisir(l); assert.deepEqual(c.map((a) => [a.url, a.media, a.direct]), [['https://diario.mx/a', 'diario.mx', true]]);
  let n = 0; await traduireTitres(c, [{ titre: c[0].titre, fr: 'Déjà fait' }], async () => { n++; }); assert.deepEqual([c[0].fr, n], ['Déjà fait', 0]); const d = [{ titre: 'Hola' }]; await traduireTitres(d, [], async () => { throw new Error('limite'); }); assert.equal(d[0].fr, null);
});
test('Google : aucun parcours payant, seulement des liens directs sans clé', async () => {
  const vus = []; for (const d of ['../public/js/', '../public/']) for (const f of fs.readdirSync(new URL(d, import.meta.url))) if (/\.(js|html)$/.test(f)) { const t = fs.readFileSync(new URL(d + f, import.meta.url), 'utf8'); if (/console\.cloud\.google|billing-and-pricing|\bAIza/.test(t)) vus.push(f); } assert.deepEqual(vus, []);
  const u = new URL(lienMaps('Arca Tulum', 'abc')); assert.deepEqual([u.host + u.pathname, u.searchParams.get('api'), u.searchParams.get('query_place_id')], ['www.google.com/maps/search/', '1', 'abc']); assert.equal(new URL(lienMaps('Arca Tulum')).searchParams.has('query_place_id'), false);
  assert.equal(new URL(mapsDe({ cle: 'resto:x', nom: 'Kinich', region: 'Izamal', lat: 20.93, lon: -89.02 })).searchParams.get('query'), '20.93000,-89.02000', 'sans lien direct, un seul point plutôt qu’une liste');
});
test('Google : la limite du jour reste sous celle de la clé de démonstration et bloque sans exception', () => {
  const m = new Map(), avant = globalThis.localStorage; globalThis.localStorage = { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, v) };
  try {
    for (const tel of [1, 2, 3, 4]) { regler({ tel }); assert.ok(limiteJour() * tel < 100); }
    assert.equal(jourGoogle(new Date('2027-02-01T07:30:00Z')), '2027-01-31'); assert.equal(jourGoogle(new Date('2027-02-01T08:30:00Z')), '2027-02-01');
    regler({ tel: 2, mois: '2020-01', n: 900 }); assert.equal(compte(), 0); assert.equal(compter('r'), true); assert.deepEqual([compte(), JSON.parse(m.get('guide.google')).passe], [1, { '2020-01': 900 }]);
    regler({ nj: limiteJour() }); assert.equal(plein(), true); assert.equal(compter('f'), false); assert.equal(compteJour(), limiteJour());
    regler({ n: 5, nj: 1 }); globalThis.localStorage.setItem = () => { throw new Error('plein'); }; assert.equal(compter('f'), false);
  } finally { globalThis.localStorage = avant; }
});
test('prochain passage : mêmes heures que l’horaire hébergé', async () => {
  const { PASSAGES, MINUTE, prochainPassage } = await import('../public/js/listes.js');
  assert.ok(fs.readFileSync(new URL('../.github/workflows/guide.yml', import.meta.url), 'utf8').includes(`cron: '${MINUTE} ${PASSAGES.join(',')} * * *'`));
  assert.equal(prochainPassage(Date.UTC(2027, 0, 25, 17, 30)).toISOString(), '2027-01-25T20:17:00.000Z');
  assert.equal(prochainPassage(Date.UTC(2027, 0, 31, 23, 0)).toISOString(), '2027-02-01T01:17:00.000Z');
});
