// Transforme les éléments OpenStreetMap en liste compacte pour le téléphone.
const S = { greengrocer: 'fruiterie', farm: 'fruiterie', organic: 'bio', health_food: 'bio', butcher: 'boucherie', seafood: 'poissonnerie', bakery: 'boulangerie', pastry: 'boulangerie', supermarket: 'supermarche', convenience: 'depanneur', deli: 'depanneur', baby_goods: 'enfants', toys: 'enfants', laundry: 'buanderie', dry_cleaning: 'buanderie', water: 'eau',
  massage: 'spa', scuba_diving: 'nautique', water_sports: 'nautique', surf: 'nautique', gift: 'artisanat', craft: 'artisanat', art: 'artisanat', pottery: 'artisanat', chocolate: 'douceur', confectionery: 'douceur', coffee: 'cafe' };
const A = { restaurant: 'resto', fast_food: 'resto', cafe: 'cafe', ice_cream: 'glace', pharmacy: 'pharmacie', hospital: 'hopital', clinic: 'clinique', doctors: 'clinique', marketplace: 'marche', drinking_water: 'eau', fuel: 'essence', police: 'police', bank: 'banque', atm: 'banque', toilets: 'toilettes', bus_station: 'transport', ferry_terminal: 'transport', taxi: 'transport', car_rental: 'transport',
  bar: 'bar', pub: 'bar', biergarten: 'bar', nightclub: 'nuit', juice_bar: 'jus', theatre: 'spectacle', cinema: 'cinema', library: 'biblio', dive_centre: 'nautique', boat_rental: 'nautique', kayak_rental: 'nautique', planetarium: 'musee', events_venue: 'spectacle', arts_centre: 'atelier', cooking_school: 'atelier', dancing_school: 'danse', dojo: 'sport', bicycle_rental: 'velo', spa: 'spa', public_bath: 'spa' };
const L = { beach_resort: 'club', fitness_centre: 'gym', sports_centre: 'sport', spa: 'spa', sauna: 'spa', dance: 'danse', bowling_alley: 'sport', park: 'parc', garden: 'parc', marina: 'port', golf_course: 'golf', miniature_golf: 'golf', horse_riding: 'equitation', indoor_play: 'jeuxint', trampoline_park: 'jeuxint', amusement_arcade: 'jeuxint', swimming_pool: 'piscine' };
const T = { museum: 'musee', zoo: 'zoo', aquarium: 'zoo', theme_park: 'parctheme' };
const sansAccent = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

// Ces lieux restent utiles même sans nom sur la carte.
const SANS_NOM = { fruiterie: 'Fruiterie (sans nom sur la carte)', marche: 'Marché (sans nom sur la carte)', poissonnerie: 'Poissonnerie (sans nom sur la carte)', boucherie: 'Boucherie (sans nom sur la carte)', eau: 'Point d’eau potable', jeux: 'Aire de jeux', tennis: 'Terrain de tennis', padel: 'Terrain de padel' };
// Un nom qui ne distingue rien, comme « Parque », n'aide personne à choisir.
const VAGUE = /^(el |la )?(parque|parquecito|parque infantil|parque publico|jardin|area verde|areas verdes|camellon|cancha|gimnasio|gym|bar|mirador|glorieta|domo)( \d+)?$/;
export function categorie(t) {
  const n = sansAccent(t.name ?? ''), dit = `${n} ${t.sport ?? ''}`;
  if (t.shop === 'chemist') return 'pharmacie';
  if (['supermarket', 'convenience'].includes(t.shop) && /\b(fruta|fruter|verdu)/.test(n)) return 'fruiterie';
  // Un magasin de vélos n'intéresse un visiteur que s'il en loue.
  if (t.shop === 'bicycle') return t['service:bicycle:rental'] === 'yes' || /\b(rent|renta|rental|rentals|alquiler)\b/.test(n) ? 'velo' : null;
  if (S[t.shop]) return (t.organic === 'yes' || t.organic === 'only') ? 'bio' : t.shop === 'gift' && /oxxo|farmacia/.test(n) ? null : S[t.shop];
  // Dans la région, « beauty » sert autant aux salons de coiffure qu'aux massages : seul le nom tranche.
  if (t.shop === 'beauty' || t.craft === 'beauty') return /\bspa\b|masaj|massage|temazcal/.test(n) ? 'spa' : null;
  if (/restaurant|cafe|fast_food/.test(t.amenity ?? '') && /^(juice|smoothie)/.test(t.cuisine ?? '')) return 'jus';
  if (t.leisure && /\byoga\b|pilates/.test(dit)) return 'yoga';
  if (t.leisure && /\bpadel\b/.test(dit)) return 'padel';
  if (['pitch', 'sports_centre'].includes(t.leisure) && /\btennis\b/.test(dit) && !/table_tennis/.test(dit)) return 'tennis';
  if (A[t.amenity]) return A[t.amenity];
  if (/^cenote\b/.test(n)) return 'cenote';
  if (t.natural === 'beach') return 'plage';
  if (t.leisure === 'playground') return t.indoor === 'yes' ? 'jeuxint' : 'jeux';
  // La carte range certaines salles de jeux pour enfants sous des étiquettes générales : le nom tranche.
  if ((t.leisure || t.amenity || t.shop) && /\b(ludoteca|juegos infantiles|kids? (club|zone|town|fun|play)|trampolin|jumping|playroom)\b/.test(n) && !/fiestas|kinder|escuela/.test(n)) return 'jeuxint';
  if (/diving|snorkel|kitesurf|kayak|sailing|surfing|canoe/.test(t.sport ?? '') && ['sports_centre', undefined].includes(t.leisure)) return 'nautique';
  if (t.leisure === 'water_park') return 'eauparc';
  if (L[t.leisure]) return L[t.leisure];
  if (T[t.tourism]) return T[t.tourism];
  if (t.tourism === 'viewpoint') return 'vue';
  // Les grandes lettres au nom de la ville et les bustes ne sont pas une sortie.
  if (t.tourism === 'attraction' && /^(letras|letrero|busto|estatua|glorieta)\b|^[a-z ]+ (letters|sign)$/.test(n)) return null;
  if (t.tourism === 'gallery') return 'artisanat';
  if (t.craft === 'beekeeper') return 'ferme';
  if (['handicraft', 'pottery'].includes(t.craft)) return 'artisanat';
  if (t.tourism || t.leisure === 'nature_reserve') return 'attraction';
  return null;
}
// Des étiquettes justes sur la carte, mais des lieux fermés aux visiteurs ou sans rapport : lus un à un le 28 décembre 2026.
const HORS = {
  musee: /\bbazar\b/, biblio: /\b(uady|campus|universitari[ao]|universidad|escolar|escuela|secundaria|primaria|preparatoria|edificio|sala de referencia|unidad|cbtis|cobay|tecnologico|libreria|cavaliere)\b/,
  jeuxint: /video ?(juego|game)|racing/, nautique: /skydive|airport|shuttle/, piscine: /comun/, danse: /club naval|auditorio/,
};
const EN_PRIVE = /^(private|no|customers|residents)$/;
export const horsSujet = (l) => !!HORS[l.c]?.test(sansAccent(l.n));
export function compacterLieux(elements) {
  const vus = new Map();
  for (const e of elements) {
    const t = e.tags ?? {}; const cat = categorie(t);
    const lat = e.lat ?? e.center?.lat, lon = e.lon ?? e.center?.lon;
    const nom = t.name?.trim() || SANS_NOM[cat];
    if (!cat || !nom || lat == null) continue;
    if (t.disused === 'yes' || t.abandoned === 'yes' || /cerrad[oa] permanentemente|tienda cerrada|permanently closed/i.test(nom)) continue;
    if (['parc', 'jeux', 'sport', 'tennis', 'padel', 'gym', 'vue', 'port', 'golf', 'piscine', 'nautique', 'equitation', 'jeuxint'].includes(cat) && (EN_PRIVE.test(t.access ?? '') || (cat !== 'jeux' && VAGUE.test(sansAccent(nom))))) continue;
    if (HORS[cat]?.test(sansAccent(nom))) continue;
    // Un même lieu est souvent tracé deux fois (point et bâtiment).
    const cle = `${cat}|${sansAccent(nom)}|${lat.toFixed(3)}|${lon.toFixed(3)}`;
    const web = t.website ?? t['contact:website'];
    const l = { i: e.type[0] + e.id, n: nom, c: cat, y: +lat.toFixed(5), x: +lon.toFixed(5) };
    if (t.opening_hours) l.h = t.opening_hours;
    const tel = t.phone ?? t['contact:phone'] ?? t['contact:whatsapp']; if (tel) l.t = tel;
    if (web) { const u = /^https?:\/\//i.test(web) ? web : `https://${web}`; if (URL.canParse(u)) l.w = u; }
    if (t.cuisine) l.k = t.cuisine;
    if (t['addr:street']) l.a = [t['addr:street'], t['addr:housenumber']].filter(Boolean).join(' ');
    if (t.wheelchair) l.r = t.wheelchair;
    if (t.highchair) l.b = t.highchair;
    if (t.outdoor_seating) l.o = t.outdoor_seating;
    if (t.delivery) l.v = t.delivery;
    if (t.organic) l.g = t.organic;
    if (t.fee === 'no') l.f = 0;
    if (t.changing_table === 'yes') l.m = 1;
    if (e.timestamp) l.d = e.timestamp.slice(0, 10);
    const autre = vus.get(cle);
    if (!autre || Object.keys(l).length > Object.keys(autre).length) vus.set(cle, l);
  }
  return [...vus.values()];
}
