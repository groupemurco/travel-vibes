// Vraies photos par ville : liste tout ce que Wikimedia Commons a sur une ville, puis compare titres et descriptions aux noms du guide.
// Bien plus sûr qu'une recherche par nom, que Wikimedia refuse souvent quand son moteur est chargé.
// Ne publie rien : regarder chaque candidate (un même nom existe dans deux villes), puis l'inscrire dans photos-recherche.json et galeries-choix.json.
// Usage : node scripts/photos-villes.mjs [secondes]    reprend où il s'est arrêté ; la liste reste dans le dossier temporaire
import fs from 'node:fs/promises'; import os from 'node:os'; import path from 'node:path';
const cache = path.join(os.tmpdir(), 'travel-vibes-photos-villes.json'), lire = async (n) => JSON.parse(await fs.readFile(new URL(`../public/data/${n}.json`, import.meta.url), 'utf8')), dodo = (s) => new Promise((k) => setTimeout(k, s * 1e3));
const VILLES = ['Tulum', 'Holbox', 'Bacalar', '"Playa del Carmen"', 'Akumal', '"Puerto Morelos"', 'Cozumel', '"Isla Mujeres"', 'Valladolid Yucatan', 'Cancun', 'Mahahual', 'Merida Yucatan', 'Izamal', 'Campeche'];
export const cle = (s) => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[’'`]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
const GENRE = /^(cenote|playa|zona arqueologica|museo|parque|restaurante?|taqueria|cafe|hotel|beach club|spa|the|la|el|los|las) /;
export function croiser(lieux, photos) {
  const l = photos.map(([t, d]) => [t, ` ${cle(t)} | ${cle(d)} `]);
  return lieux.map((x) => { const q = cle(x.nom.replace(/\(.*\)/, '').split(',')[0]); return { ...x, photos: q.length < 6 || q.replace(GENRE, '').length < 4 ? [] : l.filter(([, s]) => s.includes(` ${q} `)).map(([t]) => t) }; }).filter((x) => x.photos.length);
}
async function lister(secondes) {
  const V = await fs.readFile(cache, 'utf8').then(JSON.parse).catch(() => ({})), fin = Date.now() + secondes * 1e3;
  for (const v of VILLES) for (;;) {
    const e = (V[v] ??= { o: 0, l: [] }); if (e.fini || Date.now() > fin) break;
    const r = await fetch(`https://commons.wikimedia.org/w/api.php?${new URLSearchParams({ action: 'query', format: 'json', list: 'search', srnamespace: 6, srlimit: 500, sroffset: e.o, srprop: 'snippet', srsearch: v })}`, { headers: { 'User-Agent': 'guide-riviera-pwa/1.0' } });
    if (r.status === 429) { await dodo(+r.headers.get('retry-after') || 40); continue; }
    const j = await r.json(); if (j.error) { await dodo(15); continue; } // Moteur occupé : ce n'est pas « aucune photo ».
    e.l.push(...j.query.search.map((p) => [p.title.slice(5), p.snippet.replace(/<[^>]+>/g, '')])); e.o = j.continue?.sroffset; if (!e.o || e.o >= 5000) e.fini = true;
    await fs.writeFile(cache, JSON.stringify(V)); await dodo(6);
  }
  return V;
}
if (process.argv[1] && import.meta.url.endsWith(process.argv[1].replace(/\\/g, '/').split('/').pop())) {
  const V = await lister(+(process.argv[2] ?? 60)), c = await lire('contenu'), g = await lire('galeries'), p = await lire('plages');
  const l = [['resto', c.restos], ['activite', c.activites], ['plage', p.plages]].flatMap(([t, x]) => x.map((o) => ({ cle: `${t}:${o.id}`, nom: o.nom, region: o.region, a: g[`${t}:${o.id}`]?.length ?? (o.photo || c.photosPlages[o.id] ? 1 : 0) })));
  console.log(VILLES.map((v) => `${v} ${V[v]?.l.length ?? 0}${V[v]?.fini ? '' : ' (à finir)'}`).join(', '));
  for (const x of croiser(l, [...new Map(Object.values(V).flatMap((e) => e.l))]).filter((x) => !x.a)) console.log(`${x.cle}, ${x.region} : ${x.photos.slice(0, 8).join(' ; ')}`);
}
