// Comble les trous des fiches, un peu chaque jour, sans clé ni frais. Les fiches les plus utiles à une famille passent en premier.
// Trois recherches seulement, parce qu'elles se prouvent sans jugement humain :
//   1. les heures que l'établissement publie lui-même dans son site (données structurées) ;
//   2. le lien vers son menu, sur ce même site ;
//   3. une photo libre de Wikimedia Commons, si son titre porte le nom du lieu ET si sa position est à moins de 300 m.
// Tout le reste (plats, prix, critiques) demande une lecture humaine : la fiche entre dans la file, rien n'est publié.
// Usage : node scripts/completer.mjs [nombre de fiches]    écrit public/data/completes.json, repris par contenu.mjs
import fs from 'node:fs/promises';
import { distanceKm } from '../public/js/geo.js'; import { norm } from '../public/js/assistant.js';
import { analyser, enFrancais } from '../public/js/heures.js'; import { mots } from './enrichir.mjs'; import { autorise } from './verifier-sources.mjs';
const UA = 'guide-riviera-pwa/1.0', JOURS = ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'], NOMS = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];
const POIDS = { Tulum: 5, Akumal: 3.5, 'Playa del Carmen': 3.5, Holbox: 3, Bacalar: 3, Mahahual: 2.2, Cozumel: 2, 'Isla Mujeres': 2, 'Puerto Morelos': 1.8, Cancún: 1.6, Valladolid: 1.4 };
const jeu = /casino|slot[\s-]?(online|gacor)|\bgacor\b|judi|togel|betting|sportsbook|parimatch|1xbet/gi;
// Un domaine abandonné est souvent racheté par un site de paris : le lien « officiel » mènerait là.
export const detourne = (html) => (html.match(jeu) ?? []).length >= 6;
export function horairesOfficiels(html) {
  const objets = [], visiter = (x) => { if (Array.isArray(x)) x.forEach(visiter); else if (x && typeof x === 'object') { objets.push(x); Object.values(x).forEach(visiter); } };
  for (const [, t] of html.matchAll(/<script[^>]*ld\+json[^>]*>([^]*?)<\/script>/gi)) try { visiter(JSON.parse(t.trim())); } catch {}
  const avec = objets.filter((o) => o.openingHoursSpecification || o.openingHours);
  if (avec.length !== 1) return null; // Plusieurs adresses sur le même site : impossible de savoir laquelle.
  const o = avec[0], parJour = {};
  if (o.openingHoursSpecification) for (const s of [o.openingHoursSpecification].flat()) {
    if (s.validFrom || s.validThrough || !s.opens || !s.closes) continue;
    for (const d of [s.dayOfWeek ?? []].flat()) { const i = NOMS.indexOf(String(d?.name ?? d).split('/').pop().toLowerCase()), a = s.opens.slice(0, 5), b = s.closes.slice(0, 5); if (i < 0 || !/^\d\d:\d\d$/.test(a) || !/^\d\d:\d\d$/.test(b)) return null; if (a !== b) (parJour[JOURS[i]] ??= []).push(`${a}-${b}`); else parJour[JOURS[i]] ??= []; }
  }
  const nommes = Object.keys(parJour).length, h = nommes ? (nommes < 5 ? null : JOURS.map((d) => `${d} ${parJour[d]?.length ? parJour[d].join(',') : 'off'}`).join('; ')) : [o.openingHours ?? []].flat().join('; ');
  try { return h && analyser(h) && enFrancais(h) ? h : null; } catch { return null; }
}
export function menuOfficiel(html, page) {
  const o = new URL(page), l = [...html.matchAll(/<a\b[^>]*href=["']([^"'#][^"']*)["'][^>]*>([^]*?)<\/a>/gi)].map(([, u, t]) => { try { return { u: new URL(u.replaceAll('&amp;', '&'), page), t: norm(t.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim()) }; } catch { return null; } }).filter((x) => x && /^https?:$/.test(x.u.protocol));
  const m = l.find((x) => x.u.hostname.replace(/^www\./, '') === o.hostname.replace(/^www\./, '') && /^(ver |view |our |nuestro |el |the |food |full )?(menu|carta|la carta|menus|menu completo)$/.test(x.t) && x.u.pathname !== o.pathname && !/constru|coming-?soon/i.test(x.u.pathname));
  return m ? m.u.href.replace(/^http:/, 'https:') : null;
}
// Le titre doit contenir tous les mots propres au nom du lieu. Un nom fait seulement de mots courants ne prouve rien.
export function photoProuvee(lieu, p) {
  const m = mots(lieu.nom), t = mots(p.titre); if (!m.length || m.join('').length < 5 || !m.every((w) => t.includes(w))) return false;
  return p.lat != null && distanceKm(lieu, p) <= 0.3 && Math.max(p.w, p.h) >= 900 && /\.(jpe?g|png|webp)$/i.test(p.titre) && /^(CC0|Public domain|CC BY(-SA)? \d)/i.test(p.licence ?? '') && !!p.auteur && !/\b(map|logo|menu|mapa|plano)\b/i.test(p.titre);
}
export function file({ contenu: c, plages = [], galeries: g, syntheses: s, commander: k, fiches: f, essais = {}, maintenant = Date.now() }) {
  const out = [];
  for (const [type, l] of [['resto', c.restos], ['activite', c.activites], ['plage', plages]]) for (const o of l) {
    if (o.ferme) continue;
    const cle = `${type}:${o.id}`, y = s[cle], x = f?.osm?.[o.id], site = o.lien ?? x?.w ?? null, manque = [];
    if (!g[cle]?.length && !o.photo && !c.photosPlages?.[o.id]) manque.push('photo');
    if (type !== 'plage' && !o.horaires && !x?.h) manque.push('horaires');
    if (type === 'resto') { if (!o.table?.menus?.length) manque.push('menu'); if (!o.table?.repas && !y?.r) manque.push('prix'); if (!k[cle]?.top?.length) manque.push('plats'); }
    if (type === 'activite' && !o.prix && !y?.t) manque.push('prix');
    if (type !== 'resto' && !o.stationnement) manque.push('stationnement');
    if (type === 'activite' && !o.poussette) manque.push('poussette');
    if (type !== 'plage' && !o.enfant?.v && !['oui', 'non'].includes(o.enfant) && !y?.th?.enfants) manque.push('enfants');
    if (!y) manque.push('avis');
    if (!manque.length) continue;
    // Près de la base, utile avec un petit, recommandé, et jamais tenté récemment : c'est l'ordre du travail.
    const rang = (POIDS[o.region] ?? 1) * (1 + manque.length / 4) * (y?.v === 'oui' ? 1.4 : y?.v === 'non' ? 0.4 : 1) * ((o.enfant?.v ?? o.enfant) === 'non' ? 0.7 : 1), dernier = Date.parse(essais[cle]?.essai ?? 0) || 0;
    out.push({ cle, nom: o.nom, region: o.region, manque, site, lat: o.lat, lon: o.lon, approx: !!o.approx, rang: +rang.toFixed(2), attend: maintenant - dernier < 21 * 864e5 });
  }
  return out.sort((a, b) => a.attend - b.attend || b.rang - a.rang);
}
const lireSite = async (u, ms = 12000) => {
  const o = new URL(u), opt = () => ({ headers: { 'User-Agent': UA, 'Accept-Language': 'es,en;q=0.8' }, signal: AbortSignal.timeout(ms) });
  const robots = await fetch(`${o.origin}/robots.txt`, opt()).then((r) => (r.ok ? r.text() : '')).catch(() => ''); if (!autorise(robots, o.pathname + o.search)) return null;
  const r = await fetch(u, opt()); return r.ok && /html/.test(r.headers.get('content-type') ?? '') ? r.text() : null;
};
// Wikimedia demande d'y aller doucement : une question à la fois, une pause entre deux, et on s'arrête s'il refuse.
let tour = Promise.resolve(), refus = 0;
const aSonTour = (f) => { const r = tour.then(async () => { if (refus > 1) throw new Error('Wikimedia au repos'); await new Promise((ok) => setTimeout(ok, 6000)); return f(); }); tour = r.catch(() => {}); return r; };
const chercherPhotos = (x) => aSonTour(async () => {
  const u = `https://commons.wikimedia.org/w/api.php?${new URLSearchParams({ action: 'query', format: 'json', generator: 'geosearch', ggsprimary: 'all', ggsnamespace: '6', ggscoord: `${x.lat}|${x.lon}`, ggsradius: '300', ggslimit: '40', prop: 'imageinfo|coordinates', iiprop: 'url|size|extmetadata', iiextmetadatafilter: 'LicenseShortName|Artist|DateTimeOriginal' })}`;
  const j = await fetch(u, { headers: { 'User-Agent': UA }, signal: AbortSignal.timeout(12000) }).then((r) => { if (r.status === 429) refus++; if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.json(); }); if (j.error) throw new Error(j.error.code);
  return Object.values(j.query?.pages ?? {}).filter((p) => p.imageinfo?.[0]).map((p) => { const i = p.imageinfo[0], e = i.extmetadata ?? {}; return { titre: p.title.replace(/^File:/, ''), lat: p.coordinates?.[0]?.lat, lon: p.coordinates?.[0]?.lon, w: i.width, h: i.height, url: i.url, page: i.descriptionurl, licence: e.LicenseShortName?.value, auteur: e.Artist?.value?.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim(), date: e.DateTimeOriginal?.value?.match(/\d{4}/)?.[0] }; });
});
const SANS_LECTURE = /(facebook|instagram|tripadvisor|yelp|google|tomato\.mx|guide\.michelin|opentable|wa\.me|linktr)/i; // Leurs conditions ou leur accès l'interdisent.
export async function completer(n = 14, dossier = new URL('../public/data/', import.meta.url), maintenant = new Date().toISOString()) {
  const J = async (x) => JSON.parse(await fs.readFile(new URL(`${x}.json`, dossier), 'utf8')), [contenu, p, galeries, syntheses, commander, fiches, avant] = await Promise.all(['contenu', 'plages', 'galeries', 'syntheses', 'commander', 'fiches', 'completes'].map((x) => J(x).catch(() => null)));
  if (!contenu || !galeries) throw new Error('données de base absentes');
  const essais = { ...avant?.lieux }, detournes = { ...avant?.detournes }, l = file({ contenu, plages: p?.plages, galeries, syntheses: syntheses ?? {}, commander: commander ?? {}, fiches, essais, maintenant: Date.parse(maintenant) }), jour = l.filter((x) => !x.attend).slice(0, n), reste = [...jour]; let reponses = 0;
  await Promise.all([0, 1, 2].map(async () => { for (let x; (x = reste.shift());) {
    const e = { ...essais[x.cle] }; let vu = false, rate = false;
    if (x.site && !SANS_LECTURE.test(x.site) && !detournes[x.cle] && x.manque.some((m) => m === 'horaires' || m === 'menu')) try {
      const html = await lireSite(x.site); vu = true;
      if (html && detourne(html)) detournes[x.cle] = { u: x.site, vu: maintenant };
      else if (html) { const h = x.manque.includes('horaires') && horairesOfficiels(html), m = x.manque.includes('menu') && menuOfficiel(html, x.site); if (h) e.h = { v: h, u: x.site, lu: maintenant.slice(0, 10) }; if (m) e.menu = { u: m, lu: maintenant.slice(0, 10) }; }
    } catch {}
    if (x.manque.includes('photo') && !x.approx && x.lat != null) try { const ph = (await chercherPhotos(x)).filter((q) => photoProuvee(x, q)).slice(0, 4); vu = true; if (ph.length) e.photos = ph.map(({ url, page, auteur, licence, date }) => ({ url, page, auteur, licence, ...(date && { date }) })); } catch { rate = true; }
    if ((vu || !x.site) && !rate) e.essai = maintenant; // Une photo non cherchée faute de réponse repasse au prochain tour.
    if (Object.keys(e).length) essais[x.cle] = e; if (vu) reponses++;
  } }));
  if (jour.length && !reponses) throw new Error('aucune source n’a répondu');
  const r = { maj: maintenant, lieux: essais, detournes, reste: l.length, file: file({ contenu, plages: p?.plages, galeries, syntheses: syntheses ?? {}, commander: commander ?? {}, fiches, essais: {}, maintenant: Date.parse(maintenant) }).slice(0, 40).map(({ cle, nom, region, manque, rang }) => ({ cle, nom, region, manque, rang })) };
  await fs.writeFile(new URL('completes.json', dossier), JSON.stringify(r)); return { ...r, essayes: jour.map((x) => x.cle) };
}
// Ce que contenu.mjs ajoute aux fiches. Une donnée écrite à la main reste toujours devant.
export function appliquer(o, cle, c) {
  const e = c?.lieux?.[cle], d = c?.detournes?.[cle]; if (!e && !d) return o; const r = { ...o };
  if (d && o.lien === d.u) r.lien = null;
  if (e?.h && !o.horaires) { r.horaires = { v: enFrancais(e.h.v), source: 'Site de l’établissement', url: e.h.u, date: e.h.lu }; r.h = e.h.v; }
  if (e?.menu && cle.startsWith('resto:') && !o.table?.menus?.length) r.table = { ...o.table, lu: o.table?.lu ?? e.menu.lu, menus: [{ n: 'Voir le menu', u: e.menu.u }] };
  return r;
}
if (process.argv[1] && import.meta.url.endsWith(process.argv[1].replace(/\\/g, '/').split('/').pop())) {
  const r = await completer(+(process.argv[2] ?? 14)), v = Object.values(r.lieux);
  console.log(`${r.essayes.length} fiches essayées, ${v.filter((x) => x.h).length} horaires, ${v.filter((x) => x.menu).length} menus et ${v.filter((x) => x.photos).length} lieux avec photo trouvés en tout, ${r.reste} fiches encore incomplètes`);
  for (const [k, d] of Object.entries(r.detournes)) console.log('Site détourné, lien retiré :', k, d.u);
  for (const x of r.file.slice(0, 12)) console.log(`${x.rang} ${x.nom} (${x.region}) : ${x.manque.join(', ')}`);
}
