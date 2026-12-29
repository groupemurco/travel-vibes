import { distanceKm, fuseau, regionDe } from '../public/js/geo.js';
import { norm } from '../public/js/assistant.js';
// Plages suivies. Les champs « abri », « enfant » et « services » sont des évaluations
// de l'application, pas des mesures : l'interface l'indique. null = non vérifié.
// abri : 0 = exposée au large, 1 = très abritée. enfant : 0 à 10 pour un tout-petit de 2 ou 3 ans.
const PB_CUN = { v: true, source: 'Pavillon Bleu 2025-2026, Ville de Cancún (la certification exige des sauveteurs)', url: 'https://ruptura360.mx/gobierno/blue-flag-playas-publicas-cancun/', date: '2025-12-27' };
const PB_PDC = { v: true, source: 'Pavillon Bleu 2025-2026, Playa del Carmen', url: 'https://laverdadnoticias.com/ultimas-noticias/mexico/playa-del-carmen-recibe-ocho-distintivos-blue-flag', date: '2025-08-01' };
const PB_ISLA = { v: true, source: 'Pavillon Bleu 2026-2027, Isla Mujeres', url: 'https://ruptura360.mx/gobierno/banderas-blue-flag-isla-mujeres-ondean/', date: '2026-07-01' };
const PB_PM = { v: true, source: 'Pavillon Bleu 2026-2027, Puerto Morelos', url: 'https://puertomorelos.gob.mx/comunicacionsocial/', date: '2026-07-22' };
const EAU_QR = { v: true, source: 'Cofepris, contrôle d’avant Noël 2026, via Quadratin (les 34 plages évaluées de l’État sont conformes)', url: 'https://quintanaroo.quadratin.com.mx/playas-de-quintana-roo-pasan-la-prueba-sanitaria/', date: '2026-12-16' };
const EAU_CAM = { v: true, source: 'Copriscam, contrôle de l’été 2026, via Por Esto!', url: 'https://www.poresto.com/campeche/2026/8/3/certifican-17-playas-campechanas-como-aptas-y-limpias-para-el-verano.html', date: '2026-08-03' };
const EAU_TEL = { v: false, source: 'Cofepris, prélèvements du 23 novembre au 8 décembre 2026, via Maya Comunicación', url: 'https://mayacomunicacion.com.mx/cofepris-identifica-14-playas-no-aptas-para-nadar-en-navidad-2026/', date: '2026-12-18' };
const PB_PRO = { v: true, source: 'Pavillon Bleu 2025-2026, Progreso (la certification exige des sauveteurs)', url: 'https://www.yucatan.com.mx/yucatan/2025/08/07/progreso-reafirma-compromiso-ambiental-con-doble-certificacion-blue-flag.html', date: '2025-08-07' };
const WV = (page) => ({ nom: 'Wikivoyage', url: `https://en.wikivoyage.org/wiki/${page}` });
// Plages citées par leur nom dans le communiqué de décembre 2026.
const CONTROLEES = new Set(['isla-norte', 'punta-esmeralda', 'paamul', 'xcacel', 'cozumel-chenrio', 'mahahual']);
const p = (id, nom, region, lat, lon, abri, enfant, note, o = {}) => ({ id, nom, region, lat, lon, abri, enfant, note, eau: 'mer', cote: 'est', sauveteurs: null, eauQualite: CONTROLEES.has(id) ? EAU_QR : null, acces: null, prix: null, stationnement: null, toilettes: null, restaurants: null, chaises: null, ...o });

export const PLAGES = [
  p('tulum-ruines', 'Plage des ruines (Parque del Jaguar)', 'Tulum', 20.2138, -87.4288, 0.2, 5, 'Très belle, mais marche au soleil depuis l’entrée du parc et mer souvent agitée.', { acces: 'Par le Parque del Jaguar', prix: { mxn: 100, note: 'entrée du parc pour visiteurs étrangers', source: 'The Tulum Times, décret du 20 juillet 2026', url: 'https://tulumtimes.com/tulum-ruins-tickets-parque-del-jaguar-fees', date: '2026-07-20' } }),
  p('playa-paraiso', 'Playa Paraíso', 'Tulum', 20.2041, -87.4335, 0.2, 6, 'Large plage de sable fin. Vagues fréquentes quand le vent souffle de l’est.', { restaurants: true }),
  p('playa-akun', 'Tulum sud', 'Tulum', 20.1661, -87.4512, 0.2, 5, 'Zone hôtelière : l’accès passe souvent par un club de plage.', { restaurants: true, chaises: true }),
  p('caleta-tankah', 'Caleta Tankah', 'Tulum', 20.2317, -87.4181, 0.55, 7, 'Petite baie près d’un cénote, plus calme que la grande plage de Tulum.'),
  p('soliman', 'Bahía Solimán', 'Tulum', 20.2868, -87.3722, 0.75, 7, 'Baie protégée par le récif. Le fond peut être rocheux : prévoir des souliers d’eau.', { approx: true }),
  p('xcacel', 'Xcacel', 'Akumal', 20.3376, -87.3462, 0.25, 5, 'Sanctuaire de tortues marines, plage naturelle avec peu de services.', { restaurants: false, chaises: false }),
  p('akumal', 'Baie d’Akumal', 'Akumal', 20.3936, -87.3162, 0.7, 8, 'Baie abritée et peu profonde. Des tortues s’y nourrissent : garder ses distances.', { restaurants: true }),
  p('xpu-ha', 'Xpu-Há', 'Playa del Carmen', 20.4754, -87.2556, 0.4, 7, 'Longue plage à pente douce, avec clubs de plage.', { restaurants: true }),
  p('paamul', 'Paamul', 'Playa del Carmen', 20.5236, -87.1910, 0.5, 6, 'Petite baie tranquille, fond par endroits rocheux.', { approx: true }),
  p('playacar', 'Playacar', 'Playa del Carmen', 20.6135, -87.0815, 0.35, 7, 'Sable large et entrée progressive, devant les hôtels.'),
  p('punta-esmeralda', 'Punta Esmeralda', 'Playa del Carmen', 20.6483, -87.0505, 0.35, 9, 'Un petit bassin d’eau douce peu profond rejoint la mer : parfait pour patauger.', { sauveteurs: PB_PDC, acces: 'Publique', toilettes: true }),
  p('xcalacoco', 'Xcalacoco', 'Playa del Carmen', 20.6627, -87.0324, 0.35, 6, 'Plage publique au nord de la ville.', { sauveteurs: PB_PDC, acces: 'Publique' }),
  p('maroma', 'Playa Maroma', 'Playa del Carmen', 20.7377, -86.9657, 0.4, 7, 'Sable très fin. Accès terrestre surtout par les hôtels et clubs.'),
  p('puerto-morelos', 'Puerto Morelos, Ventana al Mar', 'Puerto Morelos', 20.8476, -86.8748, 0.8, 9, 'Le récif casse les vagues. Village tranquille et restaurants à deux pas.', { sauveteurs: PB_PM, acces: 'Publique', toilettes: true, restaurants: true }),
  p('cancun-delfines', 'Playa Delfines', 'Cancún', 21.0620, -86.7786, 0.05, 3, 'Superbe vue, mais mer ouverte : vagues et courants forts. Pour le sable plutôt que la baignade.', { sauveteurs: PB_CUN, acces: 'Publique', toilettes: true }),
  p('cancun-langosta', 'Playa Langosta', 'Cancún', 21.1451, -86.7826, 0.85, 9, 'Côté nord de la zone hôtelière, eau calme et peu profonde.', { cote: 'nord', acces: 'Publique', restaurants: true }),
  p('cancun-perlas', 'Playa Las Perlas', 'Cancún', 21.1547, -86.7966, 0.85, 9, 'Petite plage calme, avec jeux pour enfants à proximité.', { cote: 'nord', acces: 'Publique' }),
  p('cancun-tortugas', 'Playa Tortugas', 'Cancún', 21.1397, -86.7688, 0.75, 7, 'Eau calme, mais plage animée près du quai des traversiers.', { cote: 'nord', acces: 'Publique', restaurants: true }),
  p('isla-norte', 'Playa Norte', 'Isla Mujeres', 21.2606, -86.7510, 0.92, 10, 'Eau très peu profonde sur une grande distance : l’une des meilleures avec un tout-petit.', { cote: 'nord', sauveteurs: PB_ISLA, acces: 'Publique', restaurants: true, chaises: true }),
  p('cozumel-palancar', 'Playa Palancar', 'Cozumel', 20.3620, -87.0246, 0.85, 8, 'Côte ouest abritée du vent dominant, eau claire.', { cote: 'ouest', restaurants: true, chaises: true }),
  p('cozumel-sanfrancisco', 'Playa San Francisco', 'Cozumel', 20.4020, -87.0177, 0.85, 8, 'Sable et eau calme sur la côte ouest.', { cote: 'ouest', restaurants: true, chaises: true }),
  p('cozumel-puntasur', 'Punta Sur', 'Cozumel', 20.2985, -87.0070, 0.6, 7, 'Dans le parc écologique, à combiner avec le phare et les crocodiles.', { cote: 'sud' }),
  p('cozumel-sanmartin', 'Playa San Martín', 'Cozumel', 20.3719, -86.8826, 0.05, 2, 'Côte est sauvage : belle à voir, dangereuse pour se baigner.'),
  p('cozumel-chenrio', 'Chen Río', 'Cozumel', 20.3829, -86.8753, 0.5, 6, 'Rare anse abritée de la côte est. Rester derrière les rochers : la mer est forte au large.'),
  p('holbox-centre', 'Plage de Holbox', 'Holbox', 21.5255, -87.3790, 0.85, 9, 'Très peu profonde sur une longue distance. Rues de sable : la poussette roule mal.', { cote: 'nord', restaurants: true, acces: 'Publique' }),
  p('holbox-cocos', 'Punta Cocos', 'Holbox', 21.5098, -87.3947, 0.85, 8, 'Calme et peu profonde, belle au coucher du soleil.', { cote: 'nord', acces: 'Publique' }),
  p('bacalar-lagune', 'Lagune de Bacalar, Balneario Municipal', 'Bacalar', 18.6724, -88.3901, 1, 9, 'Baignade publique gratuite dans une lagune d’eau douce sans vagues ni sargasses, de 6 h à 18 h. Long quai, palapas pour l’ombre et bassin pour les enfants. Rien à manger sur place. Le bout du quai donne sur une eau profonde.', { eau: 'lagune', acces: 'Publique et gratuite', sources: [{ nom: 'Conoce Bacalar', url: 'https://conocebacalar.com/balnearios-en-bacalar/' }] }),
  // Costa Maya
  p('mahahual', 'Plage du malecón de Mahahual', 'Mahahual', 18.7176, -87.7065, 0.8, 8, 'Promenade piétonne d’un côté, eau calme de l’autre : le récif arrête les vagues. Cafés et restaurants tout du long. Plus animé quand un paquebot est à quai, et souvent touché par les sargasses au printemps et en été.', { acces: 'Publique', restaurants: true, sources: [WV('Mahahual')] }),
  p('mahahual-sud', 'Anses au sud de Mahahual', 'Mahahual', 18.68, -87.722, 0.75, 6, 'À environ 4 km du village par la route côtière : petites baies presque vides et quelques hôtels écologiques. Peu de services, apporter l’ombre et l’eau.', { approx: true, rang: ['tresor', 'Plages décrites comme calmes et loin de la foule par Wikivoyage'], sources: [WV('Mahahual')] }),
  p('xcalak', 'Plage de Xcalak', 'Mahahual', 18.2707, -87.8351, 0.75, 6, 'Village de pêcheurs au bout de la route, eau calme derrière le récif. Peu de services et longue route : à prévoir avec une nuit sur place.', { rang: ['tresor', 'Bout du monde peu fréquenté, récif « presque pour soi » selon Wikivoyage'], sources: [WV('Xcalak')] }),
  p('punta-allen', 'Punta Allen', 'Tulum', 19.8007, -87.4754, 0.5, 3, 'Au bout de la réserve de Sian Ka’an. La route n’est pas pavée et les nids-de-poule sont nombreux : déconseillé en auto avec une jeune enfant, surtout après la pluie.', { sources: [WV('Punta_Allen')] }),
  // Côte du Yucatán : eau peu profonde du golfe, vent du nord possible de décembre à mars.
  p('el-cuyo', 'Plage d’El Cuyo', 'El Cuyo', 21.5178, -87.6765, 0.4, 8, 'Longue plage blanche dont l’eau reste peu profonde sur une centaine de mètres. Village tranquille, vent fréquent apprécié des amateurs de kitesurf.', { approx: true, cote: 'nord', acces: 'Publique', rang: ['tresor', 'Village balnéaire loin des foules selon Wikivoyage'], sources: [WV('El_Cuyo')] }),
  p('progreso', 'Malecón de Progreso', 'Progreso', 21.2871, -89.6675, 0.4, 8, 'La plage de Mérida : promenade, restaurants et eau peu profonde. Très fréquentée la fin de semaine et les jours de paquebot.', { cote: 'nord', acces: 'Publique', restaurants: true, sauveteurs: PB_PRO, sources: [WV('Progreso')] }),
  p('chicxulub', 'Chicxulub Puerto', 'Progreso', 21.2948, -89.6068, 0.4, 7, 'Plage de village à l’est de Progreso, ambiance familiale selon la presse régionale.', { approx: true, cote: 'nord', acces: 'Publique', sources: [{ nom: 'POSTA Yucatán', url: 'https://www.posta.com.mx/yucatan/7-playas-perfectas-para-gozar-de-unas-vacaciones-en-la-riviera-yucateca/vl2071973' }] }),
  p('chuburna', 'Chuburná Puerto', 'Progreso', 21.2555, -89.8158, 0.4, 7, 'Village de pêcheurs, eau peu profonde et vent constant.', { approx: true, cote: 'nord', acces: 'Publique', sources: [{ nom: 'POSTA Yucatán', url: 'https://www.posta.com.mx/yucatan/7-playas-perfectas-para-gozar-de-unas-vacaciones-en-la-riviera-yucateca/vl2071973' }] }),
  p('telchac', 'Telchac Puerto', 'Progreso', 21.3441, -89.2640, 0.4, 6, 'Petit port de la côte yucatèque. Regarde la qualité de l’eau dans cette fiche avant de te baigner.', { approx: true, cote: 'nord', acces: 'Publique', eauQualite: EAU_TEL }),
  p('sisal', 'Plage de Sisal', 'Sisal', 21.1674, -90.0336, 0.4, 7, 'Des kilomètres de sable souvent déserts, à moins de deux heures de Mérida.', { cote: 'nord', acces: 'Publique', restaurants: true, rang: ['tresor', 'Longue plage déserte et tranquille selon Wikivoyage'], sources: [WV('Sisal')] }),
  p('celestun', 'Plage de Celestún', 'Celestún', 20.8600, -90.4025, 0.6, 7, 'Large plage rarement bondée, à combiner avec les flamants roses de la réserve.', { approx: true, cote: 'ouest', acces: 'Publique', rang: ['tresor', 'Plage « rarement bondée » selon Wikivoyage'], sources: [WV('Celestún')] }),
  // Campeche : golfe du Mexique, hors de la zone suivie pour les sargasses.
  p('campeche-bonita', 'Playa Bonita', 'Campeche', 19.7937, -90.6222, 0.6, 7, 'La plage familiale de la ville de Campeche.', { cote: 'ouest', acces: 'Publique', eauQualite: EAU_CAM, sauveteurs: { v: true, source: 'OpenStreetMap', url: 'https://www.openstreetmap.org/#map=17/19.7937/-90.6222', date: '2026-12-26' } }),
  p('payucan', 'Playa Payucán', 'Campeche', 19.6600, -90.7045, 0.55, 7, 'Sable clair au sud de Seybaplaya, plus nature que Playa Bonita.', { cote: 'ouest', acces: 'Publique', eauQualite: EAU_CAM }),
  p('punta-xen', 'Punta Xen', 'Champotón', 19.1806, -90.9033, 0.45, 7, 'Sable blanc, vagues douces et très peu de services. Plage de ponte des tortues marines : ne pas déranger les nids. Faire le plein à Champotón.', { cote: 'ouest', acces: 'Publique', eauQualite: EAU_CAM, rang: ['tresor', 'Prix « Meilleure plage à découvrir » 2026 (Lo Mejor de México)'], sources: [{ nom: 'Por Esto!', url: 'https://www.poresto.com/campeche/2026/5/4/donde-queda-punta-xen-asi-puedes-llegar-a-la-playa-de-campeche-reconocida-en-lo-mejor-de-mexico-2026.html' }] }),
  p('isla-aguada', 'Playa Vaeza', 'Isla Aguada', 18.7979, -91.4899, 0.55, 7, 'Eau calme, quelques vendeurs et cabanes à louer. Peu fréquentée.', { cote: 'nord', acces: 'Publique', eauQualite: EAU_CAM, rang: ['tresor', 'Plage calme et peu fréquentée selon Wikivoyage'], sources: [WV('Isla_Aguada')] }),
  p('carmen-manigua', 'Playa Manigua', 'Ciudad del Carmen', 18.6290, -91.8197, 0.85, 6, 'Côté lagune de Términos : eau très calme, près de la ville.', { cote: 'sud', acces: 'Publique', eauQualite: EAU_CAM }),
];

// Plages nommées sur OpenStreetMap mais pas encore évaluées. L'application les montre sans inventer leur profondeur ni leur abri.
const PAS_UNE_PLAGE = /hotel|resort|club|laguna|parque|sanchos|dos mulas|reef|arrecife|taco|riviera maya|\bmia$/i;
const coeur = (s) => norm(s).replace(/\b(playas?|plage|de|del|la|el|los|las)\b/g, '').replace(/[^a-z0-9]/g, '');
export function plagesAuto(lieux) {
  const l = [];
  for (const x of lieux) {
    const c = { lat: x.y, lon: x.x }, region = regionDe(c);
    if (x.c !== 'plage' || PAS_UNE_PLAGE.test(x.n) || !region) continue;
    if ([...PLAGES, ...l].some((o) => distanceKm(o, c) < (coeur(o.nom) && coeur(o.nom) === coeur(x.n) ? 6 : 0.35))) continue;
    const caraibes = fuseau(c) === 'America/Cancun';
    const cote = region === 'Cozumel' ? (x.x < -86.94 ? 'ouest' : 'est') : region === 'Holbox' ? 'nord' : caraibes ? 'est' : x.y > 20.95 ? 'nord' : 'ouest';
    l.push({ ...p(`osm-${x.i}`, x.n, region, x.y, x.x, null, null, 'Plage trouvée automatiquement sur OpenStreetMap. Le guide n’a pas encore évalué sa profondeur, son abri ni ses accès.', { cote }), auto: true, vu: x.d ?? null });
  }
  return l;
}
