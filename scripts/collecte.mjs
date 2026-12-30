// Collecte automatique des données publiques gratuites, sans clé. Seule « reservables » (Amadeus) en demande une ; sans clé, elle n'appelle rien.
// Usage : node scripts/collecte.mjs [lieux] [sargasses] [avis] [nouvelles] [cyclones] [taux] [meteo] [liens] [michelin] [decouvertes] [fiches] [traductions] [reservables] [villes] [syntheses] [completer]
// Ordre utile : « lieux », puis « decouvertes » et « fiches », puis « traductions ».
// Règle : si une source échoue, on garde le dernier fichier et on note l'échec. On n'invente rien.
import fs from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { PLAGES, plagesAuto } from './plages.mjs';
import { indiceSargasses } from '../public/js/sargasses.js';
import { REGIONS } from '../public/js/geo.js';
import { adresseCiel, adresseMer, pointsMeteo, rangerMeteo } from '../public/js/meteo.js';
import { compacterLieux } from './lieux.mjs';
import { associer, aVerifier, disparus, juger, nouveaux, texte } from './enrichir.mjs';
import { compacterVilles } from './villes.mjs';
import { juger as jugerSynthese, jugerCarte, jugerFichier, jugerMenu, lirePages, marqueDe } from './verifier-sources.mjs';
import { collecter, DEVISE } from './amadeus.mjs';
import { choisir, lireFlux, RECHERCHES, traduireTitres } from './presse.mjs';
import { choisirAnnonces, EVENEMENTS, HEBDO, PLANS, jugerEvenement, RECHERCHES as ANNONCES } from './evenements.mjs';
import { FR, trouver } from './agendas.mjs';
import { consigner, noter } from './journal.mjs';
import { citer, GUIDES, GUIDES_SORTIES, reperer, repererSorties } from './reperage.mjs';
import { assembler, hache, lireEtoiles, lireListes, lireWikidata, propre, REQUETE_WIKIDATA } from './decouvertes.mjs';

const DATA = new URL('../public/data/', import.meta.url);
const UA = 'guide-riviera-pwa/1.0';
const lire = async (f) => { try { return JSON.parse(await fs.readFile(new URL(f, DATA), 'utf8')); } catch { return null; } };
const ecrire = (f, o) => fs.writeFile(new URL(f, DATA), JSON.stringify(o));
async function get(url, opt = {}, ms = 60000) {
  let r;
  // Une source surchargée demande d'attendre : on obéit, trois fois au plus.
  for (let i = 0; i < 3; i++) {
    r = await fetch(url, { ...opt, headers: { 'User-Agent': UA, ...opt.headers }, signal: AbortSignal.timeout(ms) });
    if (r.status !== 429 && r.status !== 503) break;
    if (i < 2) await new Promise((f) => setTimeout(f, Math.min(60, +r.headers.get('retry-after') || 10 * (i + 1)) * 1000));
  }
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  return r;
}

// MyMemory répond parfois « null » sans raison : on réessaie une fois, puis on laisse l'original.
async function traduire(q, langpair) {
  for (let i = 0; i < 2; i++) {
    const j = await (await get(`https://api.mymemory.translated.net/get?${new URLSearchParams({ q, langpair })}`, {}, 20000)).json(), t = j.responseData?.translatedText;
    if (+j.responseStatus !== 200 || /MYMEMORY WARNING|QUERY LENGTH/i.test(t ?? '')) throw new Error('limite atteinte');
    const x = t || j.matches?.find((m) => m.translation && +m.match >= 0.85)?.translation; if (x) return decoder(x);
    await new Promise((f) => setTimeout(f, 1500));
  }
  return null;
}

// Décode toutes les entités HTML courantes, en deux passes car certaines sources les doublent.
const ENT = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', rsquo: '’', lsquo: '‘', ldquo: '“', rdquo: '”', laquo: '«', raquo: '»', ndash: '–', mdash: '—', hellip: '…', oelig: 'œ', OElig: 'Œ', aelig: 'æ', deg: '°', euro: '€', ccedil: 'ç', Ccedil: 'Ç', ntilde: 'ñ', Ntilde: 'Ñ' };
const ACC = { grave: '\u0300', acute: '\u0301', circ: '\u0302', uml: '\u0308', tilde: '\u0303' };
export function decoder(t) {
  const une = (x) => x.replace(/&(#x?[\da-f]+|\w+);/gi, (m, e) => {
    if (e[0] === '#') { const n = /^#x/i.test(e) ? parseInt(e.slice(2), 16) : +e.slice(1); return n > 0 && n < 0x110000 ? String.fromCodePoint(n) : m; }
    const a = e.match(/^([a-z])(grave|acute|circ|uml|tilde)$/i);
    return ENT[e] ?? (a ? (a[1] + ACC[a[2].toLowerCase()]).normalize('NFC') : m);
  });
  return une(une(String(t ?? '')));
}

const fluxPresse = (q) => get(`https://www.bing.com/news/search?${new URLSearchParams({ q, format: 'rss', 'setlang': 'es-mx', cc: 'mx', mkt: 'es-MX' })}`, {}, 25000).then((r) => r.text());

// Les trois États de la péninsule, selon leurs limites officielles sur OpenStreetMap.
const ZONE = 'area["ISO3166-2"~"^MX-(ROO|YUC|CAM)$"]->.a;';
// Récifs, îlots et plages au bord de l'eau tombent hors des limites terrestres : une bande côtière mexicaine les rattrape.
const MER = '18.2,-87.9,21.75,-86.55';
const REQUETES = [
  `nwr["amenity"~"^(restaurant|cafe|fast_food|ice_cream)$"]["name"](area.a);`,
  `nwr["amenity"~"^(pharmacy|hospital|clinic|doctors|marketplace|drinking_water|fuel|police|bank|atm|toilets|bus_station|ferry_terminal|taxi|car_rental)$"]["name"](area.a);
   nwr["shop"~"^(supermarket|convenience|greengrocer|farm|organic|health_food|butcher|seafood|bakery|pastry|baby_goods|toys|laundry|dry_cleaning|water|deli)$"]["name"](area.a);
   nwr["amenity"~"^(marketplace|drinking_water)$"][!"name"](area.a);
   nwr["shop"~"^(greengrocer|butcher|seafood|water)$"][!"name"](area.a);
   nwr["leisure"="playground"][!"name"](area.a);
   nwr["tourism"~"^(attraction|museum|zoo|theme_park|aquarium)$"]["name"](area.a);
   nwr["leisure"~"^(water_park|playground|nature_reserve)$"]["name"](area.a);
   nwr["natural"="beach"]["name"](area.a);
   nwr["tourism"~"^(attraction|museum|zoo|theme_park|aquarium)$"]["name"](${MER});
   nwr["leisure"~"^(water_park|playground|nature_reserve)$"]["name"](${MER});
   nwr["natural"="beach"]["name"](${MER});`,
  // Bien-être, soirées et petites activités du quotidien.
  `nwr["amenity"~"^(bar|pub|biergarten|nightclub|juice_bar|theatre|cinema|events_venue|arts_centre|planetarium|library|dive_centre|boat_rental|kayak_rental|cooking_school|dancing_school|dojo|bicycle_rental|spa|public_bath)$"]["name"](area.a);
   nwr["leisure"~"^(beach_resort|fitness_centre|sports_centre|spa|sauna|dance|bowling_alley|park|garden|marina|golf_course|miniature_golf|horse_riding|indoor_play|trampoline_park|amusement_arcade)$"]["name"](area.a);
   nwr["leisure"="swimming_pool"]["name"]["access"~"^(yes|public|permissive)$"](area.a);
   nwr["sport"~"scuba_diving|snorkel|kitesurfing|kayak|sailing"]["name"](area.a);
   nwr["amenity"~"^(dive_centre|boat_rental|kayak_rental)$"]["name"](${MER});
   nwr["leisure"="pitch"]["sport"~"tennis|padel"]["access"!~"private|customers"](area.a);
   nwr["shop"~"^(massage|beauty|bicycle|scuba_diving|water_sports|surf|gift|craft|art|pottery|chocolate|confectionery|coffee)$"]["name"](area.a);
   nwr["craft"~"^(beauty|beekeeper|handicraft|pottery)$"]["name"](area.a);
   nwr["tourism"~"^(viewpoint|gallery)$"]["name"](area.a);
   nwr["leisure"="beach_resort"]["name"](${MER});
   nwr["amenity"~"^(bar|pub)$"]["name"](${MER});`,
];
async function overpass(corps) {
  let err;
  for (const base of ['https://overpass-api.de/api/interpreter', 'https://overpass.private.coffee/api/interpreter']) {
    try {
      const r = await get(base, { method: 'POST', body: new URLSearchParams({ data: `[out:json][timeout:170];${ZONE}(${corps});out center meta qt;` }) }, 200000);
      const j = await r.json();
      if (j.remark?.includes('error')) throw new Error(j.remark);
      return j.elements;
    } catch (e) { err = e; }
  }
  throw err;
}

// Le satellite n'est calé que pour les Caraïbes et la pointe nord : ailleurs, « non suivi » vaut mieux qu'un faux zéro.
const suivieSargasses = (p) => p.lon > -88.2 && p.cote !== 'ouest' || p.region === 'Cozumel';

const taches = {
  async lieux() {
    const lots = [];
    for (const q of REQUETES) lots.push(...await overpass(q));
    const lieux = compacterLieux(lots);
    const avant = await lire('lieux.json');
    // Garde-fou : une réponse tronquée ne doit pas effacer la base.
    if (avant && lieux.length < avant.lieux.length * 0.7) throw new Error(`réponse incomplète (${lieux.length} lieux)`);
    const jour = new Date().toISOString(), liste = nouveaux(avant?.lieux, lieux, (await lire('nouveautes.json'))?.liste, jour);
    const partis = disparus(avant?.lieux, lieux, (await lire('disparus.json'))?.liste, jour);
    await ecrire('nouveautes.json', { maj: jour, liste });
    await ecrire('disparus.json', { maj: jour, liste: partis });
    await ecrire('lieux.json', { maj: new Date().toISOString(), source: 'OpenStreetMap (ODbL)', lieux });
    return `${lieux.length} lieux, ${liste.length} récents, ${partis.length} disparus`;
  },
  async sargasses() {
    const base = 'https://cwcgom.aoml.noaa.gov/erddap/griddap/noaa_aoml_atlantic_oceanwatch_AFAI_7D.csv';
    const txt = await (await get(`${base}?AFAI%5B(last)%5D%5B(18.0):1:(22.1)%5D%5B(-88.4):1:(-86.0)%5D`)).text();
    const lignes = txt.trim().split('\n').slice(2).map((l) => l.split(','));
    if (lignes.length < 5000) throw new Error('grille incomplète');
    const image = lignes[0][0];
    const grille = lignes.filter((l) => l[3].trim() !== 'NaN').map((l) => [+l[1], +l[2], +l[3]]);
    const plages = {};
    for (const p of [...PLAGES, ...plagesAuto((await lire('lieux.json'))?.lieux ?? [])]) if (p.eau === 'mer' && suivieSargasses(p)) plages[p.id] = indiceSargasses(grille, p);
    await ecrire('sargasses.json', {
      maj: new Date().toISOString(), image,
      source: 'NOAA AOML / Université de Floride du Sud, indice AFAI cumulé sur 7 jours',
      url: 'https://cwcgom.aoml.noaa.gov/erddap/griddap/noaa_aoml_atlantic_oceanwatch_AFAI_7D.html', plages,
    });
    return `image du ${image}`;
  },
  async avis() {
    const j = await (await get('https://data.international.gc.ca/travel-voyage/cta-cap-mx.json')).json();
    const f = j.data.fra;
    const net = (h) => decoder(decoder(h).replace(/<\/(p|li|h\d|div)>/gi, '\n').replace(/<[^>]+>/g, ' ')).replace(/[ \t\u00a0]+/g, ' ').replace(/\s*\n\s*/g, '\n').trim();
    await ecrire('avis.json', {
      maj: new Date().toISOString(), publie: f['friendly-date'], niveau: f['advisory-text'], texte: net(f.advisories).slice(0, 6000),
      nouveautes: net(f['recent-updates']), source: 'Gouvernement du Canada', url: 'https://voyage.gc.ca/destinations/mexique',
    });
    return f['friendly-date'];
  },
  async nouvelles() {
    const flux = fluxPresse;
    const q = 'sargazo (Tulum OR "Playa del Carmen" OR Cancún OR Mahahual OR "Quintana Roo" OR Yucatán) when:7d';
    const lus = await Promise.allSettled([...RECHERCHES.map(flux), get(`https://news.google.com/rss/search?${new URLSearchParams({ q, hl: 'es-419', gl: 'MX', ceid: 'MX:es-419' })}`, {}, 25000).then((r) => r.text())]);
    const articles = choisir(lus.filter((r) => r.status === 'fulfilled').flatMap((r) => lireFlux(r.value, decoder)));
    if (!articles.length) throw new Error('aucun article');
    await traduireTitres(articles, (await lire('nouvelles.json'))?.articles, (t) => traduire(t, 'es|fr'));
    await ecrire('nouvelles.json', { maj: new Date().toISOString(), source: 'Presse locale, traduction automatique des titres', articles });
    return `${articles.length} titres, ${articles.filter((a) => a.fr).length} traduits`;
  },
  // Relit les pages qui annoncent chaque événement, puis cherche les annonces récentes de la presse. Rien n'est ajouté au calendrier sans relecture humaine.
  async evenements() {
    const avant = await lire('agenda.json'), maintenant = new Date().toISOString(), tous = [...EVENEMENTS, ...HEBDO, ...PLANS], [pages, lus] = await Promise.all([lirePages(tous.map((e) => e.src[1])), Promise.allSettled(ANNONCES.map(fluxPresse))]);
    const flux = lus.filter((r) => r.status === 'fulfilled').map((r) => r.value), lues = Object.values(pages).filter((p) => p.t).length; if (!lues && !flux.length) throw new Error('aucune source lisible');
    const etats = Object.fromEntries(tous.map((e) => [e.id, jugerEvenement(e, pages[e.src[1]], avant?.etats?.[e.id], maintenant)])), n = (x) => Object.values(etats).filter((e) => e.etat === x).length;
    const presse = flux.length ? await traduireTitres(choisirAnnonces(flux, decoder), avant?.presse, (t) => traduire(t, 'es|fr')) : avant?.presse ?? [];
    // Agendas publics : trouvés par la machine, montrés comme tels.
    const auj = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Cancun' }).format(new Date()), t = await trouver(avant?.trouves ?? [], auj, { details: { ...await lire('agenda-details.json') } }).catch((e) => ({ l: avant?.trouves ?? [], etat: { tout: e.message }, details: null }));
    const anciens = (avant?.trouves ?? []).map((e) => ({ titre: e.nom, fr: e.fr }));
    for (const [lang, paire] of [['es', 'es|fr'], ['en', 'en|fr']]) { const l = t.l.filter((e) => e.lang === lang && e.src[0] !== 'Vamos Eventos').map((e) => ({ e, titre: e.nom })); let n = 0; await traduireTitres(l, anciens, (x) => { if (n++ > 60) throw new Error('au prochain passage'); return traduire(x, paire); }); for (const x of l) if (FR[x.titre] || x.fr) x.e.fr = FR[x.titre] ?? x.fr; }
    await ecrire('agenda.json', { maj: maintenant, etats, presse, trouves: t.l, sources: t.etat });
    if (t.details) await ecrire('agenda-details.json', t.details);
    return `${t.l.length} trouvés (${Object.entries(t.etat).map(([k, v]) => `${k} ${v}`).join(', ')}), ${lues} pages relues sur ${Object.keys(pages).length}, ${n('vu')} événements confirmés sur ${tous.length}, ${n('doute')} en doute, ${presse.length} annonces`;
  },
  async cyclones() {
    const x = await (await get('https://www.nhc.noaa.gov/index-at.xml')).text();
    const titres = [...x.matchAll(/<item>([\s\S]*?)<\/item>/g)].map(([, i]) => ({ titre: decoder(i.match(/<title>([\s\S]*?)<\/title>/)?.[1]?.replace(/<!\[CDATA\[|\]\]>/g, '')).trim(), url: decoder(i.match(/<link>([\s\S]*?)<\/link>/)?.[1]).trim() }));
    if (!/<channel>/.test(x)) throw new Error('flux illisible');
    const actifs = titres.filter((t) => /Advisory|Warning|Public/i.test(t.titre) && !/no tropical cyclones|Outlook/i.test(t.titre)).slice(0, 6);
    await ecrire('cyclones.json', { maj: new Date().toISOString(), actifs, source: 'National Hurricane Center (Atlantique)', url: 'https://www.nhc.noaa.gov/?atlc' });
    return actifs.length ? `${actifs.length} bulletins actifs` : 'aucun cyclone actif';
  },
  // Relit la page source de chaque prix et reprend horaires, téléphones et sites d'OpenStreetMap.
  async fiches() {
    const c = await lire('contenu.json'), l = await lire('lieux.json'), ancien = await lire('fiches.json'), maintenant = new Date().toISOString();
    if (!c || !l) throw new Error('données de base absentes');
    const xs = aVerifier(c.activites), pages = {}, prix = {};
    await Promise.all([...new Set(xs.map((x) => x.url))].map(async (u) => { try { const r = await fetch(u, { headers: { 'User-Agent': `Mozilla/5.0 (compatible; ${UA})` }, signal: AbortSignal.timeout(20000) }); pages[u] = { ok: r.ok, texte: texte(await r.text()) }; } catch { pages[u] = null; } }));
    for (const x of xs) prix[x.id] = juger(x, pages[x.url], ancien?.prix?.[x.id], maintenant);
    const osm = associer(c.activites, c.restos, l.lieux), n = (e) => Object.values(prix).filter((p) => p.etat === e).length;
    // Une fiche du guide qui perd son repère sur la carte est peut-être fermée.
    const partis = (await lire('disparus.json'))?.liste ?? [], fermes = {};
    for (const x of [...c.activites, ...c.restos]) { const i = osm[x.id] ? null : ancien?.osm?.[x.id]?.i ?? ancien?.fermes?.[x.id]?.i, p = i && partis.find((y) => y.i === i); if (p) fermes[x.id] = { i, vu: p.vu }; }
    await ecrire('fiches.json', { maj: maintenant, osmMaj: l.maj, prix, osm, fermes });
    return `${n('confirme')} prix confirmés, ${n('change')} à revoir, ${Object.keys(osm).length} fiches suivies`;
  },
  // Comble chaque jour quelques trous des fiches les plus utiles : heures et menu du site officiel, photo libre prouvée par son nom et sa position.
  async completer() {
    const { completer } = await import('./completer.mjs'), r = await completer(14), v = Object.values(r.lieux);
    return `${r.essayes.length} fiches essayées, ${v.filter((x) => x.h).length} horaires, ${v.filter((x) => x.menu).length} menus, ${v.filter((x) => x.photos).length} lieux photographiés, ${r.reste} fiches incomplètes`;
  },
  // Cherche de bonnes tables absentes du guide : nommées par au moins deux guides indépendants et présentes sur la carte libre.
  async reperage() {
    const l = await lire('lieux.json'), c = await lire('contenu.json'), avant = await lire('reperes.json'), maintenant = new Date().toISOString(); if (!l || !c) throw new Error('données de base absentes');
    const pages = await lirePages([...new Set([...GUIDES, ...GUIDES_SORTIES].map((g) => g.u))]), r = reperer({ pages, lieux: l.lieux, restos: c.restos, avant, maintenant });
    if (r.lus < GUIDES.length / 3 || r.liste.length < (avant?.liste?.length ?? 0) * 0.5) throw new Error(`réponse incomplète (${r.lus} guides lus)`);
    const cites = citer({ pages, restos: c.restos, avant: avant?.cites });
    // Même règle pour les sorties. Une mauvaise semaine garde la liste précédente.
    const plages = (await lire('plages.json'))?.plages ?? [], s = repererSorties({ pages, lieux: l.lieux, restos: [...c.activites, ...plages], avant: { liste: avant?.sorties }, maintenant }), sorties = s.liste.length < (avant?.sorties?.length ?? 0) * 0.5 ? avant.sorties : s.liste;
    await ecrire('reperes.json', { maj: maintenant, guides: GUIDES.length, lus: r.lus, liste: r.liste, cites, guidesSorties: GUIDES_SORTIES.length, lusSorties: s.lus, sorties });
    return `${r.lus} guides lus sur ${GUIDES.length}, ${r.liste.length} tables repérées, ${r.liste.filter((x) => x.vu === maintenant).length} nouvelles, ${Object.keys(cites).length} tables du guide citées, ${sorties.length} sorties repérées dans ${s.lus} guides sur ${GUIDES_SORTIES.length}`;
  },
  // Relit chaque page citée par les synthèses d'avis. Les textes ne changent jamais ici : seul leur état de preuve change.
  async syntheses() {
    const s = await lire('syntheses.json'), ancien = await lire('sources.json'), maintenant = new Date().toISOString(); if (!s) throw new Error('synthèses absentes');
    const ms = ((await lire('contenu.json'))?.restos ?? []).filter((r) => r.table?.plats && r.table.menus?.length).map((r) => [r.id, r.table.plats, r.table.menus.map((m) => m.u)]), pdf = (u) => /\.pdf$/i.test(u);
    const cs = Object.entries(await lire('cartes.json') ?? {}), xs = Object.entries(s).filter(([, x]) => !x.ref), pages = await lirePages([...xs.flatMap(([, x]) => x.src.map((y) => y.u)), ...cs.filter(([, c]) => !c.pdf).flatMap(([, c]) => c.pages), ...ms.flatMap(([, , us]) => us.filter((u) => !pdf(u)))]), lues = Object.values(pages).filter((p) => p.t).length;
    if (!lues) throw new Error('réseau indisponible');
    const lieux = Object.fromEntries(xs.map(([k, x]) => [k, jugerSynthese(x, pages, ancien?.lieux?.[k], maintenant)])), n = (e) => Object.values(lieux).filter((l) => l.etat === e).length;
    const cartes = Object.fromEntries(await Promise.all(cs.map(async ([k, c]) => { const a = ancien?.cartes?.[k], f = c.pdf && c.pages.find((u) => /\.(pdf|png|jpe?g)$/i.test(u)); return [k, c.pdf ? (f ? jugerFichier(await marqueDe(f), a, maintenant) : { etat: 'main', date: null }) : jugerCarte(c, pages, a, maintenant)]; })));
    const menus = Object.fromEntries(await Promise.all(ms.map(async ([k, plats, us]) => { const a = ancien?.menus?.[k], f = us.find(pdf); return [k, f ? jugerFichier(await marqueDe(f), a, maintenant) : jugerMenu(plats, { t: us.map((u) => pages[u]?.t ?? '').join(' ') }, a, maintenant)]; })));
    await ecrire('sources.json', { maj: maintenant, pages: Object.keys(pages).length, lues, lieux, cartes, menus });
    return `${lues} pages relues sur ${Object.keys(pages).length}, ${n('vu')} lieux aux prix confirmés, ${n('doute')} à revoir, ${Object.values(cartes).filter((c) => ['vu', 'inchange'].includes(c.etat)).length} cartes sur ${cs.length} et ${Object.values(menus).filter((c) => ['vu', 'inchange'].includes(c.etat)).length} menus sans prix sur ${ms.length} contrôlés`;
  },
  // Repère les liens officiels disparus. Un refus du robot (403, 429) ne compte pas comme une panne.
  async liens() {
    const c = await lire('contenu.json'); if (!c) throw new Error('contenu absent');
    const liens = [...new Set([...c.activites, ...c.restos].map((x) => x.lien).filter(Boolean))], morts = [];
    const file = [...liens];
    await Promise.all(Array.from({ length: 6 }, async () => { for (let u; (u = file.pop());) { try { const r = await fetch(u, { headers: { 'User-Agent': UA }, signal: AbortSignal.timeout(12000) }); if (r.status === 404 || r.status === 410) morts.push(u); r.body?.cancel(); } catch (e) { if (e.cause?.code === 'ENOTFOUND') morts.push(u); } } }));
    if (morts.length === liens.length) throw new Error('réseau indisponible');
    await ecrire('liens.json', { maj: new Date().toISOString(), verifies: liens.length, morts });
    return `${liens.length} liens, ${morts.length} mort(s)`;
  },
  async villes() {
    const villes = compacterVilles(await overpass(`nwr["place"~"^(city|town|village|hamlet|island|suburb|neighbourhood|quarter)$"]["name"](area.a);`)), avant = await lire('villes.json');
    if (villes.length < 100 || villes.length < (avant?.villes?.length ?? 0) * 0.7) throw new Error(`réponse incomplète (${villes.length} villes)`);
    await ecrire('villes.json', { maj: new Date().toISOString(), source: 'OpenStreetMap (ODbL)', villes });
    return `${villes.length} villes, villages et quartiers`;
  },
  // Trouve les nouvelles pages et fiches de Wikivoyage, mesure la notoriété sur Wikidata, puis garde seulement ce qui est documenté.
  async decouvertes() {
    const guideC = await lire('contenu.json'), l = await lire('lieux.json'); if (!guideC || !l) throw new Error('données de base absentes');
    const wv = async (q) => (await get(`https://en.wikivoyage.org/w/api.php?${new URLSearchParams({ format: 'json', formatversion: 2, action: 'query', ...q })}`)).json();
    const titres = new Set(), vues = new Set(), file = ['Category:Quintana Roo', 'Category:Yucatán', 'Category:Campeche (state)'];
    for (let cat; (cat = file.pop());) { if (vues.has(cat)) continue; vues.add(cat); for (const m of (await wv({ list: 'categorymembers', cmtitle: cat, cmlimit: 200 })).query.categorymembers) if (m.ns === 14) file.push(m.title); else if (m.ns === 0) titres.add(m.title); }
    if (titres.size < 40) throw new Error(`réponse incomplète (${titres.size} pages)`);
    const pages = [], t = [...titres];
    for (let i = 0; i < t.length; i += 40) for (const p of (await wv({ prop: 'revisions', rvprop: 'content', rvslots: 'main', titles: t.slice(i, i + 40).join('|') })).query.pages) if (p.revisions) pages.push({ titre: p.title, texte: p.revisions[0].slots.main.content });
    const wd = await (await get('https://query.wikidata.org/sparql', { method: 'POST', headers: { Accept: 'application/sparql-results+json' }, body: new URLSearchParams({ query: REQUETE_WIKIDATA }) }, 90000)).json();
    const guide = [...guideC.activites.map((x) => ({ ...x, type: 'activite' })), ...guideC.restos.map((x) => ({ ...x, type: 'resto' })), ...PLAGES.map((x) => ({ ...x, type: 'plage' }))];
    const avant = await lire('decouvertes.json'), maj = new Date().toISOString();
    const { liste, rangs, rejets } = assembler({ listes: pages.flatMap(lireListes), wikidata: lireWikidata(wd), guide, lieux: l.lieux, annee: new Date().getFullYear() });
    if (avant && liste.length < avant.liste.length * 0.6) throw new Error(`réponse incomplète (${liste.length} découvertes)`);
    // Résumés français de Wikipédia, vingt à la fois.
    const fr = liste.filter((x) => x.fr);
    for (let i = 0; i < fr.length; i += 20) {
      const lot = fr.slice(i, i + 20), j = await (await get(`https://fr.wikipedia.org/w/api.php?${new URLSearchParams({ format: 'json', formatversion: 2, action: 'query', prop: 'extracts', exintro: 1, explaintext: 1, exsentences: 2, exlimit: 20, titles: lot.map((x) => x.fr).join('|') })}`)).json();
      for (const p of j.query.pages) { const x = lot.find((o) => o.fr === p.title); if (x && p.extract?.length > 40) { x.f = p.extract.replace(/\s+/g, ' ').replace(/\s*\([^)]*(?:prononc|en espagnol|en maya)[^)]*\)/gi, '').slice(0, 420); x.src.push({ n: 'Wikipédia', u: `https://fr.wikipedia.org/wiki/${encodeURIComponent(p.title.replaceAll(' ', '_'))}` }); } }
    }
    // Photo libre seulement avec son auteur et sa licence.
    const im = new Map(liste.filter((x) => x.img).map((x) => [decodeURIComponent(x.img.split('/').pop()).replaceAll('_', ' '), x])), noms = [...im.keys()];
    for (let i = 0; i < noms.length; i += 40) {
      const j = await (await get(`https://commons.wikimedia.org/w/api.php?${new URLSearchParams({ format: 'json', formatversion: 2, action: 'query', prop: 'imageinfo', iiprop: 'url|extmetadata', iiextmetadatafilter: 'Artist|LicenseShortName', iiurlwidth: 960, titles: noms.slice(i, i + 40).map((n) => `File:${n}`).join('|') })}`)).json();
      for (const p of j.query.pages) { const v = p.imageinfo?.[0], x = im.get(p.title.slice(5)), auteur = propre(v?.extmetadata?.Artist?.value), licence = propre(v?.extmetadata?.LicenseShortName?.value); if (x && v?.thumburl && auteur && licence && /\.(jpe?g|png|webp)/i.test(v.thumburl)) x.photo = { url: v.thumburl.split('?')[0], auteur: auteur.slice(0, 80), licence, page: v.descriptionurl }; }
    }
    for (const x of liste) delete x.img;
    const connus = new Map((avant?.liste ?? []).map((x) => [x.id, x.vu]));
    for (const x of liste) { x.vu = connus.get(x.id) ?? maj.slice(0, 10); delete x.fr; }
    // Un site archéologique cité dans dix langues mais sans aucune description n'aide personne sur place.
    const utiles = liste.filter((x) => x.f || x.d || x.e);
    await ecrire('decouvertes.json', { maj, source: 'Wikivoyage et Wikipédia (CC BY-SA 4.0), Wikidata (CC0)', pages: pages.length, liste: utiles, rangs });
    return `${utiles.length} découvertes sur ${pages.length} pages, écartés : ${Object.entries(rejets).map(([k, v]) => `${v} ${k}`).join(', ')}`;
  },
  // Traduit chaque jour une partie des descriptions anglaises, dans la limite gratuite de MyMemory (5 000 caractères).
  async traductions() {
    const d = await lire('decouvertes.json'); if (!d) throw new Error('découvertes absentes');
    const a = (await lire('traductions.json')) ?? { t: {} }, utiles = new Set(d.liste.filter((x) => x.d && !x.f).map((x) => hache(x.d)));
    for (const k of Object.keys(a.t)) if (!utiles.has(k)) delete a.t[k];
    const poids = { tresor: 0, incontournable: 0, populaire: 1 }, reste = d.liste.filter((x) => x.d && !x.f && !a.t[hache(x.d)]).sort((x, y) => (poids[x.e] ?? 2) - (poids[y.e] ?? 2));
    const total = () => `${Object.keys(a.t).length} traduites, ${utiles.size - Object.keys(a.t).length} à venir`;
    if (a.maj && Date.now() - Date.parse(a.maj) < 20 * 36e5) return `${total()} (limite du jour déjà utilisée)`;
    let n = 0, faits = 0, erreur = null;
    for (const x of reste) {
      if (n + x.d.length > 3200) break; // Le reste de la limite du jour sert aux titres de presse.
      try {
        const t = await traduire(x.d, 'en|fr'); n += x.d.length; if (t) { a.t[hache(x.d)] = t; faits++; }
      } catch (e) { erreur = e; break; }
    }
    if (!faits && erreur) throw erreur;
    await ecrire('traductions.json', { maj: new Date().toISOString(), source: 'MyMemory, traduction automatique', t: a.t });
    return total();
  },
  // Étoiles Michelin de la région, selon la liste publique de Wikipédia. Signale un changement ; ne modifie jamais une distinction tout seul.
  async michelin() {
    const c = await lire('contenu.json'); if (!c) throw new Error('contenu absent');
    const j = await (await get(`https://en.wikipedia.org/w/api.php?${new URLSearchParams({ format: 'json', formatversion: 2, action: 'query', prop: 'revisions', rvprop: 'content|timestamp', rvslots: 'main', titles: 'List of Michelin-starred restaurants in Mexico' })}`)).json();
    const r = j.query.pages[0].revisions?.[0], l = lireEtoiles(r?.slots.main.content ?? '').filter((x) => x.etoiles > 0); if (l.length < 3) throw new Error('liste illisible');
    const cle = (s) => s.normalize('NFD').replace(/[^a-z0-9]/gi, '').toLowerCase(), pareil = (a, b) => cle(a) === cle(b) || (cle(a).length > 4 && cle(b).includes(cle(a))) || (cle(b).length > 4 && cle(a).includes(cle(b)));
    const nos = c.restos.filter((x) => x.michelin === 'etoile'), confirmes = nos.filter((x) => l.some((y) => pareil(x.nom, y.n))).map((x) => x.id);
    await ecrire('michelin.json', { maj: new Date().toISOString(), liste: r.timestamp, source: 'Wikipédia, liste des restaurants étoilés au Mexique', url: 'https://en.wikipedia.org/wiki/List_of_Michelin-starred_restaurants_in_Mexico', confirmes, absents: nos.filter((x) => !confirmes.includes(x.id)).map((x) => x.id), nouveaux: l.filter((y) => !nos.some((x) => pareil(x.nom, y.n))) });
    return `${confirmes.length} étoiles confirmées sur ${nos.length}, ${l.filter((y) => !nos.some((x) => pareil(x.nom, y.n))).length} nouvelle(s)`;
  },
  async reservables() {
    const maj = new Date().toISOString(), ancien = await lire('reservables.json');
    const { liste, echecs } = await collecter({ cle: process.env.AMADEUS_API_KEY, base: process.env.AMADEUS_GATEWAY_URL || undefined, ancien: ancien?.liste, maintenant: maj });
    await ecrire('reservables.json', { maj, source: 'Amadeus', devise: DEVISE, liste });
    return `${liste.length} activités${echecs.length ? `, sans réponse : ${echecs.join(', ')}` : ''}`;
  },
  // Copie de secours : sert quand le réseau du téléphone a atteint la limite gratuite d'Open-Meteo.
  async meteo() {
    const pts = pointsMeteo([...PLAGES, ...plagesAuto((await lire('lieux.json'))?.lieux ?? [])], REGIONS), maj = new Date().toISOString(), points = {}; let sansMer = 0;
    for (let i = 0; i < pts.length; i += 50) {
      const lot = pts.slice(i, i + 50), mer = lot.filter((p) => p.mer), ciel = await (await get(adresseCiel(lot))).json();
      const vagues = mer.length ? await get(adresseMer(mer)).then((r) => r.json()).catch(() => null) : []; if (!vagues) sansMer += mer.length;
      Object.assign(points, rangerMeteo(ciel, vagues, lot, mer, maj));
    }
    if (Object.keys(points).length < pts.length * 0.9) throw new Error('réponse incomplète');
    await ecrire('meteo.json', { maj, source: 'Open-Meteo', url: 'https://open-meteo.com/', points });
    return `${Object.keys(points).length} endroits${sansMer ? `, vagues absentes pour ${sansMer}` : ''}`;
  },
  async taux() {
    const j = await (await get('https://api.frankfurter.dev/v1/latest?base=CAD&symbols=MXN,USD')).json();
    if (!(j.rates?.MXN > 1)) throw new Error('taux invalide');
    await ecrire('taux.json', { maj: new Date().toISOString(), date: j.date, mxnParCad: j.rates.MXN, ...(j.rates.USD > 0 && { mxnParUsd: +(j.rates.MXN / j.rates.USD).toFixed(4) }), source: 'Banque centrale européenne, via Frankfurter' });
    return `1 CAD = ${j.rates.MXN} MXN`;
  },
};

export async function lancer(noms) {
  const statut = (await lire('statut.json')) ?? {};
  await Promise.all(noms.map(async (n) => {
    const essai = new Date().toISOString();
    try { statut[n] = noter(statut[n], essai, { detail: await taches[n]() }); }
    catch (e) { statut[n] = noter(statut[n], essai, { erreur: String(e.message).slice(0, 200), inactif: e.inactif }); }
    console.log(statut[n].ok ? '✓' : statut[n].inactif ? '–' : '✗', n, statut[n].detail);
  }));
  await ecrire('statut.json', statut);
  await ecrire('journal.json', consigner(await lire('journal.json'), new Date().toISOString(), noms, statut));
  await ecrire('plages.json', { plages: [...PLAGES, ...plagesAuto((await lire('lieux.json'))?.lieux ?? [])] });
  return statut;
}
if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const noms = process.argv.slice(2).filter((n) => taches[n]);
  const s = await lancer(noms.length ? noms : Object.keys(taches));
  if (Object.values(s).every((x) => !x.ok)) process.exit(1);
}
