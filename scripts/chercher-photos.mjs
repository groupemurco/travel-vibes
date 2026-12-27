// Photos libres : image principale des articles Wikipédia, puis auteur et licence sur Commons. Deux requêtes par langue.
import fs from 'node:fs/promises';
const T = {
  en: { 'tulum-ruines': 'Tulum', 'akumal-baie': 'Akumal', coba: 'Coba', chichen: 'El Castillo, Chichen Itza', 'ek-balam': 'Ekʼ Balam', muyil: 'Muyil', xcaret: 'Xcaret Park', xelha: 'Xel-Há Park', 'san-gervasio': 'San Gervasio (Maya site)', 'isla-norte': 'Isla Mujeres', 'holbox-plage': 'Holbox', 'bacalar-bateau': 'Lake Bacalar', fuerte: 'Bacalar', 'pm-malecon': 'Puerto Morelos', 'dos-ojos': 'Dos Ojos', zaci: 'Zaci', 'san-bernardino': 'Convent of San Bernardino de Siena (Valladolid, Yucatán)', delfines: 'Cancún', fundadores: 'Playa del Carmen', 'cozumel-puntasur': 'Cozumel', 'museo-maya': 'Museo Maya de Cancún', 'xel-ha-site': 'Xelha', valladolid: 'Valladolid, Yucatán', 'monkey': "Geoffroy's spider monkey", crococun: "Morelet's crocodile", 'holbox-mosquito': 'American flamingo', suytun: 'Cenote' },
  es: { 'tulum-ruines': 'Tulum', 'bacalar-bateau': 'Laguna de Bacalar', fuerte: 'Fuerte de San Felipe (Bacalar)', zaci: 'Cenote Zací', suytun: 'Cenote Suytun', 'san-bernardino': 'Convento de San Bernardino de Siena (Valladolid)', 'holbox-plage': 'Isla Holbox', 'punta-laguna': 'Punta Laguna', chankanaab: 'Chankanaab', 'isla-puntasur': 'Isla Mujeres', 'cozumel-puntasur': 'Punta Sur', 'museo-maya': 'Museo Maya de Cancún', 'san-gervasio': 'San Gervasio (yacimiento arqueológico)', muyil: 'Muyil' },
};
const api = async (h, p) => { const r = await fetch(`https://${h}/w/api.php?` + new URLSearchParams({ format: 'json', formatversion: 2, ...p }), { headers: { 'User-Agent': 'guide-riviera-pwa/1.0' }, signal: AbortSignal.timeout(20000) }); const j = await r.json(); if (j.error) throw new Error(j.error.code); return j.query; };
const s = JSON.parse(await fs.readFile(process.argv[2], 'utf8').catch(() => '{}')), noms = {};
for (const [l, m] of Object.entries(T)) {
  const q = await api(`${l}.wikipedia.org`, { action: 'query', titles: Object.values(m).join('|'), redirects: 1, prop: 'pageimages', piprop: 'name', pilicense: 'free', pilimit: 50 });
  const suivre = (t) => { for (const k of ['normalized', 'redirects']) t = q[k]?.find((x) => x.from === t)?.to ?? t; return t; };
  for (const [id, t] of Object.entries(m)) { const n = q.pages.find((p) => p.title === suivre(t))?.pageimage; if (n && !/\.svg$/i.test(n)) (noms[id] ??= []).push(n.replace(/_/g, ' ')); }
}
const tous = [...new Set(Object.values(noms).flat())].map((n) => `File:${n}`);
const info = [];
for (let i = 0; i < tous.length; i += 40) info.push(...(await api('commons.wikimedia.org', { action: 'query', titles: tous.slice(i, i + 40).join('|'), prop: 'imageinfo', iiprop: 'url|extmetadata|size', iiurlwidth: 800 })).pages);
for (const [id, l] of Object.entries(noms)) for (const n of l) { const p = info.find((x) => x.title === `File:${n}`), x = p?.imageinfo?.[0]; if (!x) continue; const m = x.extmetadata, lic = m.LicenseShortName?.value ?? ''; if (!/^(CC|Public|PD)/i.test(lic)) continue; (s[id] ??= []).push({ titre: p.title, src: x.thumburl, page: x.descriptionurl, auteur: (m.Artist?.value ?? '').replace(/<[^>]+>/g, '').trim().slice(0, 60), licence: lic }); }
await fs.writeFile(process.argv[2], JSON.stringify(s));
console.log(Object.entries(s).filter(([, v]) => v.length).map(([k, v]) => `${k}: ${v.map((x) => x.titre.slice(5, 45)).join(' / ')}`).join('\n'));
await fs.writeFile('public/_planche.html', '<meta charset=utf8><meta name=viewport content="width=device-width"><style>body{margin:0;font:12px sans-serif;display:grid;grid-template-columns:repeat(6,1fr);gap:4px}img{width:100%;height:120px;object-fit:cover;display:block}</style>' + Object.entries(s).flatMap(([k, v]) => v.map((x, i) => `<div>${k} ${i}<img src="${x.src}"></div>`)).join(''));
