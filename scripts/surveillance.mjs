// Surveillance des collectes, lancée par GitHub Actions. Ouvre une seule alerte (issue) quand une source tombe trois fois de suite ou prend du retard,
// la met à jour, puis la ferme quand tout est revenu. GitHub prévient par courriel la personne qui suit le dépôt.
// Usage : node scripts/surveillance.mjs            lit les données du dépôt, après une collecte
//         node scripts/surveillance.mjs --site URL lit le site publié, comme le ferait un téléphone
import fs from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { problemes } from './journal.mjs';
import { NOMS } from '../public/js/fraicheur.js';
const JOUR = 864e5, UA = 'guide-riviera-pwa/1.0';
export const TITRES = { depot: 'Collecte des données : une source est en panne', site: 'Le guide publié ne répond pas normalement' };
export function rapport(l) {
  if (!l.length) return null;
  return `${l.map((p) => `- **${NOMS[p.n] ?? p.n}** : ${p.quoi}${p.detail ? `. Dernière erreur : \`${String(p.detail).replace(/[`\n]/g, ' ').slice(0, 160)}\`` : ''}`).join('\n')}\n\nLe guide continue d’afficher la dernière bonne donnée, avec sa date. Cette alerte se ferme toute seule quand les sources reviennent.`;
}
// Vérifie le site comme un téléphone : la page, le hors-ligne, les données de base et l'heure du dernier passage.
export async function verifierSite(url, lire = (u) => fetch(u, { headers: { 'User-Agent': UA }, signal: AbortSignal.timeout(20000) }), maintenant = Date.now()) {
  const l = [], base = url.endsWith('/') ? url : `${url}/`;
  await Promise.all(['', 'sw.js', 'manifest.webmanifest', 'data/contenu.json', 'data/plages.json', 'data/lieux.json', 'data/statut.json'].map(async (f) => {
    try { const r = await lire(base + f); if (!r.ok) throw new Error(`HTTP ${r.status}`); const t = await r.text(); if (/json|manifest/.test(f)) { const j = JSON.parse(t); if (f === 'data/statut.json') { const d = Math.max(...Object.values(j).map((s) => Date.parse(s.essai) || 0)); if (maintenant - d > 1.25 * JOUR) l.push({ n: 'Mises à jour', quoi: `aucun passage publié depuis ${Math.round((maintenant - d) / 36e5)} heures` }); } } }
    catch (e) { l.push({ n: f || 'page d’accueil', quoi: 'illisible', detail: e.message }); }
  }));
  return l;
}
export async function signaler(titre, corps, { depot, jeton, appel = fetch }) {
  const api = async (chemin, methode = 'GET', body) => { const r = await appel(`https://api.github.com/repos/${depot}/${chemin}`, { method: methode, headers: { Authorization: `Bearer ${jeton}`, Accept: 'application/vnd.github+json', 'User-Agent': UA }, body: body && JSON.stringify(body) }); if (!r.ok) throw new Error(`GitHub ${r.status}`); return r.json(); };
  const ouverte = (await api('issues?state=open&per_page=100')).find((i) => i.title === titre && !i.pull_request);
  if (corps && !ouverte) { await api('issues', 'POST', { title: titre, body: corps }); return 'ouverte'; }
  if (corps && ouverte.body !== corps) { await api(`issues/${ouverte.number}`, 'PATCH', { body: corps }); return 'mise à jour'; }
  if (!corps && ouverte) { await api(`issues/${ouverte.number}/comments`, 'POST', { body: 'Tout est revenu à la normale.' }); await api(`issues/${ouverte.number}`, 'PATCH', { state: 'closed' }); return 'fermée'; }
  return 'rien à faire';
}
if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const i = process.argv.indexOf('--site'), site = i > 0 && process.argv[i + 1];
  const l = site ? await verifierSite(site) : problemes(JSON.parse(await fs.readFile(new URL('../public/data/statut.json', import.meta.url), 'utf8'))), corps = rapport(l);
  console.log(corps ?? 'Aucun problème.');
  const { GITHUB_REPOSITORY: depot, GITHUB_TOKEN: jeton } = process.env;
  if (depot && jeton) console.log('Alerte :', await signaler(TITRES[site ? 'site' : 'depot'], corps, { depot, jeton }));
}
