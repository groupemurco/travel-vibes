// Les genres de sorties, décrits à un seul endroit : nom, mot du prix, filtres à l'écran, lieux de la carte libre qui en font partie.
import { distanceKm } from './geo.js';

// Genre principal : le premier type connu de la fiche. [nom, mot devant le prix, usage courant]
const G = {
  beachclub: ['Beach club', 'Minimum', 1], bienetre: ['Bien-être', 'Séance', 1], sport: ['Sport', 'Séance', 1], soiree: ['Bar et soirée', 'Verre', 1], cafe: ['Café et jus', 'Boisson', 1],
  atelier: ['Cours et atelier', 'Cours', 0], velo: ['Location de vélo', 'Location', 0], promenade: ['Promenade', 'Entrée', 0],
};
export const genre = (a) => a?.types?.find((t) => G[t]) ?? null;
export const nature = (a) => (genre(a) ? G[genre(a)][0] : 'Activité');
// Un gym ou un bar ne se glisse jamais dans « que faire en famille » : on le montre quand on le demande.
export const service = (a) => !!(genre(a) && G[genre(a)][2]);
export const unite = (a) => a?.unite ?? (a?.club ? (a.club.rendu === 0 ? 'Chaise' : 'Minimum') : a?.types?.includes('chocolat') ? 'Entrée' : genre(a) ? G[genre(a)][1] : 'Entrée');
// Une séance ou un verre se paie par personne : multiplier par toute la famille n'aurait pas de sens.
export const parPersonne = (a) => ['bienetre', 'sport', 'soiree', 'cafe'].includes(genre(a)) && !a.club;

const t = (...k) => (o) => o.type === 'activite' && k.some((x) => o.x.types.includes(x)), c = (...k) => (o) => k.includes(o.c), ou = (...f) => (o) => f.some((g) => g(o)), nom = (re) => (o) => o.type !== 'plage' && re.test(o.nom);
// Gratuit seulement si une source l'écrit : entrée à zéro, plage publique sans droit d'accès connu.
export const libre = (o) => (o.type === 'plage' ? !o.x.prix && /publique|gratuit/i.test(o.x.acces ?? '') : o.type === 'activite' ? o.x.types.includes('gratuit') || o.x.prix?.adulte === 0 : o.type === 'lieu' && (['parc', 'jeux', 'vue'].includes(o.c) || o.x.f === 0));
const calme = (o) => (o.type === 'plage' ? (o.x.enfant ?? 0) >= 8 : o.type === 'activite' && o.x.enfant.v === 'oui' && /patauge|genoux|peu profond|basse|eau calme|sans vagues|bassin/i.test(o.x.enfant.raison));
// Univers : [dessin, nom, filtres]. Filtre : [nom, test, mots pour Google Maps].
export const UNIVERS = {
  visiter: ['ruines', 'Visiter', {}],
  clubs: ['plage', 'Beach clubs', {
    famille: ['En famille', (o) => o.x.club?.amb?.includes('famille')], calme: ['Calme', (o) => o.x.club?.amb?.includes('calme')], fete: ['Festif', (o) => o.x.club?.amb?.includes('fete')], luxe: ['Luxueux', (o) => o.x.club?.amb?.includes('luxe')],
    piscine: ['Avec piscine', (o) => o.x.club?.piscine], libre: ['Sans minimum', (o) => o.x.club?.mise?.[1] === 0 || o.x.club?.libre] }, 'beach club'],
  soir: ['cocktail', 'Boire un verre', {
    coucher: ['Coucher du soleil', t('coucher'), 'bar sunset'], bar: ['Bars', ou((o) => o.type === 'activite' && genre(o.x) === 'soiree', c('bar')), 'cocktail bar'], sable: ['Sur la plage', (o) => o.type === 'activite' && o.x.types.includes('beachclub'), 'beach bar'], rooftop: ['Sur un toit', ou(t('rooftop'), nom(/rooftop|roof\b|terraza/i)), 'rooftop bar'],
    musique: ['Musique et spectacles', ou(t('musique'), c('spectacle')), 'música en vivo'], danse: ['Danser', ou(t('danse'), c('nuit')), 'salsa'], cafe: ['Cafés', ou((o) => o.type === 'activite' && genre(o.x) === 'cafe' && !o.x.types.includes('jus'), c('cafe')), 'café de especialidad'], jus: ['Jus et smoothies', ou(t('jus'), c('jus'), (o) => /juice|smoothie/.test(o.x.k ?? '')), 'jugos smoothies'] }, 'bar'],
  forme: ['lotus', 'Bien-être', {
    yoga: ['Yoga et pilates', ou(t('yoga'), c('yoga'), nom(/\byoga|pilates|meditat/i)), 'yoga pilates'], massage: ['Massages et spas', ou(t('massage'), c('spa')), 'spa masaje'], gym: ['Gyms', ou(t('gym'), c('gym')), 'gimnasio'], padel: ['Padel et tennis', ou(t('padel'), c('padel', 'tennis')), 'padel tenis'], golf: ['Golf et équitation', c('golf', 'equitation'), 'golf'], eau: ['Plongée et nautisme', c('nautique'), 'buceo kayak paddle'], sport: ['Autres sports', c('sport', 'piscine'), 'centro deportivo'] }, 'yoga gimnasio spa'],
  enfants: ['balancoire', 'Avec les enfants', {
    jeux: ['Aires de jeux', ou(c('jeux', 'jeuxint'), (o) => o.x.club?.enfants === 'jeux'), 'parque infantil'], animaux: ['Animaux', ou((o) => t('animaux')(o) && o.x.enfant.v === 'oui', c('zoo', 'ferme')), 'zoológico acuario'], eau: ['Eau peu profonde', calme, 'playa poco profunda'],
    abri: ['À l’abri', ou((o) => o.type === 'activite' && o.x.pluie && !service(o.x), c('jeuxint', 'musee', 'biblio')), 'juegos infantiles interior'], atelier: ['Ateliers', (o) => t('atelier')(o) && o.x.enfant.v !== 'non', 'taller para niños'], parc: ['Grands parcs', ou((o) => t('parc')(o) && !service(o.x), c('eauparc', 'parctheme')), 'parque acuático'] }, 'actividades para niños'],
  ateliers: ['vase', 'Ateliers', {
    cuisine: ['Cuisine', t('cuisine'), 'clase de cocina mexicana'], poterie: ['Poterie et peinture', ou(t('poterie'), c('atelier')), 'taller de cerámica pintura'], chocolat: ['Chocolat', t('chocolat'), 'taller de chocolate'], danse: ['Danse', ou((o) => t('danse')(o) && t('atelier')(o), c('danse')), 'clases de baile salsa'] }, 'talleres clases'],
  gratuit: ['velo.1', 'Activités gratuites', {
    plage: ['Plages', (o) => o.type === 'plage' && libre(o), 'playa pública'], parc: ['Parcs et jeux', c('parc', 'jeux'), 'parque'], voir: ['À visiter', (o) => o.type === 'activite' && libre(o) && !t('plage')(o), 'gratis'], vue: ['Points de vue', c('vue'), 'mirador'], lecture: ['Bibliothèques', c('biblio'), 'biblioteca'] }, 'actividades gratis'],
  pluie: ['pluie.1', 'Journées de pluie', {
    jeux: ['Jeux intérieurs', c('jeuxint'), 'juegos infantiles interior'], musee: ['Musées', ou((o) => o.type === 'activite' && o.x.pluie && t('culture')(o), c('musee')), 'museo'], cinema: ['Cinémas', c('cinema'), 'cine'], atelier: ['Ateliers', ou(t('atelier'), c('atelier')), 'talleres'], massage: ['Spas', ou(t('massage'), c('spa')), 'spa masaje'], lecture: ['Bibliothèques', c('biblio'), 'biblioteca'] }, 'actividades bajo techo'],
  moment: ['soleil', 'Un moment de libre', {}, 'actividades'],
  petits: ['balancoire', 'Petits plaisirs', {
    jeux: ['Aires de jeux', c('jeux'), 'parque infantil'], parc: ['Parcs et promenades', ou(t('promenade'), c('parc', 'vue')), 'parque'], douceur: ['Glaces et pâtisseries', c('glace', 'douceur', 'boulangerie'), 'helados pastelería'], artisanat: ['Artisanat et boutiques', ou(c('artisanat'), (o) => o.g === 'acheter'), 'artesanías'],
    cuisine: ['Cours de cuisine', t('cuisine'), 'clase de cocina mexicana'], poterie: ['Poterie et peinture', ou(t('poterie'), c('atelier')), 'taller de cerámica pintura'], chocolat: ['Chocolat', t('chocolat'), 'taller de chocolate'], velo: ['Vélo', ou(t('velo'), c('velo')), 'renta de bicicletas'], danse: ['Cours de danse', ou(t('danse'), c('danse')), 'clases de baile salsa'], ferme: ['Animaux et fermes', ou((o) => t('animaux')(o) && !t('plage', 'nautique')(o), c('ferme')), 'granja animales'] }, 'actividades'],
  agenda: ['fanion', 'Événements', {}],
};
const SOINS = new Set(['toilettes', 'clinique', 'hopital', 'pharmacie', 'police', 'transport', 'essence', 'banque']);
export const filtresDe = (u) => UNIVERS[u]?.[2] ?? {};
// Tout ce qui appartient à un univers, ou à un seul de ses filtres.
export function dans(u, f) {
  const l = filtresDe(u); if (f && l[f]) return u === 'clubs' ? (o) => !!o.x.club && !!l[f][1](o) : l[f][1];
  if (u === 'clubs') return (o) => o.type === 'activite' && o.x.types.includes('beachclub');
  if (u === 'visiter') return (o) => o.type === 'activite' && !service(o.x);
  if (u === 'forme') return ou(...Object.values(l).map((x) => x[1]));
  if (u === 'soir') return ou(t('soiree', 'cafe', 'coucher', 'rooftop'), c('bar', 'nuit', 'jus', 'spectacle'));
  if (u === 'enfants') return ou((o) => o.type === 'activite' && !service(o.x) && o.x.enfant.v !== 'non', (o) => o.x.club?.enfants === 'jeux', c('jeux', 'jeuxint', 'zoo', 'ferme', 'eauparc', 'parctheme'));
  if (u === 'ateliers') return ou(t('atelier'), c('atelier', 'danse'));
  if (u === 'gratuit') return (o) => libre(o) && !SOINS.has(o.c) && (o.type !== 'lieu' || !!o.nom);
  if (u === 'pluie') return ou((o) => o.type === 'activite' && (o.x.pluie || o.x.types.includes('pluie')), t('atelier'), c('jeuxint', 'musee', 'cinema', 'atelier', 'biblio'));
  if (u === 'petits') return ou(t('atelier', 'promenade', 'velo'), c('jeux', 'artisanat', 'douceur', 'glace', 'atelier', 'danse', 'velo', 'ferme'), (o) => o.c === 'parc' && !!o.nom);
  return () => false;
}

/* ---------- Beach clubs ---------- */
const AMB = { famille: 'familiale', calme: 'relaxante', fete: 'festive', luxe: 'luxueuse' };
export const ambianceClub = (k) => k?.amb?.map((x) => AMB[x]).join(' et ') || null;
// Ce qu'un adulte engage, et ce qu'il ne reverra pas en nourriture. En pesos. « usd » convertit les clubs qui affichent en dollars US.
export function miseClub(k, usd) {
  if (!k?.mise) return null; const f = k.dev === 'USD' ? usd : 1; if (!f) return null;
  const mise = k.mise[0] * f, rendu = k.rendu == null ? null : k.rendu === 'tout' ? mise : Math.min(mise, k.rendu * f);
  return { mise, haut: k.mise[1] * f, rendu: mise ? rendu : 0, perdu: mise === 0 ? 0 : rendu == null ? null : mise - rendu };
}
// Rapport qualité-prix sur 100, calculé avec les seuls faits de la fiche. Sans prix connu, aucune note.
export function valeurClub(a, { usd, petit = false } = {}) {
  const k = a.club, m = miseClub(k, usd); if (!m) return null;
  const pour = [], points = (n, mot) => { if (n > 0 && mot) pour.push(mot); return n; };
  let n = 40 * Math.max(0, 1 - m.mise / 2000) + (m.perdu == null ? 6 : 20 * Math.max(0, 1 - m.perdu / 600));
  if (m.mise === 0) pour.push('aucun minimum'); else if (m.perdu === 0) pour.push('tout ce que tu paies se consomme');
  n += points(k.piscine ? 12 : 0, 'piscine'); n += points(4 * (k.inclus?.length ?? 0), k.inclus?.includes('serviette') ? 'serviettes comprises' : '');
  n += petit ? { jeux: 16, oui: 12, non: -40 }[k.enfants] ?? (a.enfant.v === 'oui' ? 10 : 2) : 8; if (petit && k.enfants === 'jeux') pour.push('aire de jeux');
  return { note: Math.max(0, Math.min(100, Math.round(n))), pour };
}
// Pour aujourd'hui : le rapport qualité-prix, puis l'état de la plage la plus proche, si elle est notée.
export function clubsDuJour(clubs, { classement = [], usd, petit, km = () => 0 }) {
  return clubs.map((a) => {
    const v = valeurClub(a, { usd, petit }), p = classement.filter((c) => c.note != null).map((c) => ({ c, d: distanceKm(a, c.plage) })).sort((x, y) => x.d - y.d)[0], mer = p && p.d <= 4 ? p.c : null;
    return { a, valeur: v?.note ?? null, pour: v?.pour ?? [], mer, s: (v?.note ?? 25) * (mer ? 0.6 : 0.9) + (mer ? mer.note * 0.4 : 0) - km(a) * 0.35 };
  }).sort((x, y) => y.s - x.s);
}

/* ---------- Coucher du soleil ---------- */
// Heure du coucher en minutes depuis minuit, heure de Cancún (UTC-5). Formule de la NOAA, juste à deux minutes près ici.
export function coucherSoleil({ lat, lon }, iso, decalage = -5) {
  const j = (Date.parse(`${iso}T12:00:00Z`) - Date.UTC(+iso.slice(0, 4), 0, 1)) / 864e5, g = 2 * Math.PI / 365 * j, r = Math.PI / 180;
  const eq = 229.18 * (0.000075 + 0.001868 * Math.cos(g) - 0.032077 * Math.sin(g) - 0.014615 * Math.cos(2 * g) - 0.040849 * Math.sin(2 * g)), d = 0.006918 - 0.399912 * Math.cos(g) + 0.070257 * Math.sin(g) - 0.006758 * Math.cos(2 * g) + 0.000907 * Math.sin(2 * g);
  const a = Math.acos(Math.cos(90.833 * r) / (Math.cos(lat * r) * Math.cos(d)) - Math.tan(lat * r) * Math.tan(d)) / r;
  return Math.round(720 - 4 * (lon - a) - eq + decalage * 60);
}
