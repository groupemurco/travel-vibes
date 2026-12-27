// Découverte automatique de lieux recommandés dans la péninsule, avec un filtre de qualité.
// Un lieu ne devient une fiche que si une source le décrit (Wikivoyage) ou si sa notoriété est mesurable (Wikidata).
import { distanceKm, hache, regionDe, REGIONS } from '../public/js/geo.js';
import { mots } from './enrichir.mjs';

const GENRE = { see: 'voir', do: 'faire', eat: 'manger', drink: 'boire', buy: 'acheter' };
// Ni hébergement, ni bureaux, ni transports : ce ne sont pas des sorties.
const HORS_SUJET = /\b(hotel|hostel|resort|consul|embass|airport|bus (station|terminal)|ado terminal|terminal|ferry|colectivo|taxi|rental|rent a|car hire|police|hospital|clinic|pharmacy|laundry|bank|atm|tourist (info|office)|information (center|module)|spanish (school|courses)|language school|university|real estate|wedding|post office|golf|strip club)\b/i;
const FERME = /\b(permanently closed|now closed|has closed|closed down|closed permanently|out of business|no longer (exists|open|operat))/i;

// Texte wiki vers texte simple. Les modèles inconnus sont retirés, jamais devinés.
export function propre(t) {
  let s = String(t ?? '').replace(/<!--[\s\S]*?-->/g, '').replace(/<ref[\s\S]*?(<\/ref>|\/>)/g, '').replace(/\[\[(File|Image):[^\]]*\]\]/gi, '');
  s = s.replace(/\{\{\s*(?:MXN|M\$)\s*\|\s*([^|}]+)[^}]*\}\}/gi, '$1 MXN').replace(/\{\{\s*(?:km|miles|mi|m|ft)\s*\|\s*([^|}]+)[^}]*\}\}/gi, '$1').replace(/\{\{[^{}]*\}\}/g, '').replace(/\{\{[^{}]*\}\}/g, '');
  return s.replace(/\[\[(?:[^\]|]*\|)?([^\]]*)\]\]/g, '$1').replace(/\[https?:\/\/\S+\s+([^\]]+)\]/g, '$1').replace(/\[https?:\/\/\S+\]/g, '').replace(/<[^>]+>/g, ' ').replace(/'{2,}/g, '').replace(/&nbsp;/g, ' ').replace(/&ndash;/g, '–').replace(/&amp;/g, '&').replace(/\(\s*\)/g, '').replace(/\s+/g, ' ').replace(/^[\s.,;:–—-]+/, '').trim();
}
export function couper(t, n = 420) { if (t.length <= n) return t; const c = t.slice(0, n), i = Math.max(c.lastIndexOf('. '), c.lastIndexOf('! ')); return i > n * 0.4 ? c.slice(0, i + 1) : `${c.slice(0, c.lastIndexOf(' '))}…`; }

// Lit toutes les fiches d'une page Wikivoyage, modèles imbriqués compris.
export function lireListes(page) {
  const t = page.texte, l = [], re = /\{\{\s*(see|do|eat|drink|buy|listing|marker)\s*(?=[|\n])/gi;
  for (let m; (m = re.exec(t));) {
    let p = 0, i = m.index;
    for (; i < t.length; i++) { if (t.startsWith('{{', i)) { p++; i++; } else if (t.startsWith('}}', i)) { p--; i++; if (!p) break; } }
    const corps = t.slice(m.index + 2, i - 1), champs = {};
    // Coupe sur les barres verticales hors des liens et des modèles.
    let n = 0, d = 0; const parts = [];
    for (let k = 0; k < corps.length; k++) { const c = corps[k]; if (c === '[' || c === '{') n++; else if (c === ']' || c === '}') n--; else if (c === '|' && n <= 0) { parts.push(corps.slice(d, k)); d = k + 1; } }
    parts.push(corps.slice(d));
    for (const x of parts.slice(1)) { const e = x.indexOf('='); if (e > 0) champs[x.slice(0, e).trim().toLowerCase()] = x.slice(e + 1).trim(); }
    const suite = t.slice(i + 1, i + 700).split(/\n|\{\{\s*(?:see|do|eat|drink|buy|listing|marker)\b/)[0];
    const genre = GENRE[m[1].toLowerCase()] ?? GENRE[(champs.type ?? '').toLowerCase()];
    const lat = parseFloat(champs.lat), lon = parseFloat(champs.long), nom = propre(champs.name), desc = propre(champs.content || suite);
    if (!genre || !nom || !Number.isFinite(lat) || !Number.isFinite(lon)) continue;
    const an = +(champs.lastedit?.match(/^\d{4}/)?.[0] ?? desc.match(/\((?:updated )?[A-Z][a-z]{2} (20\d\d)\)/)?.[1] ?? 0) || null;
    l.push({ n: nom, g: genre, y: lat, x: lon, d: desc, h: propre(champs.hours) || null, p: propre(champs.price) || null, t: propre(champs.phone) || null, u: /^https?:\/\/[^\s"<>]+$/.test(champs.url ?? '') ? champs.url : null, an, page: page.titre });
  }
  return l;
}

const CLASSES = { Q839954: ['voir', 'Site archéologique'], Q30504603: ['voir', 'Site maya'], Q40080: ['plage', 'Plage'], Q23442: ['voir', 'Île'], Q334743: ['faire', 'Cénote'], Q35509: ['voir', 'Grotte'], Q33506: ['voir', 'Musée'], Q184358: ['faire', 'Récif'], Q39715: ['voir', 'Phare'], Q16970: ['voir', 'Église'], Q44613: ['voir', 'Monastère'], Q158454: ['voir', 'Réserve de biosphère'], Q46169: ['voir', 'Parc national'], Q473972: ['voir', 'Aire protégée'], Q43501: ['faire', 'Zoo'], Q2281788: ['faire', 'Aquarium'], Q167346: ['faire', 'Jardin botanique'], Q194195: ['faire', 'Parc d’attractions'], Q740326: ['faire', 'Parc aquatique'], Q23397: ['voir', 'Lac'], Q207694: ['voir', 'Musée d’art'], Q2977: ['voir', 'Cathédrale'], Q57821: ['voir', 'Fortification'] };
export const REQUETE_WIKIDATA = `SELECT ?i ?iLabel ?c ?t ?s ?fr ?img ?p WHERE { SERVICE wikibase:box { ?i wdt:P625 ?c. bd:serviceParam wikibase:cornerSouthWest "Point(-92.4 17.8)"^^geo:wktLiteral; wikibase:cornerNorthEast "Point(-86.6 21.8)"^^geo:wktLiteral. } VALUES ?t { ${Object.keys(CLASSES).map((q) => `wd:${q}`).join(' ')} } ?i wdt:P31 ?t; wdt:P17 wd:Q96; wikibase:sitelinks ?s. OPTIONAL { ?a schema:about ?i; schema:isPartOf <https://fr.wikipedia.org/>; schema:name ?fr. } OPTIONAL { ?i wdt:P18 ?img. } OPTIONAL { ?i wdt:P1435 wd:Q9259. BIND(1 AS ?p) } SERVICE wikibase:label { bd:serviceParam wikibase:language "fr,es,en". } }`;
export function lireWikidata(j) {
  const vus = new Map();
  for (const b of j.results.bindings) {
    const [lon, lat] = b.c.value.match(/-?[\d.]+/g).map(Number), q = b.i.value.split('/').pop(), t = b.t.value.split('/').pop();
    if (!CLASSES[t] || !regionDe({ lat, lon }) || /^Q\d+$/.test(b.iLabel.value)) continue;
    if (!vus.has(q)) vus.set(q, { q, n: b.iLabel.value, y: lat, x: lon, g: CLASSES[t][0], cat: CLASSES[t][1], s: +b.s.value, fr: b.fr?.value ?? null, img: b.img?.value ?? null, unesco: !!b.p });
  }
  return [...vus.values()];
}

const sansAccent = (s) => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
const c = (o) => ({ lat: o.lat ?? o.y, lon: o.lon ?? o.x });
export function meme(a, b, km = 0.6) {
  const na = sansAccent(a.nom ?? a.n), nb = sansAccent(b.nom ?? b.n), d = distanceKm(c(a), c(b));
  if (na === nb) return d < km * 2.5;
  if (d > km) return false;
  const ma = mots(na), mb = mots(nb); if (!ma.length || !mb.length) return false;
  const communs = ma.filter((w) => mb.includes(w)).length;
  return communs > 0 && communs >= Math.min(ma.length, mb.length);
}

const CALME = /\b(hidden|quiet|quieter|uncrowded|less crowded|not crowded|rarely crowded|off the beaten|secluded|few (tourists|visitors)|less visited|little[- ]known|untouched|pristine|tranquil|peaceful|deserted|to yourself|undiscovered)\b/i;
const LOCAL = /\b(locals|local favou?rite|family[- ](run|owned)|hole[- ]in[- ]the[- ]wall|authentic|traditional yucatec|homemade|home[- ]?cooked|home[- ]?style)\b/i;
const ELOGE = /\b(best|excellent|delicious|beautiful|gorgeous|stunning|spectacular|wonderful|amazing|superb|great|lovely|fantastic|impressive|must[- ]see|highly recommended|worth)\b/i;
const FOULE = new Set(['Cancún', 'Playa del Carmen', 'Tulum', 'Cozumel', 'Isla Mujeres', 'Mérida', 'Campeche', 'Valladolid', 'Izamal']);
const ORDINAIRE = /\b(estadio|stadium|plaza|z[oó]calo|parque|fountain|gobierno|teatro|estaci[oó]n|malec[oó]n|mall|iglesia|parroquia|church|chapel|ermita|hermitage|templo|catedral|country club|scuba|dive|diving|tours?)\b/i;
// Trois niveaux, toujours accompagnés de leur raison. Sans preuve suffisante : aucun niveau.
export function classer({ n = '', s = 0, unesco = false, d = '', g, region }) {
  if (unesco) return { e: 'incontournable', r: ['Patrimoine mondial de l’UNESCO'] };
  if (s >= 20) return { e: 'incontournable', r: [`Article Wikipédia ou équivalent en ${s} langues`] };
  if (s >= 6) return { e: 'populaire', r: [`Présent dans ${s} éditions de Wikipédia et projets liés`] };
  if (g === 'boire' || !d || ORDINAIRE.test(n) || /\b(tourist[- ]?(centered|oriented|trap)|touristy|souvenir|popular with (tourists|expats)|spa|appointment)\b/i.test(d)) return null;
  const r = []; if (CALME.test(d)) r.push('Décrit comme calme ou peu fréquenté par Wikivoyage'); if (LOCAL.test(d)) r.push('Décrit comme authentique, familial ou apprécié des gens du coin');
  // Dans les grandes stations, « apprécié des gens du coin » ne suffit pas pour une sortie : elle doit être calme.
  if (FOULE.has(region) && (g === 'voir' || g === 'faire') && !CALME.test(d)) return null;
  if (r.length && (ELOGE.test(d) || d.length >= 120)) return { e: 'tresor', r };
  if (ELOGE.test(d) && d.length >= 80 && !FOULE.has(region)) return { e: 'tresor', r: ['Recommandé par Wikivoyage, loin des grands centres touristiques'] };
  return null;
}

const DOUTE = new Set(['manger', 'boire', 'acheter']), REPAS = new Set(['resto', 'cafe', 'glace', 'boulangerie']);
const compatibles = (g, cat) => (g === 'manger' || g === 'boire' ? REPAS.has(cat) || cat === 'marche' : g === 'acheter' ? true : !REPAS.has(cat));
// Réunit les sources, écarte les doublons et les fiches trop vieilles pour être crédibles.
export function assembler({ listes, wikidata, guide, lieux, annee }) {
  const out = [], preuves = {}, rejets = { hors: 0, vide: 0, vieux: 0, ferme: 0, doublon: 0 };
  const noter = (id, src) => { const p = (preuves[id] ??= { s: 0, unesco: false, d: '', src: [] }); p.s = Math.max(p.s, src.s ?? 0); p.unesco ||= !!src.unesco; p.d ||= src.d ?? ''; if (!p.src.some((x) => x.u === src.src.u)) p.src.push(src.src); };
  const grille = new Map(); for (const l of lieux) { const k = `${l.y.toFixed(2)}|${l.x.toFixed(2)}`; (grille.get(k) ?? grille.set(k, []).get(k)).push(l); }
  const autour = (o) => { const r = []; for (const dy of [-0.01, 0, 0.01]) for (const dx of [-0.01, 0, 0.01]) r.push(...(grille.get(`${(o.y + dy).toFixed(2)}|${(o.x + dx).toFixed(2)}`) ?? [])); return r; };
  // Une ruine, une île ou une ville n'est pas une découverte si le guide la couvre déjà.
  const VILLES = new Set(REGIONS.map((r) => sansAccent(r.nom))), ruine = (o, w) => /arch|maya/i.test(w.cat ?? '') && o.types?.includes('ruines') && distanceKm(c(o), c(w)) < 1.2;
  for (const w of [...wikidata].sort((a, b) => b.s - a.s)) {
    const src = { n: 'Wikidata', u: `https://www.wikidata.org/wiki/${w.q}` }, km = /île|réserve|parc national|aire protégée/i.test(w.cat) ? 5 : 1.2, g = guide.find((x) => meme(x, w, km) || ruine(x, w));
    if (g) { noter(`${g.type}:${g.id}`, { s: w.s, unesco: w.unesco, src }); continue; }
    if (!(w.fr || w.s >= 3) || (w.cat === 'Île' && VILLES.has(sansAccent(w.n)))) continue;
    if (out.some((o) => meme(o, w, 1))) { rejets.doublon++; continue; }
    out.push({ n: w.n, g: w.g, cat: w.cat, y: w.y, x: w.x, s: w.s, unesco: w.unesco, fr: w.fr, img: w.img, src: [src], q: w.q });
  }
  const ruines = [...out.filter((o) => /arch|maya/i.test(o.cat)), ...guide.filter((x) => x.types?.includes('ruines'))];
  for (const l of listes) {
    if (!regionDe(c(l)) || HORS_SUJET.test(l.n) || VILLES.has(sansAccent(l.n)) && !ruines.some((o) => meme(o, l, 1.2))) { rejets.hors++; continue; }
    if (FERME.test(l.d)) { rejets.ferme++; continue; }
    const src = { n: 'Wikivoyage', u: `https://en.wikivoyage.org/wiki/${encodeURIComponent(l.page.replaceAll(' ', '_'))}` }, g = guide.find((x) => (x.type === 'resto') === (l.g === 'manger') && meme(x, l, 0.5));
    if (g) { noter(`${g.type}:${g.id}`, { d: l.d, src }); continue; }
    const deja = out.find((o) => meme(o, l, /réserve|parc national|aire protégée/i.test(o.cat ?? '') ? 90 : 1));
    // Le centre d'une réserve est en pleine forêt : l'accès décrit par les voyageurs est plus utile.
    if (deja && /réserve|parc national|aire protégée/i.test(deja.cat ?? '')) { deja.y = l.y; deja.x = l.x; }
    if (deja) { if (!deja.d && l.d.length >= 40) { deja.d = l.d; deja.h ??= l.h; deja.p ??= l.p; deja.t ??= l.t; deja.u ??= l.u; } if (!deja.src.some((x) => x.u === src.u)) deja.src.push(src); rejets.doublon++; continue; }
    // Un palais à l'intérieur d'un site déjà décrit n'est pas une sortie de plus.
    if (l.g === 'voir' && ruines.some((o) => distanceKm(c(o), c(l)) < 0.7)) { rejets.doublon++; continue; }
    if (l.d.length < 40) { rejets.vide++; continue; }
    const osm = autour(l).filter((x) => compatibles(l.g, x.c) && meme(l, x, 0.25)).sort((a, b) => distanceKm(c(l), c(a)) - distanceKm(c(l), c(b)))[0];
    // Un commerce décrit il y a longtemps et absent de la carte a peut-être fermé : on ne le recommande pas.
    if (DOUTE.has(l.g) && !osm && (l.an ?? 0) < annee - 3) { rejets.vieux++; continue; }
    out.push({ ...l, page: undefined, s: 0, src: [src], ...(osm && { i: osm.i, ...(osm.h && { ho: osm.h }), ...(osm.t && { t: osm.t }), ...(osm.w && { u: osm.w }), ...(osm.k && { k: osm.k }) }) });
  }
  // Règle des deux preuves : une notoriété seule ne dit pas si le lieu se visite. Il faut aussi une fiche de voyage ou un repère touristique sur la carte.
  const VISITE = new Set(['attraction', 'cenote', 'plage', 'eauparc']);
  const gardes = out.filter((o) => {
    if (o.src.some((x) => x.n === 'Wikivoyage')) return true;
    const m = autour(o).find((x) => VISITE.has(x.c) && meme(o, x, 0.9)); if (!m) { rejets.sansVisite = (rejets.sansVisite ?? 0) + 1; return false; }
    o.i = m.i; o.ho = m.h; o.t = m.t; o.u ??= m.w; o.src.push({ n: 'OpenStreetMap', u: `https://www.openstreetmap.org/${{ n: 'node', w: 'way', r: 'relation' }[m.i[0]]}/${m.i.slice(1)}` }); return true;
  });
  const liste = gardes.map((o) => {
    const region = regionDe(c(o)), rang = classer({ ...o, region });
    const f = { id: o.q ?? `v${hache(`${o.n}|${o.y.toFixed(3)}|${o.x.toFixed(3)}`)}`, n: o.n[0].toUpperCase() + o.n.slice(1), g: o.g, y: +o.y.toFixed(5), x: +o.x.toFixed(5) };
    for (const [k, v] of Object.entries({ cat: o.cat, d: o.d && couper(o.d), h: o.h, ho: o.ho, p: o.p && couper(o.p, 160), t: o.t, u: o.u, k: o.k, i: o.i, an: o.an, s: o.s || null, fr: o.fr, img: o.img, src: o.src, e: rang?.e, r: rang?.r })) if (v) f[k] = v;
    return f;
  });
  const rangs = {};
  for (const [id, p] of Object.entries(preuves)) { const g = guide.find((x) => `${x.type}:${x.id}` === id), r = classer({ ...p, n: g.nom, g: g.type === 'resto' ? 'manger' : 'voir', region: g.region }); rangs[id] = { ...(r && { e: r.e, r: r.r }), src: p.src }; }
  return { liste, rangs, rejets };
}
export { hache };

// Liste publique des étoiles Michelin sur Wikipédia. Le site du guide interdit la lecture automatique : on ne l'interroge jamais.
export function lireEtoiles(wiki) {
  const l = [];
  for (const bloc of wiki.split(/\n\|-/)) {
    const lieu = bloc.match(/\[\[(Quintana Roo|Yucatán|Campeche)[^\]]*\]\]([^\n]*)/); if (!lieu) continue;
    const nom = propre((bloc.match(/!\s*scope="row"\s*\|\s*([^\n]+)/)?.[1] ?? '').replace(/\{\{sort\|[^|]*\|([\s\S]*)\}\}/, '$1'));
    const cellules = [...bloc.matchAll(/Michelin stars table cell\|stars=(\w+)/g)].map((m) => (m[1] === 'none' ? 0 : +m[1] || null));
    if (nom && cellules.length) l.push({ n: nom, lieu: propre(`${lieu[1]} ${lieu[2]}`), etoiles: cellules.at(-1) });
  }
  return l;
}
