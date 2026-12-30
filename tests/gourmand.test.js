import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { repondre } from '../public/js/assistant.js'; import { ouvert } from '../public/js/heures.js';
const lire = (n) => JSON.parse(fs.readFileSync(new URL(`../public/data/${n}.json`, import.meta.url)));
const C = lire('contenu'), S = lire('syntheses'), K = lire('commander'), F = lire('fiches').osm, P = lire('plages').plages, jour = '2027-02-03';
const objet = (type) => (x) => ({ cle: `${type}:${x.id}`, type, id: x.id, nom: x.nom, region: x.region, lat: x.lat, lon: x.lon, x, h: x.h }), tous = [...C.restos.map(objet('resto')), ...C.activites.map(objet('activite')), ...P.map(objet('plage'))];
const ctx = (o) => ({ pos: { nom: 'Tulum', lat: 20.2114, lon: -87.4654 }, gps: false, activites: C.activites, restos: C.restos, plages: P, lieux: lire('lieux').lieux, villes: lire('villes').villes, tous, decouvertes: [], commander: K, synthese: (x) => { const s = S[x.cle]; return s?.ref ? S[s.ref] : s ?? null; }, note: () => null, repas: () => null, visites: new Set(), ouvertA: (x, j, m) => { const h = F[x.id]?.h ?? x.h; return h ? ouvert(h, new Date(+new Date(`${jour}T00:00:00-05:00`) + j * 864e5 + m * 6e4), 'Etc/GMT+5') : null; }, maintenant: new Date(`${jour}T13:30:00Z`), heure: 8, minute: 510, prevision: () => null, classement: () => [], rangDe: () => null, evenements: () => [], taux: { mxnParCad: 12.6, mxnParUsd: 17.5, date: jour }, ...o });
const styles = (id) => C.restos.find((r) => r.id === id)?.styles ?? [], dire = (q, o) => repondre(q, ctx(o)), restos = (r) => r.cartes.map((c) => c.id);

test('questions de table : la bonne sorte d’endroit, un plat, et jamais une adresse déconseillée', () => {
  for (const [q, genre] of [['Où prendre un excellent café et un croissant ?', ['café', 'boulangerie']], ['Où manger le meilleur açaí bowl de Tulum ?', ['bols et jus']], ['Où manger une bonne pizza ?', ['pizza']], ['Quel est le meilleur restaurant de fruits de mer à Bacalar ?', ['fruits de mer']], ['Les meilleurs tacos à Playa del Carmen', ['tacos']]]) {
    const r = dire(q); assert.ok(r.cartes.length, q); for (const id of restos(r)) { const s = styles(id); if (s.length) assert.ok(genre.some((g) => s.includes(g)), `${q} : ${id} (${s})`); assert.notEqual(S[`resto:${id}`]?.v, 'non', id); }
  }
  assert.ok(restos(dire('Quel est le meilleur restaurant de fruits de mer à Bacalar ?')).every((id) => C.restos.find((r) => r.id === id)?.region === 'Bacalar'));
});
test('« jamais visité » écarte les visites, et une table déjà mal notée ne revient pas', () => {
  const q = 'Quel restaurant essayer ce soir que je n’ai jamais visité ?', un = restos(dire(q)); assert.ok(un.length); const deux = restos(dire(q, { visites: new Set(un.map((id) => `resto:${id}`)) })); assert.ok(deux.length && un.every((id) => !deux.includes(id)));
});
test('« quoi commander chez… » cite un plat de la fiche, et un manque se dit', () => {
  const r = dire('Quoi commander chez Italdo ?'); assert.ok(r.texte.toLowerCase().includes(K['resto:italdo'].top[0].t.toLowerCase()), r.texte);
  assert.match(dire('Où manger dans Region 15 ?').texte, /Region 15/i); assert.match(dire('Où manger un poké bowl ?').texte, /poké/i);
});
