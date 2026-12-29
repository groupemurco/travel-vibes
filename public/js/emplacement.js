// L'emplacement de chaque lieu, prêt pour un GPS. Liens publics « Maps URLs », Waze et « geo: » : gratuits, sans clé ni compte.
import { etatDe, ile, regionDe } from './geo.js';
import { D, garder } from './donnees.js';
// Le nom affiché dans Google Maps, quand la fiche porte un nom français. Facultatif ensuite : la ville, une adresse publiée, ou le quai de départ.
// « pos » : aucun nom fiable dans Google Maps, on envoie le point exact.
export const LIEUX_MAPS = {
  'activite:tulum-ruines': { m: 'Zona Arqueológica de Tulum' }, 'activite:casa-cenote': { m: 'Cenote Manatí' }, 'activite:muyil': { m: 'Zona Arqueológica de Muyil' }, 'activite:coba': { m: 'Zona Arqueológica de Cobá', v: 'Cobá' },
  'activite:punta-laguna': { m: 'Punta Laguna Reserva Natural', v: 'Yucatán' }, 'activite:akumal-baie': { m: 'Playa Akumal' }, 'activite:yal-ku': { m: 'Laguna Yal-Kú' }, 'activite:xcacel': { m: 'Playa Xcacel' }, 'activite:xcaret': { m: 'Parque Xcaret' }, 'activite:xplor': { m: 'Parque Xplor' },
  'activite:fundadores': { m: 'Parque Los Fundadores' }, 'activite:jardin-botanique': { m: 'Jardín Botánico Dr. Alfredo Barrera Marín' }, 'activite:pm-malecon': { m: 'Ventana al Mar' }, 'activite:museo-maya': { m: 'Museo Maya de Cancún' }, 'activite:delfines': { m: 'Playa Delfines' },
  'activite:isla-traversier': { m: 'Ultramar Puerto Juárez', v: 'Cancún', lat: 21.18374, lon: -86.80695, note: 'Le GPS mène au quai de départ, à Puerto Juárez.' }, 'activite:isla-puntasur': { m: 'Punta Sur' }, 'activite:cozumel-puntasur': { m: 'Punta Sur Eco Beach Park' }, 'activite:chankanaab': { m: 'Parque Chankanaab' }, 'activite:san-gervasio': { m: 'Zona Arqueológica San Gervasio' }, 'activite:planetario': { m: 'Planetario de Cozumel' },
  'activite:holbox-plage': { m: 'Playa Holbox' }, 'activite:holbox-mosquito': { m: 'Punta Mosquito' }, 'activite:holbox-traversier': { m: 'Puerto de Chiquilá', v: 'Chiquilá', lat: 21.43469, lon: -87.33701, note: 'Le GPS mène au quai de départ, à Chiquilá.' },
  'activite:bacalar-bateau': { pos: 1, note: 'Le point est celui du front de lagune. Le quai exact dépend du bateau réservé.' }, 'activite:rapidos': { m: 'Los Rápidos de Bacalar' }, 'activite:fuerte': { m: 'Fuerte de San Felipe' }, 'activite:ek-balam': { m: 'Zona Arqueológica Ek Balam', v: 'Yucatán' }, 'activite:chichen': { m: 'Chichén Itzá', v: 'Yucatán' }, 'activite:san-bernardino': { m: 'Convento de San Bernardino de Siena' },
  'plage:tulum-ruines': { pos: 1 }, 'plage:playa-akun': { pos: 1 }, 'plage:mahahual-sud': { pos: 1 }, 'plage:xcalak': { m: 'Xcalak' }, 'plage:xcacel': { m: 'Playa Xcacel' }, 'plage:akumal': { m: 'Playa Akumal' }, 'plage:xpu-ha': { m: 'Playa Xpu-Há' }, 'plage:puerto-morelos': { m: 'Ventana al Mar' }, 'plage:playacar': { m: 'Playa Playacar' }, 'plage:xcalacoco': { m: 'Playa Xcalacoco' }, 'plage:cozumel-puntasur': { m: 'Punta Sur Eco Beach Park' }, 'plage:cozumel-chenrio': { m: 'Playa Chen Río' },
  'plage:holbox-centre': { m: 'Playa Holbox' }, 'plage:bacalar-lagune': { m: 'Balneario Municipal' }, 'plage:mahahual': { m: 'Malecón de Mahahual' }, 'plage:el-cuyo': { m: 'Playa El Cuyo' }, 'plage:sisal': { m: 'Playa Sisal' }, 'plage:celestun': { m: 'Playa Celestún' },
  'resto:ha': { m: 'Ha’ Restaurante Hotel Xcaret México' }, 'resto:kisin': { a: 'Av. García Lavín 301 x 37 y 37 A, San Ramón Norte', s: ['le site du restaurant', 'https://www.taqueriaskisin.com/'] }, 'resto:ramiro': { a: 'Calle 41, Paseo de Montejo', s: ['Food and Pleasure', 'https://foodandpleasure.com/restaurantes-bonitos-en-merida/'] },
  'resto:lume': { a: 'Calle 12 A 344 x 35 diagonal, Pedregales de Tanlum', s: ['Pearl', 'https://joinpearl.co/restaurants/merida-mexico/lu-me'] }, 'resto:mimado': { a: 'Plaza Zafira, Av. Temozón Norte', s: ['Pearl', 'https://joinpearl.co/restaurants/merida-mexico/mimado'] },
};
const lien = (chemin, x) => `https://www.google.com/maps/${chemin}/?${new URLSearchParams({ api: 1, ...x })}`;
export const lienMaps = (query, id) => lien('search', { query, ...(id && { query_place_id: id }) });
// Toute la journée dans Google Maps, dans l'ordre. Depuis un navigateur mobile, Google garantit trois arrêts avant l'arrivée.
export function parcours(l) {
  const n = l.map((o) => { const e = emplacement(o); return e.parNom ? e.nom : e.point; });
  return n.length > 1 && n.length <= 4 ? lien('dir', { destination: n.at(-1), waypoints: n.slice(0, -1).join('|'), travelmode: 'driving' }) : null;
}
// Le lien direct d'un établissement : Google ouvre cette fiche-là, jamais une liste.
const direct = (cid) => `https://maps.google.com/?cid=${cid}`;
const court = (n) => (+n).toFixed(5);
// Une fiche dont le nom a été retrouvé dans Google part avec ce nom. Tout le reste part avec son point exact : un nom courant tomberait sur le voisin.
// Deux gestes, jamais confondus : « fiche » montre l'établissement (photos, avis, renseignements), « gps » prépare le trajet sans démarrer la navigation.
export function emplacement(o) {
  const e = LIEUX_MAPS[o.cle] ?? {}, id = garder.lire('google', {}).lieux?.[o.cle], etat = etatDe(o.region ?? regionDe(o)), ville = e.v ?? o.region ?? regionDe(o) ?? '', lat = e.lat ?? o.lat, lon = e.lon ?? o.lon, approx = !!o.x?.approx && e.lat == null;
  const nom = [e.m ?? o.nom, e.a ?? (o.type === 'lieu' ? o.x?.a : null), ville, ville === etat ? '' : etat].filter(Boolean).join(', '), point = `${court(lat)},${court(lon)}`;
  const cid = D.maps?.[o.cle] ?? null, precis = !!(cid || id),
    parNom = !e.pos && (approx || !!e.a || (!!(cid || e.m) && (o.type === 'activite' || (o.type === 'plage' && !o.x?.auto)))), dest = parNom ? nom : point, muet = /sans nom/.test(o.nom);
  // Sans lien direct, une recherche par nom ouvre souvent une liste. Le point exact, lui, est toujours un seul endroit.
  return { nom, point, lat, lon, approx, parNom, precis, recherche: precis || muet || e.pos ? null : lienMaps(nom), adresse: e.a ?? null, source: e.s ?? null, note: e.note ?? null, copie: approx ? nom : point.replace(',', ', '),
    fiche: cid ? direct(cid) : id ? lienMaps(nom, id) : lienMaps(approx && !e.pos ? nom : point), gps: lien('dir', { destination: dest, ...(id && { destination_place_id: id }), ...(!ile({ lat, lon }) && { travelmode: 'driving' }) }),
    waze: `https://waze.com/ul?${approx ? `q=${encodeURIComponent(nom)}` : `ll=${point}`}`, plans: `https://maps.apple.com/?daddr=${encodeURIComponent(approx ? nom : point)}`, geo: approx ? `geo:0,0?q=${encodeURIComponent(nom)}` : `geo:${point}?q=${point}(${encodeURIComponent(o.nom)})` };
}
