// Trouve le lien Google Maps direct (« ?cid= ») de chaque fiche rédigée, pour que le bouton ouvre un seul lieu, le bon.
// Usage : node scripts/verifier-maps.mjs sortie.json [part/total] [clé,clé… | ville=Tulum]. À lancer rarement, sans hâte : seules des adresses permises par robots.txt sont ouvertes.
// Seul le numéro du lien est gardé. Ni note, ni avis, ni photo, ni horaire de Google n'entre dans le guide.
import fs from 'node:fs';
import { chromium } from 'playwright';
import { distanceKm, regionDe } from '../public/js/geo.js';
import { LIEUX_MAPS } from '../public/js/emplacement.js';
const [sortie, part = '1/1', choix = ''] = process.argv.slice(2), [n, total] = part.split('/').map(Number), ville = choix.match(/^ville=(.+)/)?.[1];
const lire = (f) => JSON.parse(fs.readFileSync(`public/data/${f}.json`)), c = lire('contenu'), fait = (type) => (x) => ({ cle: `${type}:${x.id}`, type, nom: x.nom, region: x.region, lat: x.lat, lon: x.lon, x });
const QUOTIDIEN = ['fruiterie', 'marche', 'supermarche', 'boulangerie', 'bio', 'boucherie', 'poissonnerie', 'jus', 'pharmacie', 'glace', 'yoga', 'jeuxint', 'enfants'];
const fiches = ville ? lire('lieux').lieux.filter((x) => QUOTIDIEN.includes(x.c) && !/sans nom/.test(x.n) && regionDe({ lat: x.y, lon: x.x }) === ville).map((x) => ({ cle: `lieu:${x.i}`, type: 'lieu', nom: x.n, region: ville, lat: x.y, lon: x.x, x }))
  : [...c.activites.map(fait('activite')), ...c.restos.map(fait('resto')), ...lire('plages').plages.map(fait('plage'))].filter((o) => !choix || choix.split(',').includes(o.cle));
const VIDES = new Set(['de', 'la', 'el', 'los', 'las', 'del', 'le', 'les', 'du', 'tulum', 'playa', 'carmen', 'holbox', 'bacalar', 'cancun', 'cozumel', 'merida', 'valladolid', 'restaurant', 'restaurante', 'the', 'y', 'et', 'and', 'mexico', 'parc', 'parque', 'zona', 'arqueologica', 'plage', 'village', 'cenote', 'beach', 'club']);
const mots = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().split(/[^a-z0-9]+/).filter((m) => m.length > 1), utiles = (s) => { const l = mots(s), u = l.filter((m) => !VIDES.has(m)); return u.length ? u : l; };
const parent = (a, b) => { const x = utiles(a), y = utiles(b), t = mots(b).join(''); return x.filter((m) => y.some((v) => v === m || (m.length > 3 && v.length > 3 && (v.startsWith(m.slice(0, 5)) || m.startsWith(v.slice(0, 5))))) || (m.length > 3 && t.includes(m))).length / x.length; };
const nav = await chromium.launch(), page = await (await nav.newContext({ locale: 'fr-CA' })).newPage(), out = fs.existsSync(sortie) ? JSON.parse(fs.readFileSync(sortie)) : {};
await page.route('**/*', (r) => (['image', 'media', 'font'].includes(r.request().resourceType()) ? r.abort() : r.continue()));
const lisUrl = (u) => { const d = decodeURIComponent(u), m = d.match(/!1s0x[0-9a-f]+:(0x[0-9a-f]+)/), p = d.match(/!3d(-?[\d.]+)!4d(-?[\d.]+)/); return m && p ? { cid: BigInt(m[1]).toString(), lat: +p[1], lon: +p[2], vu: (d.match(/place\/([^/]*)/)?.[1] ?? '').replace(/\+/g, ' ') } : null; };
for (const o of fiches.filter((x, i) => i % total === n - 1)) {
  if (out[o.cle] && !choix.includes(':')) continue;
  const noms = [...new Set([LIEUX_MAPS[o.cle]?.m, o.nom].filter(Boolean))], vus = [];
  let r = null;
  for (const nom of noms) {
    try {
      await page.goto(`https://www.google.com/maps/search/${encodeURIComponent(nom)}/@${o.lat},${o.lon},${o.type === 'lieu' ? 18 : 16}z`, { waitUntil: 'domcontentloaded', timeout: 20000 });
      if (/\/sorry\/|consent\./.test(page.url())) { console.log('Google demande une vérification : arrêt.'); process.exit(2); }
      await page.waitForFunction(() => /\/maps\/place\/.*!3d/.test(location.href) || document.querySelector('[role=feed] a[href*="/maps/place/"]') || /introuvable|ne trouve pas/i.test(document.body.innerText), null, { timeout: 9000 }).catch(() => {});
      await page.waitForTimeout(500);
      const urls = /\/maps\/place\//.test(page.url()) ? [page.url()] : await page.locator('[role=feed] a[href*="/maps/place/"]').evaluateAll((l) => l.map((a) => a.href));
      vus.push(...urls.map(lisUrl).filter(Boolean));
    } catch (x) { r = { err: x.message.slice(0, 60) }; }
    const notes = vus.map((v) => ({ cid: v.cid, vu: v.vu.slice(0, 60), km: +distanceKm(o, v).toFixed(2), s: +Math.max(...noms.map((x) => parent(x, v.vu))).toFixed(2) })), max = o.type === 'lieu' ? 0.12 : o.type === 'plage' ? 1.5 : 0.6;
    notes.sort((a, b) => b.s - a.s || a.km - b.km);
    const bon = notes.find((v) => v.s >= 0.5 && v.km <= max); if (bon) { r = { ok: 1, ...bon }; break; }
    r = { ok: 0, vus: notes.slice(0, 4), ...(r?.err && { err: r.err }) };
    await page.waitForTimeout(500);
  }
  out[o.cle] = r; fs.writeFileSync(sortie, JSON.stringify(out)); await page.waitForTimeout(500);
}
await nav.close(); console.log(part, Object.keys(out).length, 'vus');
