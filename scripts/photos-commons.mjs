// Réunit des photos libres candidates depuis les catégories de Wikimedia Commons, classées par lieu par ses bénévoles.
// Usage : node scripts/photos-commons.mjs [filtre]. Reprend où il s'est arrêté. Rien n'est publié sans un choix à l'œil (galeries-choisies.mjs).
import fs from 'node:fs/promises';
const API = 'https://commons.wikimedia.org/w/api.php?', UA = { 'user-agent': 'guide-riviera-pwa/1.0' }, SORTIE = new URL('./photos-commons.json', import.meta.url);
import { LIBRE } from './photos-libre.mjs';
const attendre = (ms) => new Promise((r) => setTimeout(r, ms)), propre = (s) => String(s ?? '').replace(/<[^>]*>/g, ' ').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#0?39;/g, "'").replace(/\s+/g, ' ').trim();
const CATEGORIES = `Tulum (archaeological site)|Beaches of Tulum|Cobá|Muyil|Xel-Ha|Xel-Há|Xcaret Park|Xcaret|Cenote Azul|Croco Cun Zoo|Gran Cenote|Cenote Dos Ojos|Dos Ojos|Casa Cenote|Akumal, Quintana Roo|Akumal|Yal-ku Lagoon|Beaches of Playa del Carmen|Parque Fundadores|Playa del Carmen|Punta Maroma|Playa Norte|Beaches of Isla Mujeres|Isla Mujeres|Tortugranja|Garrafon Park|Ferries in Quintana Roo|Beaches of Cancún|Playa Delfines|Museo Maya de Cancún|Interactive Aquarium Cancún|Beaches of Cozumel|Punta Sur, Cozumel|Chankanaab|San Gervasio|Cozumel|Holbox|Beaches of Holbox|Laguna de Bacalar|Bacalar|Fuerte de San Felipe, Bacalar|Cenotes in Quintana Roo|Cenotes in Yucatán|Cenote Zaci|Cenote Suytun|Cenote Oxman|Cenote Samula|Cenote Xkeken|San Bernardino de Siena, Valladolid|Ek' Balam|Chichén Itzá|Beaches of Mahahual, Quintana Roo|Mahahual|Costa Maya|Beaches of Puerto Morelos|Puerto Morelos|Puerto Morelos Lighthouse|Jardín Botánico Dr. Alfredo Barrera Marín|Punta Allen|Celestún|Progreso, Yucatán|Beaches of Yucatán|Sisal, Yucatán|El Cuyo|Restaurants in Quintana Roo|Restaurants in Cancún|Restaurants in Playa del Carmen|Restaurants in Yucatán|Restaurants in Mérida, Yucatán|La Chaya Maya|People at the beach in Quintana Roo|Punta Laguna|Ateles geoffroyi in Mexico|Isla Aguada|Xpu-Há|Kaan Luum|Ha' (restaurant)|Le Chique|Cocina de Autor|El Fogón (Playa del Carmen)|Don Sirloin|Los Aguachiles|Eladios Bar|Restaurants in Tulum, Quintana Roo|Restaurants in Holbox|Restaurants in Puerto Morelos|Restaurants in Bacalar|Restaurants in Izamal|Restaurants in Valladolid, Yucatán|Restaurants in San Miguel de Cozumel|Restaurants in Isla Mujeres|Restaurants in Progreso, Yucatán|Restaurants and food in Playa del Carmen|Kinich, Izamal|La Habichuela|Restaurante Kiosco Verde|Cenote of Tulum|Cenotes in Tulum|Río Secreto|Parque Fundadores, Playa del Carmen|Delfines Beach|Langosta Beach, Cancún|Tortugas Beach, Cancún|Palm beaches of Cancún|Night in Playa del Carmen|Hartwood|Restaurants in Campeche City|Restaurants in Campeche`.split('|');
async function appel(p) {
  for (let i = 0; i < 5; i++) {
    const r = await fetch(API + new URLSearchParams({ format: 'json', formatversion: '2', action: 'query', maxlag: '5', ...p }), { headers: UA, signal: AbortSignal.timeout(20000) }), x = await r.text();
    try { const j = JSON.parse(x); if (!j.error) return j; } catch {} await attendre(6000 * (i + 1));
  } return null;
}
let o = {}; try { o = JSON.parse(await fs.readFile(SORTIE, 'utf8')); } catch {}
const filtre = process.argv[2];
for (const c of CATEGORIES.filter((x) => (filtre ? x.includes(filtre) : !o[x]))) {
  const j = await appel({ generator: 'categorymembers', gcmtype: 'file', gcmlimit: '100', gcmtitle: `Category:${c}`, prop: 'imageinfo', iiprop: 'url|size|mime|extmetadata', iiurlwidth: '960', iiextmetadatafilter: 'Artist|LicenseShortName|DateTimeOriginal|ImageDescription' });
  if (!j) { console.log('×', c); continue; }
  o[c] = (j.query?.pages ?? []).map((p) => { const i = p.imageinfo?.[0], m = i?.extmetadata ?? {}; return i && { t: p.title.slice(5), url: i.thumburl, page: i.descriptionurl, auteur: propre(m.Artist?.value).slice(0, 80), licence: propre(m.LicenseShortName?.value), date: (propre(m.DateTimeOriginal?.value).match(/\d{4}/) ?? [])[0] ?? null, desc: propre(m.ImageDescription?.value).slice(0, 160), w: i.width, h: i.height, mime: i.mime }; })
    .filter((p) => p && LIBRE.test(p.licence) && p.auteur && p.mime === 'image/jpeg' && p.w >= 1000 && p.h >= 650);
  await fs.writeFile(SORTIE, JSON.stringify(o)); console.log(o[c].length, c); await attendre(1500);
}
