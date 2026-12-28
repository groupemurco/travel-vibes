// Transforme les éléments OpenStreetMap en liste compacte pour le téléphone.
const S = { greengrocer: 'fruiterie', farm: 'fruiterie', organic: 'bio', health_food: 'bio', butcher: 'boucherie', seafood: 'poissonnerie', bakery: 'boulangerie', pastry: 'boulangerie', supermarket: 'supermarche', convenience: 'depanneur', deli: 'depanneur', baby_goods: 'enfants', toys: 'enfants', laundry: 'buanderie', dry_cleaning: 'buanderie', water: 'eau',
  massage: 'spa', gift: 'artisanat', craft: 'artisanat', art: 'artisanat', pottery: 'artisanat', chocolate: 'douceur', confectionery: 'douceur', coffee: 'cafe' };
const A = { restaurant: 'resto', fast_food: 'resto', cafe: 'cafe', ice_cream: 'glace', pharmacy: 'pharmacie', hospital: 'hopital', clinic: 'clinique', doctors: 'clinique', marketplace: 'marche', drinking_water: 'eau', fuel: 'essence', police: 'police', bank: 'banque', atm: 'banque', toilets: 'toilettes', bus_station: 'transport', ferry_terminal: 'transport', taxi: 'transport', car_rental: 'transport',
  bar: 'bar', pub: 'bar', biergarten: 'bar', nightclub: 'nuit', juice_bar: 'jus', theatre: 'spectacle', cinema: 'spectacle', events_venue: 'spectacle', arts_centre: 'atelier', cooking_school: 'atelier', dancing_school: 'danse', dojo: 'sport', bicycle_rental: 'velo', spa: 'spa', public_bath: 'spa' };
const L = { beach_resort: 'club', fitness_centre: 'gym', sports_centre: 'sport', spa: 'spa', sauna: 'spa', dance: 'danse', bowling_alley: 'sport', park: 'parc', garden: 'parc', marina: 'port' };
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
  if (t.leisure === 'playground') return 'jeux';
  if (t.leisure === 'water_park') return 'eauparc';
  if (L[t.leisure]) return L[t.leisure];
  if (t.tourism === 'viewpoint') return 'vue';
  if (t.tourism === 'gallery') return 'artisanat';
  if (t.craft === 'beekeeper') return 'ferme';
  if (['handicraft', 'pottery'].includes(t.craft)) return 'artisanat';
  if (t.tourism || t.leisure === 'nature_reserve') return 'attraction';
  return null;
}
const EN_PRIVE = /^(private|no|customers|residents)$/;
export function compacterLieux(elements) {
  const vus = new Map();
  for (const e of elements) {
    const t = e.tags ?? {}; const cat = categorie(t);
    const lat = e.lat ?? e.center?.lat, lon = e.lon ?? e.center?.lon;
    const nom = t.name?.trim() || SANS_NOM[cat];
    if (!cat || !nom || lat == null) continue;
    if (t.disused === 'yes' || t.abandoned === 'yes' || /cerrad[oa] permanentemente|tienda cerrada|permanently closed/i.test(nom)) continue;
    if (['parc', 'jeux', 'sport', 'tennis', 'padel', 'gym', 'vue', 'port'].includes(cat) && (EN_PRIVE.test(t.access ?? '') || (cat !== 'jeux' && VAGUE.test(sansAccent(nom))))) continue;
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
    if (e.timestamp) l.d = e.timestamp.slice(0, 10);
    const autre = vus.get(cle);
    if (!autre || Object.keys(l).length > Object.keys(autre).length) vus.set(cle, l);
  }
  return [...vus.values()];
}
