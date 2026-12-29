// Repérage automatique de bonnes tables. Chaque lundi, le service hébergé relit des guides indépendants et y cherche
// les restaurants présents sur la carte libre. Règle des deux preuves : au moins deux guides de sites différents,
// plus un repère sur OpenStreetMap. Rien n'est copié de ces pages, à part le nom du lieu et l'adresse de la page.
import { distanceKm, REGIONS } from '../public/js/geo.js';
const T = 'Tulum', P = 'Playa del Carmen', C = 'Cancún', H = 'Holbox', B = 'Bacalar', M = 'Mérida', Z = 'Cozumel', I = 'Isla Mujeres', V = 'Valladolid', O = 'Puerto Morelos', A = 'Akumal';
export const GUIDES = [
  [[T], 'Island Life Mexico', 'https://www.islandlifemexico.com/tulum-restaurant-guide/'], [[P], 'Island Life Mexico', 'https://www.islandlifemexico.com/playa-del-carmen-restaurant-guide/'], [[C], 'Island Life Mexico', 'https://www.islandlifemexico.com/cancun-restaurant-guide/'], [[H], 'Island Life Mexico', 'https://www.islandlifemexico.com/holbox-restaurant-guide/'], [[Z], 'Island Life Mexico', 'https://www.islandlifemexico.com/cozumel-restaurant-guide/'], [[I], 'Island Life Mexico', 'https://www.islandlifemexico.com/isla-mujeres-restaurant-guide/'],
  [[T], 'Eater', 'https://www.eater.com/maps/best-restaurants-tulum-mexico'], [[T], 'The Mexico Edit', 'https://themexicoedit.com/tulum-restaurants/'], [[T], 'Midnight Blue Elephant', 'https://www.midnightblueelephant.com/tulum-restaurants/'],
  [[Z], 'Let’s Travel to Mexico', 'https://letstraveltomexico.com/restaurants-in-cozumel/'], [[Z], 'Virgin Voyages', 'https://prod.virginvoyages.com/ahoy/stories/what-to-eat-in-cozumel-food-guide'],
  [[I], 'Adventure in You', 'https://www.adventureinyou.com/?p=46518'], [[I], 'Reservándonos', 'https://reservandonos.com/blog/?p=124315'], [[V], 'Will Fly for Food', 'https://www.willflyforfood.net/valladolid-restaurants/'], [[V], 'Lonely Planet', 'https://www.lonelyplanet.com/mexico/yucatan-peninsula/valladolid/restaurants'],
  [[C], 'The Infatuation', 'https://theinfatuation.com/cancun/guides/best-restaurants-cancun-mexico'],
  [[P], 'Playa Food', 'https://playadelcarmenfood.com/en/'], [[P], 'Getting Stamped', 'https://gettingstamped.com/best-tacos-in-playa-del-carmen'], [[P], 'Travel Hiatus', 'https://travelhiatus.com/?p=14322'], [[P], 'Two Tickets Anywhere', 'https://www.twoticketsanywhere.com/best-tacos-in-playa-del-carmen/'], [[P], 'Lonely Planet', 'https://www.lonelyplanet.com/articles/where-to-eat-in-playa-del-carmen'], [[P], 'Everything Playa del Carmen', 'https://everythingplayadelcarmen.com/the-taco-restaurant-guide-to-playa-del-carmen'],
  [[H], 'Wanderlust Chloe', 'https://www.wanderlustchloe.com/isla-holbox-restaurants/'], [[H], 'Playa Holbox', 'https://playaholbox.com/guides/best-restaurants-holbox'], [[H], 'Mexico Travel and Leisure', 'https://mexicotravelandleisure.com/blog/best-restaurants-holbox/'], [[H], 'Ricardo', 'https://www.ricardocuisine.com/en/articles/fork-in-the-road/2424-10-places-to-eat-in-holbox-mexico'],
  [[B], 'Getting Stamped', 'https://gettingstamped.com/best-restaurants-in-bacalar-mexico'], [[B], 'Girl on a Zebra', 'https://girlonazebra.com/best-restaurants-bacalar/'], [[B], 'Live Like It’s the Weekend', 'https://www.livelikeitstheweekend.com/best-restaurants-in-bacalar/'], [[B], 'Let’s Travel to Mexico', 'https://letstraveltomexico.com/restaurants-in-bacalar/'], [[B], 'Food and Pleasure', 'https://foodandpleasure.com/restaurantes-en-bacalar/'],
  [[M], 'Time Out', 'https://timeout.com/mexico-city/restaurants/best-restaurants-in-merida'], [[M], 'TableJourney', 'https://tablejourney.com/mexico/merida/restaurants/'], [[M], 'Will Fly for Food', 'https://www.willflyforfood.net/merida-restaurants/'], [[M], 'Afar', 'https://www.afar.com/travel-tips/the-best-restaurants-in-merida-and-yucatan'], [[M, V, 'Izamal'], 'Yucatán Today', 'https://yucatantoday.com/en/blog/five-restaurants-for-traditional-pibil-food'],
  [[M, V, T, P], 'Rough Guides', 'https://www.roughguides.com/article/best-tacos-in-the-yucatan-peninsula-mexico'], [['Campeche'], 'Grupo Animal', 'https://grupoanimal.mx/gastronomia/siete-lugares-comer-rico-campeche'], [['Campeche'], 'México Desconocido', 'https://www.mexicodesconocido.com.mx/comida-tipica-de-campeche-restaurantes.html'],
].map(([r, n, u]) => ({ r, n, u }));
// Les sorties suivent la même règle des deux preuves. Une page consacrée aux familles compte comme les autres : c'est le nom du lieu qui prouve.
const K = 'Chetumal', G = 'Campeche', R = 'Río Lagartos', Y = 'El Cuyo';
export const GUIDES_SORTIES = [
  [[M], 'An Adventurous World', 'https://www.anadventurousworld.com/things-to-do-in-merida-with-kids/'], [[M], 'Yucatán Today', 'https://yucatantoday.com/en/blog/the-best-parks-and-playgrounds-in-merida'], [[M], 'Yucatán Today', 'https://yucatantoday.com/en/blog/indoor-activities-with-kids-for-a-sunday-afternoon'], [[M], 'Yucatán Magazine', 'https://yucatanmagazine.com/top-10-kid-friendly-activities-in-and-around-merida/'], [[M], 'Ciao Bambino', 'https://ciaobambino.com/things-to-do-in-merida-with-kids/'], [[M], 'Yucatán Living', 'https://yucatanliving.com/posts/childrens-activities-in-yucatan'], [[M], 'Reiskoe', 'https://www.reiskoe.nl/en/merida-with-kids/'],
  [[P], 'Anna Everywhere', 'https://annaeverywhere.com/playa-del-carmen-with-kids'], [[P], 'The Barefoot Nomad', 'https://www.thebarefootnomad.com/mexico/the-big-list-of-things-to-do-in-playa-del-carmen-with-kids/'], [[P], 'PlayadelCarmen.com', 'https://www.playadelcarmen.com/blog/activities-with-kids'], [[P], 'PlayadelCarmen.com', 'https://www.playadelcarmen.com/blog/things-to-do-in-playa-del-carmen-when-it-rains'], [[P], 'Culture Trip', 'https://theculturetrip.com/north-america/mexico/articles/what-to-do-on-a-rainy-day-in-playa-del-carmen'],
  [[C, I], 'The Better Vacation', 'https://thebettervacation.com/cancun/things-to-do-in-cancun-with-kids/'], [[C, I], 'Fodor’s', 'https://fodors.com/world/mexico-and-central-america/mexico/cancun/experiences/news/the-11-best-family-activities-in-cancun'], [[C, I, O], 'Lonely Planet', 'https://www.lonelyplanet.com/articles/cancun-with-kids'], [[C, I], 'Go City', 'https://gocity.com/en/cancun/blog/things-to-do-in-cancun-with-kids'], [[C], 'Marriott Traveler', 'https://traveler.marriott.com/cancun/cancun-with-kids-activities/'],
  [[V], 'Dream Big, Travel Far', 'https://www.dreambigtravelfarblog.com/blog/things-to-do-in-valladolid-mexico'], [[V], 'Mexico Travel and Leisure', 'https://www.mexicotravelandleisure.com/blog/things-to-do-in-valladolid-yucatan/'], [[V], 'Let’s Travel to Mexico', 'https://letstraveltomexico.com/valladolid-cenotes/'], [[V], 'Destinationless Travel', 'https://destinationlesstravel.com/things-to-do-in-valladolid-mexico/'], [[V], 'BucketListly', 'https://www.bucketlistly.blog/posts/valladolid-mexico-best-things-to-do'], [[V], 'Travel Lemming', 'https://travellemming.com/valladolid-mexico/'],
  [[T, A], 'Our Sweet Adventures', 'https://www.oursweetadventures.com/best-things-to-do-in-tulum-with-kids-a-complete-guide/'], [[T, A], 'Anna Everywhere', 'https://annaeverywhere.com/tulum-with-kids'], [[T], 'PlayadelCarmen.com', 'https://www.playadelcarmen.com/blog/kids-in-tulum'], [[T, A], 'Loco Gringo', 'https://www.locogringo.com/blog/activities/top-5-best-cenotes-kids'], [[T, A], 'Matador Network', 'https://matadornetwork.com/read/tulum-family-friendly'],
  [[Z], 'Royal Caribbean', 'https://www.royalcaribbean.com/guides/things-to-do-in-cozumel-with-kids'], [[Z], 'Celebrity Cruises', 'https://celebritycruises.com/blog/cozumel-with-kids'],
  [[G], 'Ryo', 'https://www.ryo.co/es/articulos/mexico/campeche/cosas-gratis-campeche/'], [[Y, R], 'Boundless Roads', 'https://www.boundlessroads.com/el-cuyo-yucatan/'], [[Y, R], 'Let’s Travel to Mexico', 'https://www.letstraveltomexico.com/el-cuyo-yucatan'], [[Y, R], 'Yucatán Today', 'https://yucatantoday.com/en/el-cuyo'],
].map(([r, n, u]) => ({ r, n, u }));
const TABLES = ['resto', 'cafe', 'boulangerie', 'glace'], SORTIES = ['attraction', 'cenote', 'jeux', 'jeuxint', 'eauparc', 'parctheme', 'zoo', 'musee', 'parc', 'plage', 'vue', 'marche', 'spectacle', 'cinema', 'atelier', 'artisanat', 'nautique', 'yoga', 'spa', 'club', 'ferme', 'equitation', 'biblio', 'piscine'];
const plat = (s) => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/&#8217;|&rsquo;|[’‘`´]/g, "'").replace(/&amp;/g, '&').replace(/&[a-z#0-9]+;/gi, ' ').replace(/\s+/g, ' ');
const PREFIXE = /^(?:the|restaurante?s?|restaurant bar|taqueria|tacos|cafe|cafeteria|bar|marisqueria|cocina economica|loncheria|antojitos|heladeria|panaderia|pizzeria)\s+/i, SUFFIXE = /\s+(?:restaurante?s?|bar|cafe|tulum|playa del carmen|cancun|holbox|bacalar|merida|cozumel|isla mujeres|valladolid|campeche|puerto morelos|akumal|mexico)$/i;
// Mots qui, seuls, désignent un plat, un lieu ou une idée : ils ne prouvent pas qu'on parle de ce restaurant.
const BANALS = new Set('riviera maya costera central san santa juan ana restaurant restaurante restaurantes taqueria taquerias antojitos panaderia pizzeria marisqueria loncheria cafeteria comedor dulceria carmen montejo izamal morelos quintana roo mujeres isla chichen coba punta coco azul consome sopa torta tortas quesadilla pozole barbacoa hamburguesa carbon lena sucursal real tacos taco pizza sushi mexico mexicana mexicano yucatan yucateca maya caribe playa beach tulum cancun holbox bacalar merida cozumel campeche valladolid akumal centro mercado parque marina laguna cenote mariscos pescado ceviche cocina casa rancho hacienda jardin garden grill coffee cafe bistro kitchen lounge terraza italiano italia argentina burger burgers wings chicken pollo asados carnitas birria pastor cochinita churros helados gelato paleteria michoacana starbucks subway dominos mcdonalds oxxo burger king little caesars chilis vips hotel resort hostal mojito margarita tequila mezcal oceano ocean sunset paradise paraiso amigos amigo familia tropical buena vista vida natural organic organico vegan vegano desayunos breakfast brunch fresh fresco fruta frutas local locals street food market plaza norte sur oriente poniente'.split(' '));
// Noms à chercher pour un repère de la carte : complet, puis sans mot générique au début ou à la fin.
export function variantes(nom) {
  let n = plat(nom).replace(/["“”()]/g, ' ').split(/ [-–|/] |, /)[0].trim(); const l = [n]; for (const re of [PREFIXE, SUFFIXE]) { const m = n.replace(re, '').trim(); if (m !== n && m) { n = m; l.push(n); } }
  return [...new Set(l)].filter((v) => { const w = v.toLowerCase().match(/[a-z0-9]+/g) ?? [], forts = w.filter((x) => x.length > 2 && !BANALS.has(x) && !['los', 'las', 'del', 'the', 'and', 'con', 'don', 'dona'].includes(x)); return forts.length >= 2 || (forts.length === 1 && w.length >= 2 && forts[0].length >= 4) || (w.length === 1 && forts.length === 1 && forts[0].length >= 7); });
}
// Le nom doit apparaître écrit comme un nom propre : « Humo » ne se confond pas avec « humo ».
export function nomme(page, nom) {
  for (const v of variantes(nom)) {
    const re = new RegExp(`(?<![A-Za-z0-9])${v.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/ /g, '\\s+')}(?![A-Za-z0-9])`, 'gi');
    for (const m of page.matchAll(re)) if ((m[0].match(/[A-Za-z]{4,}/g) ?? [m[0]]).every((w) => /^[A-Z]/.test(w))) return true;
  }
  return false;
}
// Les tables déjà dans le guide : quels guides indépendants les nomment, dans leur ville. Un guide illisible cette semaine garde sa preuve.
export function citer({ pages, restos, avant }) {
  const lus = GUIDES.filter((g) => pages[g.u]?.t).map((g) => ({ ...g, t: plat(pages[g.u].t) })), centres = Object.fromEntries(REGIONS.map((r) => [r.nom, r])), out = {};
  for (const o of restos) {
    const l = new Map(lus.filter((g) => g.r.some((r) => centres[r] && distanceKm(centres[r], o) < 20) && nomme(g.t, o.nom)).map((g) => [g.n, g.u]));
    for (const [n, u] of avant?.[o.id] ?? []) if (!pages[u]?.t && !l.has(n) && GUIDES.some((g) => g.u === u)) l.set(n, u);
    if (l.size) out[o.id] = [...l];
  }
  return out;
}
export const repererSorties = (o) => reperer({ ...o, guides: GUIDES_SORTIES, cats: SORTIES });
export function reperer({ pages, lieux, restos, avant, maintenant, guides = GUIDES, cats = TABLES }) {
  const lus = guides.filter((g) => pages[g.u]?.t).map((g) => ({ ...g, t: plat(pages[g.u].t) })), centres = Object.fromEntries(REGIONS.map((r) => [r.nom, r]));
  const cle = (n) => [plat(n), ...variantes(n)].map((v) => v.toLowerCase()), deja = new Map((avant?.liste ?? []).map((x) => [x.i, x])), parNom = new Map(), dansGuide = (l) => restos.some((r) => { const d = distanceKm(r, { lat: l.y, lon: l.x }); return d < 20 && cle(r.nom).some((v) => cle(l.n).some((w) => v === w || (d < 0.6 && (v.startsWith(w) || w.startsWith(v))))); });
  for (const l of lieux) {
    if (!cats.includes(l.c) || /sans nom/i.test(l.n) || !variantes(l.n).length) continue;
    const g = lus.filter((x) => x.r.some((r) => centres[r] && distanceKm(centres[r], { lat: l.y, lon: l.x }) < 16) && nomme(x.t, l.n)), sites = [...new Map(g.map((x) => [x.n, x])).values()];
    // Un guide illisible cette semaine ne retire pas une preuve déjà vue sur sa page.
    const anciens = (deja.get(l.i)?.g ?? []).filter(([n, u]) => !pages[u]?.t && !sites.some((x) => x.n === n)), preuves = [...sites.map((x) => [x.n, x.u]), ...anciens];
    if (preuves.length < 2 || dansGuide(l)) continue;
    const k = `${variantes(l.n).at(-1).toLowerCase()}|${l.y.toFixed(1)}`, x = { i: l.i, vu: deja.get(l.i)?.vu ?? maintenant, g: preuves, h: l.h ? 1 : 0 }, y = parNom.get(k);
    if (!y || preuves.length > y.g.length || (preuves.length === y.g.length && x.h > y.h)) parNom.set(k, x);
  }
  // Un grand parc est parfois tracé en plusieurs morceaux : un seul nom par ville.
  const ou = new Map(lieux.map((l) => [l.i, l])), gardes = []; for (const x of parNom.values()) { const l = ou.get(x.i); if (!gardes.some((y) => { const m = ou.get(y.i); return plat(m.n).toLowerCase() === plat(l.n).toLowerCase() && distanceKm({ lat: m.y, lon: m.x }, { lat: l.y, lon: l.x }) < 5; })) gardes.push(x); }
  return { lus: lus.length, liste: gardes.map(({ h, ...x }) => x).sort((a, b) => b.g.length - a.g.length || b.vu.localeCompare(a.vu)) };
}
