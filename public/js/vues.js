import { SOUCIS } from './signaler.js';
import { MODES, economie, modePhotos, reseauConnu } from './reseau.js';
import { nbPhotos } from './mesphotos.js';
import { photosDe } from './decision.js';
import { DESTINATION } from './destination.js';
import { D, previsionDe, isoJour } from './donnees.js';
import { departPour, E, position, region, idRegion, tous, trouver, passe, distance, classement, qualite, jugement, ouvertMaintenant, nbFiltres, mxnVersCad, coutFamille, contexte, TYPES, RANGS, rangDe, notePerso, RAPIDES as ECLAIR, recents, reperees, sortiesReperees } from './etat.js';
import { h, icone, puce, nb, quand, jourLong, jourCourt, ciel, ext, capital } from './ui.js';
import { ETATS, REGIONS, distanceKm, fmtKm, fmtMin, trajet } from './geo.js';
import { detour } from './score.js';
import { norm, suggerer } from './assistant.js';
import { dansLeTemps } from './envies.js';
import { atouts, besoins, comble, puceBesoins } from './enfants.js';
import { local } from './heures.js';
import { GROUPES } from './carte.js';
import { reglages } from './google.js';
import { bilanDepenses, POSTES } from './depenses.js';
import { emplacement } from './emplacement.js';
import { bilan, etatSource, NOMS } from './fraicheur.js';
import { EPICERIE, FRUITS, LIVRAISON, TRANSPORT, PHRASES, FAMILLE, LISTE_BASE } from './pratique.js';
import { APPAREIL } from './appareil.js';
import { carteRubrique, fichier, ouverture } from './images.js';
import { profil, toutPetit } from './profil.js';
import { age, prochainPassage, etat, ligne, lignePlage, liste, rail, temps, tuile, vignette } from './listes.js';
import { alertes, idees, PORTES, resumeProfil } from './accueil.js';
import { clubsDuJour, coucherSoleil, dans, filtresDe, genre, service, UNIVERS } from './genres.js';
import { chercherEvenements, deRegion, evenementDe, listeEvenements, reglagesAgenda, vueAgenda } from './agenda.js';
import { versMaps } from './decouvrir.js';
import { AMBIANCES, BUDGETS, parPlat, PLATS, repasAdulte, valeurTable } from './tables.js';
import { parMxn, synthese } from './decision.js';
import { platPrefere, pourRepas, prochainRepas } from './humeurs.js';
import { heureDe } from './concierge.js';
import { classer, LISTES, QUARTIERS } from './palmares.js';

// Un prix de plus de 30 jours ne veut plus rien dire : l'activité est retirée.
const aReserver = () => (D.reservables?.liste ?? []).filter((o) => Date.now() - Date.parse(o.vu) < 30 * 864e5);
export const segments = () => h`<button class="retour" data-a="aller" data-v="${E.depuis ?? 'explorer'}">${icone('fleche')}${E.depuis === 'accueil' ? 'Accueil' : 'Explorer'}</button>`;
// La porte d'entrée : tout ce que le guide couvre, en photos. Une rubrique s'ouvre d'un toucher, et son bouton ramène ici.
// Les idées qui se décident en une minute, avant les grandes rubriques.
const RAPIDES = [['balancoire', 'Avec les enfants', 'activites|u:enfants'], ['club', 'Beach clubs', 'activites|u:clubs'], ['fanion.1', 'Événements', 'activites|u:agenda;evq:'], ['cocktail', 'Bons plans', 'activites|u:agenda;evq:plans'], ['partage', 'Chercher un plat', 'restos|plat:'], ['vase', 'Ateliers', 'activites|u:ateliers'], ['velo.1', 'Activités gratuites', 'activites|u:gratuit'], ['pluie.1', 'Jours de pluie', 'activites|u:pluie']];
const TEMPS = [[60, 'Une heure'], [120, 'Deux heures'], [240, 'Une demi-journée'], [480, 'La journée']];
const ENTREES = [['plage', 'Plages du jour', 'plages|', , true], ...PORTES.filter(([, n]) => n !== 'Beach clubs'), ['paleta', 'Petits plaisirs', 'activites|u:petits'], ['van.1', 'En chemin', '', 'cheminOu'], ['c-kiosco-de-colores-en-coyoac-n', 'Nouveaux lieux', 'decouvrir|']];
export function explorer() {
  const pos = position();
  return h`<div class="bloc"><h1>Découvre le Mexique autrement</h1></div>
  <section class="bloc serre"><h2>Tu as combien de temps\u00a0?</h2><div class="puces" role="group" aria-label="Temps libre">${TEMPS.map(([m, n]) => puce('raccourci', `activites|u:moment;tps:${m}`, n))}</div></section>
  <section class="bloc"><h2>Idées rapides</h2><div class="cartes mosaique" role="group" aria-label="Idées rapides">${RAPIDES.map(([d, n, v]) => carteRubrique(d, n, 'raccourci', v))}</div></section>
  <section class="bloc"><h2>Tout le guide</h2><div class="cartes mosaique" role="group" aria-label="Rubriques">${[...ENTREES, ...(aReserver().length ? [['bateau.1', 'À réserver', 'reservables|']] : []), ['feuille', `Tout voir autour de ${pos.nom}`, 'destination|', , true]].map(([d, n, v, a, p]) => carteRubrique(d, n, a ?? 'raccourci', v, null, p))}</div></section>`;
}
const selRegion = (k) => h`<label class="champ">Région<select data-c="f" data-k="${k}"><option value="">Près de moi</option><option value="*" ${E.f[k] === '*' ? h`selected` : ''}>Toute la péninsule</option>${optRegions(E.f[k])}</select></label>`;
export const optRegions = (v) => ETATS.map((e) => h`<optgroup label="${e}">${REGIONS.filter((r) => r.etat === e).map((r) => h`<option ${v === r.nom ? h`selected` : ''}>${r.nom}</option>`)}</optgroup>`);
const RAYONS = [10, 25, 50, 100];
const rayons = () => h`<div class="puces" role="group" aria-label="Rayon">${RAYONS.map((r) => puce('rayon', r, `${r} km`, E.rayon === r))}</div>`;
// Rayon à vol d'oiseau : il traverse aussi vers les îles, où le traversier est signalé.
const dansRayon = (o, km = E.rayon) => distanceKm(position(), o) <= km;
const parRegion = (l, k, max = 90) => { const v = E.f[k]; if (v === '*') return l; if (v) return l.filter((o) => o.region === v); const p = l.filter((o) => { const t = distance(o); return !t.traversier && t.auto <= max; }); return p.length ? p : l; };
const selRang = () => h`<label class="champ">Genre<select data-c="f" data-k="rang"><option value="">Tous</option>${Object.entries({ incontournable: 'Incontournables', populaire: 'Populaires', tresor: 'Trésors cachés' }).map(([v, t]) => h`<option value="${v}" ${E.f.rang === v ? h`selected` : ''}>${t}</option>`)}</select></label>`;
// Une seule rangée de réglages : la première puce dit ce qui est actif et ouvre le reste, les autres filtrent d'un toucher.
const ouvreur = (k, plus) => h`<button class="puce ouvreur" data-a="regler" data-v="affiner:${E.f.affiner ? '' : 1}" aria-expanded="${E.f.affiner ? 'true' : 'false'}">${icone('filtre')}${E.f[k] === '*' ? 'Toute la péninsule' : E.f[k] || 'Près de moi'}${E.f.rang ? `, ${RANGS[E.f.rang].toLowerCase()}` : ''}${plus ? `, ${plus}` : ''}</button>`;
const panneau = (contenu) => (E.f.affiner ? h`<div class="affiner">${contenu}</div>` : '');
const affiner = ([k], contenu, plus, sauf = []) => h`${eclair(sauf, ouvreur(k, plus))}${panneau(contenu)}`;
// Les enfants décident de ce qui est masqué au départ. Sans réponse, le guide suppose un tout-petit.
const petit = () => toutPetit() || !profil().pret;
const attenteLieux = () => (D.complet ? '' : h`<p class="petit" role="status">Chargement des commerces et des découvertes…</p>`);
const boutonFiltres = (sauf = []) => { const n = nbFiltres(sauf); return puce('filtres', '', n ? `Filtres (${n})` : 'Filtres', n > 0); };
// Un toucher, sans ouvrir de feuille. Les mêmes choix suivent d'une page à l'autre et sur la carte.
const SANS_REPAS = ['gratuit'], SANS_COMMERCE = ['gratuit', 'enfants', 'detour', 'tresor'], SANS_PLAGE = ['ouvert'];
const eclair = (sauf = [], avant = '') => h`<div class="puces eclair" role="group" aria-label="Filtres rapides">${avant}${Object.entries(ECLAIR).filter(([k]) => !sauf.includes(k)).map(([k, [n]]) => puce('rapide', k, n, !!E.filtres[k]))}</div>`;
const rien = (t, sauf = []) => h`<p class="vide">${t}</p>${nbFiltres(sauf) ? h`<button class="btn doux large" data-a="sansfiltre">Effacer les filtres</button>` : ''}`;

// Un titre se lit en français. L'article s'ouvre traduit par Google quand son adresse directe est connue.
const nouvelle = (a) => { const fr = a.fr ?? E.titres?.[a.titre], tr = a.direct && `https://translate.google.com/translate?sl=es&tl=fr&u=${encodeURIComponent(a.url)}`, media = a.media ?? ''; return h`<li><a class="tel" href="${tr || a.url}" target="_blank" rel="noopener noreferrer"><span><span ${fr ? '' : h`lang="es"`}>${fr ?? a.titre}</span><span class="mini">${media}, ${quand(a.date)}. ${tr ? 'S’ouvre en français' : 'Article en espagnol'}${fr ? '' : ', titre pas encore traduit'}</span></span></a></li>`; };
export function plages() {
  const j = E.jour, l = classement(j).map((c) => ({ c, o: trouver('plage', c.plage.id) })).filter(({ o }) => passe(o, SANS_PLAGE));
  const r = E.f.rp, v = l.filter(({ o }) => (r === '*' ? true : r ? o.region === r : dansRayon(o)));
  const loin = v.length || r ? [] : l.map((x) => ({ ...x, km: distanceKm(position(), x.o) })).sort((a, b) => a.km - b.km).slice(0, 3);
  return h`<div class="bloc">${segments('plages')}<h1>Plages du jour</h1><p class="petit">Note sur 100, recalculée à chaque ouverture. Prévisions reçues ${age(D.meteo?.recu)}.</p></div>
  <div class="bloc pile"><div class="puces" role="group" aria-label="Jour">${[0, 1, 2, 3, 4, 5, 6].map((n) => puce('jour', n, ['Aujourd’hui', 'Demain'][n] ?? jourCourt(isoJour(n)), n === j))}</div>${affiner(['rp'], h`${selRegion('rp')}${r ? '' : h`<div><p class="petit" style="margin-bottom:.375rem">Rayon autour de ${position().nom}, à vol d’oiseau</p>${rayons()}</div>`}${boutonFiltres(SANS_PLAGE)}`, r ? '' : `${E.rayon} km`, SANS_PLAGE)}
  <div><h2 class="cache">Résultats</h2>${v.length ? v.map((x, i) => lignePlage(x.c, j, i)) : loin.length ? h`<p class="petit" style="margin-bottom:.75rem">Aucune plage à moins de ${E.rayon} km. Les plus proches :</p>${loin.map((x) => lignePlage(x.c, j))}` : rien('Aucune plage ne correspond. Retire un filtre ou change de région.', SANS_PLAGE)}</div>
  ${v.some((x) => x.c.plage.auto) ? h`<p class="mini">« Pas encore évaluée » : plage trouvée automatiquement. Sa note ne tient pas compte de l’abri ni de la profondeur.</p>` : ''}
  ${j > 2 ? h`<p class="alerte">Au-delà de trois jours, les sargasses ne sont pas prévisibles : elles sont retirées de la note.</p>` : ''}</div>
  <section class="bloc pile"><h2>Sargasses, à la source</h2><p class="petit">L’estimation satellite voit les algues au large, pas celles déjà sur le sable. Image ${D.sargasses ? `du ${quand(D.sargasses.image)}` : 'non disponible'}. Quand tu arrives sur une plage, note ce que tu vois dans sa fiche : ton observation passe avant tout le reste pendant 24 heures.</p>
    ${D.nouvelles?.articles?.length ? h`<div><h3>Dans la presse locale</h3><p class="mini">Titres traduits automatiquement, relevés ${age(D.nouvelles.maj)}.</p><ul class="liste presse">${D.nouvelles.articles.slice(0, 6).map(nouvelle)}</ul></div>` : ''}
    <div class="rangee">${ext('https://howisthesargassum.com/', 'Carte participative')}${ext(D.sargasses?.url ?? 'https://cwcgom.aoml.noaa.gov/erddap/', 'Données satellites')}</div></section>`;
}
// Une seule page pour toutes les envies : l'univers se choisit dans Explorer, des puces précisent.
const univers = () => (UNIVERS[E.f.u] ? E.f.u : 'visiter');
const PHRASES_U = { enfants: 'Le plus proche et le plus facile d’abord.', ateliers: 'Réserve : les places sont peu nombreuses.', pluie: 'À l’abri. Le plus simple et le plus proche d’abord.' };
// Au coucher du soleil, l'heure compte plus que la liste.
function phraseSoleil() {
  const pos = position(), n = local(new Date(), DESTINATION.fuseau), s = coucherSoleil(pos, n.iso), passe = n.min > s - 5, x = passe ? coucherSoleil(pos, isoJour(1)) : s;
  const heure = (m) => heureDe(m).replaceAll(' ', '\u00a0');
  return `${passe ? 'Demain' : 'Aujourd’hui'}, le soleil se couche vers ${heure(x)}. ${passe || n.min < x - 60 ? `Arrive vers ${heure(Math.round((x - 45) / 5) * 5)}.` : 'Pars maintenant.'}`;
}
const TITRES_U = { clubs: 'Beach clubs', soir: 'Apéros et soirées', forme: 'Bien-être et sport', petits: 'Petits plaisirs', agenda: 'Événements', enfants: 'Avec les enfants', ateliers: 'Ateliers', gratuit: 'Activités gratuites', pluie: 'Jours de pluie' };
// Un trou dans l'horaire : ce qui tient, route comprise, à partir de maintenant.
function moment() {
  const tps = TEMPS.some(([m]) => m === +E.f.tps) ? +E.f.tps : 120, ctx = contexte(), { top, nuit, pluie, chaud } = dansLeTemps({ ...ctx, suggerer: (o) => suggerer(ctx, o) }, { pos: ctx.pos, temps: tps, petit: petit(), n: 12 });
  const now = ctx.heure * 60 + (ctx.minute % 60), min = (e) => +e.heure.slice(0, 2) * 60 + +e.heure.slice(3), evts = chercherEvenements({ pos: ctx.pos, jour: 0 }).filter((e) => (!e.heure || (min(e) >= now - 30 && min(e) <= now + tps)) && !(petit() && !e.famille)).slice(0, 3);
  const plus = (x) => h`<p class="duree">Prévois ${fmtMin(Math.max(5, Math.round((x.place + 2 * Math.min(x.t.auto, x.t.pied)) / 5) * 5))} en tout</p>`;
  return h`<div class="bloc">${segments('activites')}<h1>Un moment de libre</h1><p class="petit">Autour de ${ctx.pos.nom}, route aller et retour comprise. ${nuit ? 'Il fait noir ou presque : ce qui se visite de jour est écarté.' : pluie ? 'La pluie est probable : ce qui est dehors est écarté.' : chaud ? 'C’est l’heure chaude : l’ombre et la fraîcheur passent d’abord.' : ''}</p></div>
  <div class="bloc pile"><div class="puces" role="group" aria-label="Temps libre">${TEMPS.map(([m, n]) => puce('regler', `tps:${m}`, n, m === tps))}</div>
  ${evts.length ? h`<section><h2>Ça se passe bientôt</h2>${listeEvenements(evts)}</section>` : ''}<h2 class="${evts.length ? '' : 'cache'}">${evts.length ? 'Ou bien' : 'Résultats'}</h2>${top.length ? h`<ul class="liste">${top.map((x) => ligne(x.o, plus(x), true))}</ul>` : h`<p class="vide">Rien ne tient dans ce temps près d’ici à cette heure. Ajoute du temps, ou change de point de départ en haut de l’écran.</p>`}</div>
  ${attenteLieux()}<div class="bloc">${versMaps(petit() ? 'actividades para niños' : 'actividades', 'Autres idées')}</div>`;
}
// Le plus proche d'abord, sans que dix parcs voisins cachent le reste.
const varier = (l, max) => { const n = {}; return l.filter((o) => (n[o.c ?? o.type] = (n[o.c ?? o.type] ?? 0) + 1) <= max); };
function parUnivers(u) {
  const f = filtresDe(u)[E.f.fu] ? E.f.fu : '', tout = E.f.tousAges ?? !petit(), haut = h`<div class="bloc">${segments('activites')}${u === 'agenda' ? ouverture(E.f.evq === 'plans' ? 'cocktail' : 'fanion.1', E.f.evq === 'plans' ? 'Bons plans' : TITRES_U[u]) : h`<h1>${u === 'soir' && f === 'coucher' ? 'Coucher du soleil' : TITRES_U[u]}</h1>`}${u === 'soir' && f === 'coucher' ? h`<p>${phraseSoleil()}</p>` : PHRASES_U[u] ? h`<p class="petit">${PHRASES_U[u]}</p>` : ''}</div>`;
  if (u === 'moment') return moment();
  if (u === 'agenda') return h`${haut}<div class="bloc pile">${vueAgenda(nouvelle, ouvreur('ra', E.f.evq === 'plans' ? '' : E.f.evt), panneau(h`${selRegion('ra')}${E.f.evq === 'plans' ? '' : reglagesAgenda()}`))}</div>`;
  const sansU = { gratuit: ['gratuit'], enfants: ['enfants'] }[u] ?? [], test = dans(u, f), reg = E.f.ra, tri = (a, b) => distance(a).km - distance(b).km, kid = ['enfants', 'gratuit', 'pluie', 'ateliers'].includes(u), l0 = [...tous().values()].filter((o) => test(o) && passe(o, sansU) && !(u === 'pluie' && synthese(o)?.v === 'non') && (!kid || comble(o)) && !(kid && !tout && o.x.enfant?.v === 'non')), fiche = (o) => o.type === 'activite' || o.type === 'plage';
  const masques = u === 'clubs' && !tout ? l0.filter((o) => o.x.enfant?.v === 'non').length : 0, note = {};
  // Avec des petits, le plus simple d'abord : proche, facile, puis pas cher. Ce que le guide déconseille passe à la fin.
  const poids = (o) => distance(o).km + (petit() && o.x.enfant?.v === 'prudence' ? 40 : 0) + (['enfants', 'pluie'].includes(u) && o.type === 'activite' ? Math.min(40, (mxnVersCad(coutFamille(o.x)) ?? 0) / 5) : 0) + (synthese(o)?.v === 'non' ? 300 : 0);
  let l = parRegion(l0.filter((o) => fiche(o) && !(masques && o.x.enfant.v === 'non')), 'ra').sort((a, b) => (u === 'soir' && !f ? (genre(a.x) === 'cafe') - (genre(b.x) === 'cafe') : 0) || (kid ? poids(a) - poids(b) : tri(a, b)));
  if (u === 'clubs') { const parId = new Map(l.map((o) => [o.id, o])); l = clubsDuJour(l.map((o) => o.x), { classement: classement(0), usd: D.taux?.mxnParUsd, petit: petit(), km: (a) => distance(parId.get(a.id)).km }).map((c) => { note[c.a.id] = c; return parId.get(c.a.id); }); }
  const osm0 = varier(parRegion(l0.filter((o) => !fiche(o) && !distance(o).traversier && (reg || distance(o).km <= 40)), 'ra').sort(tri), f ? 90 : E.f.plus ? 25 : 5), osm = osm0.slice(0, E.f.plus ? 80 : 15), gratuits = u === 'gratuit' && !f ? chercherEvenements({ pos: position(), region: reg && reg !== '*' ? reg : null, jours: 7 }).filter((e) => /ratuit/.test(e.prix ?? '')).slice(0, 4) : [], mots = (f && filtresDe(u)[f][2]) || UNIVERS[u][3];
  const plus = (o) => { const c = note[o.id]; return c ? (c.mer ? h`<p class="petit">Plage voisine notée ${c.mer.note} sur 100 aujourd’hui.</p>` : '') : kid ? atouts(o) : ''; };
  return h`${haut}<div class="bloc pile"><div class="puces" role="group" aria-label="Préciser">${Object.entries(filtresDe(u)).map(([k, [n]]) => puce('f', `fu:${k}`, n, f === k))}</div>
  ${gratuits.length ? h`<section><h2>Gratuit cette semaine</h2>${listeEvenements(gratuits)}</section>` : ''}${affiner(['ra'], h`${selRegion('ra')}${kid ? puceBesoins() : ''}${u === 'clubs' ? h`<label class="coche"><input type="checkbox" data-c="f" data-k="tousAges" ${tout ? h`checked` : ''}><span>Montrer aussi ceux réservés aux adultes</span></label>` : ''}${boutonFiltres(sansU)}`, [kid && besoins().length && `${besoins().length} besoin${besoins().length > 1 ? 's' : ''}`, nbFiltres(sansU) && `${nbFiltres(sansU)} filtre${nbFiltres(sansU) > 1 ? 's' : ''}`].filter(Boolean).join(', '), sansU)}
  ${kid && besoins().length ? h`<p class="petit">Un lieu dont le renseignement n’est pas vérifié est masqué.</p>` : ''}<h2 class="cache">Résultats</h2>${l.length > 1 && u === 'clubs' ? h`<button class="btn doux large" data-a="clubs" data-v="${l.map((o) => o.cle).join('|')}#prix">Comparer les prix</button>` : ''}
  ${l.length ? h`<ul class="liste">${l.map((o) => ligne(o, plus(o)))}</ul>` : rien(`Aucune adresse vérifiée ne correspond${reg ? ' dans cette région' : ' près d’ici'}.${osm.length ? ' Voici ce que la carte libre connaît.' : ''}`, sansU)}${masques ? h`<p class="petit">${masques} club${masques > 1 ? 's réservés' : ' réservé'} aux adultes masqué${masques > 1 ? 's' : ''}.</p>` : ''}</div>
  ${attenteLieux()}${osm.length ? h`<section class="bloc"><h2>Aussi sur la carte</h2><p class="petit">Tirés de cartes et de guides libres, du plus proche au plus loin. Aucun avis vérifié : confirme avant d’y aller.</p>${kid ? h`<ul class="liste">${osm.map((o) => ligne(o, '', true))}</ul>` : liste(osm, '')}${!E.f.plus && osm.length === 15 ? h`<button class="btn doux large" data-a="regler" data-v="plus:1">En montrer plus</button>` : ''}</section>` : ''}
  <div class="bloc">${versMaps(mots, f ? filtresDe(u)[f][0] : TITRES_U[u])}</div>`;
}
export function activites() {
  if (univers() !== 'visiter') return parUnivers(univers());
  const t = E.f.type ?? '', tout = E.f.tousAges ?? !petit();
  let l = [...tous().values()].filter((o) => o.type === 'activite' && !service(o.x) && passe(o) && (!t || (t === 'pluie' ? o.x.pluie || o.x.types.includes('pluie') : o.x.types.includes(t))) && (tout || o.x.enfant.v !== 'non'));
  const rg = E.f.rang ?? '', okR = (o) => !rg || rangDe(o)?.e === rg;
  l = parRegion(l.filter(okR), 'ra').sort((a, b) => distance(a).km - distance(b).km);
  const TD = { cenote: /c[eé]note/i, ruines: /arch|maya site|ruin/i, animaux: /wildlife|zoo|monkey|animal|flamingo/i, culture: /mus[eé]|church|[eé]glise|convent|monast/i, plage: /beach|playa/i, nautique: /snorkel|dive|boat|kayak|kite/i };
  const CARTE = { animaux: ['zoo', 'ferme'], culture: ['musee'], pluie: ['musee', 'jeuxint', 'cinema'], nautique: ['nautique'], cenote: ['cenote'], parcaqua: ['eauparc', 'parctheme'], parc: ['parctheme', 'eauparc'] }, dites = new Set(l.map((o) => norm(o.nom)));
  const surCarte = CARTE[t] && !E.f.ra ? [...tous().values()].filter((o) => o.type === 'lieu' && CARTE[t].includes(o.c) && !distance(o).traversier && distance(o).km <= 60 && !dites.has(norm(o.nom))).sort((a, b) => distance(a).km - distance(b).km).slice(0, 10) : [];
  const ordre = { incontournable: 0, tresor: 1, populaire: 2 };
  const dec = t && !TD[t] ? [] : parRegion([...tous().values()].filter((o) => o.type === 'decouverte' && ['voir', 'faire'].includes(o.g) && passe(o) && okR(o) && (!t || TD[t].test(`${o.x.cat ?? ''} ${o.nom} ${o.x.d ?? ''}`))), 'ra').sort((a, b) => (ordre[a.x.e] ?? 3) - (ordre[b.x.e] ?? 3) || distance(a).km - distance(b).km).slice(0, 25);
  return h`<div class="bloc">${segments('activites')}<h1>Activités</h1><p class="petit">${l.length} sorties vérifiées, la plus proche d’abord.</p></div>
  <div class="bloc pile"><div class="puces" role="group" aria-label="Type">${Object.entries(TYPES).map(([v, n]) => puce('f', `type:${v}`, n, t === v))}</div>
  ${affiner(['ra'], h`<div class="deux">${selRegion('ra')}${selRang()}</div><label class="coche"><input type="checkbox" data-c="f" data-k="tousAges" ${tout ? h`checked` : ''}><span>Montrer aussi celles déconseillées à un tout-petit</span></label>${boutonFiltres()}`, [t && TYPES[t].toLowerCase(), nbFiltres() && `${nbFiltres()} filtre${nbFiltres() > 1 ? 's' : ''}`].filter(Boolean).join(', '))}<h2 class="cache">Résultats</h2>${l.length ? liste(l, '') : rien('Aucune sortie vérifiée ne correspond. Retire un filtre ou change de région.')}</div>
  ${surCarte.length ? h`<section class="bloc"><h2>Aussi sur la carte</h2><p class="petit">À moins de 60 km, d’après OpenStreetMap. Pas encore vérifiés par le guide.</p><ul class="liste">${surCarte.map((o) => ligne(o, '', true))}</ul></section>` : ''}
  ${dec.length ? h`<section class="bloc"><h2>Aussi à découvrir</h2><p class="petit">Trouvés automatiquement sur Wikivoyage et Wikidata. Le guide n’a pas évalué s’ils conviennent à un tout-petit.</p>${liste(dec, '')}</section>` : ''}`;
}
export function reservables() {
  const l = parRegion(aReserver(), 'rv').sort((a, b) => distance(a).km - distance(b).km);
  const carte = (o) => h`<li class="pile" style="padding:.875rem 0;border-bottom:1px solid var(--ligne)"><div><h3>${o.nom}</h3><p class="petit">${o.region}${o.duree ? `, ${o.duree}` : ''}</p><p class="petit">${temps(o)}</p>
    ${etat('', o.prix ? `Dès ${nb(o.prix)} $ CA${D.taux ? `, environ ${nb(o.prix * D.taux.mxnParCad)} MXN` : ''}${o.parPersonne ? ' par personne' : ''}` : 'Prix non indiqué')} ${o.note && etat('', `${nb(o.note, 1)} sur 5, ${nb(o.avis)} avis`)} ${o.annulable === true ? etat('', 'Annulation possible') : o.annulable === false ? etat('', 'Non annulable') : ''}
    <p class="petit">${o.vendeur ? `Vendu par ${o.vendeur}. ` : ''}Prix vu le ${quand(o.vu)}.</p></div>${o.lien ? ext(o.lien, 'Voir et réserver') : h`<p class="petit">Pas de réservation en ligne pour cette activité.</p>`}</li>`;
  return h`<div class="bloc">${segments('reservables')}<h1>À réserver en ligne</h1><p class="petit">Suggestions d’Amadeus, de la plus proche à la plus loin.</p></div>
  <div class="bloc pile"><p class="alerte">Le guide n’a pas vérifié si ces activités conviennent à un tout-petit. Confirme l’âge minimum et le gilet ou le siège pour enfant avant de payer.</p>${selRegion('rv')}${l.length ? h`<ul class="liste">${l.map(carte)}</ul>` : h`<p class="petit">${D.statut?.reservables?.inactif || !D.reservables?.maj ? 'Cette section n’est pas encore activée : il manque la clé Amadeus.' : 'Aucune activité récente ici. Change de région.'}</p>`}</div>`;
}
const NSTYLES = { 'déjeuner': 'Déjeuner', 'café': 'Cafés', tacos: 'Tacos', authentique: 'Mexicain', 'fruits de mer': 'Fruits de mer', pizza: 'Pizza', 'bols et jus': 'Bols et jus', boulangerie: 'Boulangeries', sushi: 'Sushi', italien: 'Italien', steakhouse: 'Grillades', asiatique: 'Asiatique', 'végétal': 'Végétal et santé', glaces: 'Glaces', familial: 'En famille', romantique: 'À deux', gastronomique: 'Grande table', michelin: 'Michelin', vue: 'Vue sur l’eau', detour: 'Le détour' };
const OSM = { sushi: /sushi|japanese/, tacos: /taco/, authentique: /mexican|regional|yucat|local/, 'fruits de mer': /seafood|fish/, steakhouse: /steak|argentin|grill/, 'déjeuner': /breakfast|brunch/, pizza: /pizza/, italien: /italian|pasta/, asiatique: /asian|thai|chinese|ramen|korean|vietnam/, 'végétal': /vegan|vegetarian|salad/ };
// Ces genres existent aussi comme commerces sur la carte libre. « type » : la même envie, rangée parmi les sorties.
const CATEG = { 'café': 'cafe', boulangerie: 'boulangerie', glaces: 'glace', 'bols et jus': 'jus' }, AUSSI = { 'café': 'cafe', 'bols et jus': 'jus' };
// Sans plat ni tri demandé, la liste suit l'heure : à 18 h, une taquería du matin ne passe pas devant.
const selonRepas = () => !E.f.tri && !(E.f.plat ?? '').trim() && E.f.style !== 'déjeuner' && !CATEG[E.f.style];
// Ce qui change pendant qu'on écrit : seulement les résultats, pour garder le clavier ouvert.
const quartierVoulu = () => ((E.f.rr || region()) === 'Tulum' ? E.f.qr ?? '' : '');
export function tables() {
  const s = E.f.style ?? '', q = (E.f.plat ?? '').trim(), tri = E.f.tri ?? '', rg = E.f.rang ?? '', okR = (o) => !rg || rangDe(o)?.e === rg, max = +E.f.budget || 0, amb = AMBIANCES[E.f.amb]?.[1], serre = max || amb;
  const qr = quartierVoulu(), local = (o) => o.x.styles.some((x) => x === 'mexicain' || x === 'tacos') && !o.x.styles.includes('gastronomique'), ok = (o) => passe(o, SANS_REPAS) && okR(o);
  let l = parRegion([...tous().values()].filter((o) => (o.type === 'resto' || (o.type === 'activite' && AUSSI[s] && o.x.types.includes(AUSSI[s]))) && !o.x.ferme && ok(o) && (!qr || o.x.quartiers?.includes(qr)) && (!s || (s === 'michelin' ? o.x.michelin : s === 'authentique' ? local(o) : s === 'detour' ? detour(o.x).note >= 45 : s === 'vue' ? o.x.vue : o.type === 'activite' || o.x.styles.includes(s))) && (!max || (repasAdulte(o) ?? 1e9) <= max) && (!amb || amb(o))), 'rr', 60);
  const plat = q.length > 2 ? parPlat(l, q, D.cartes) : null; if (plat) l = l.filter((o) => plat.has(o.cle));
  const force = (o) => { const x = plat?.get(o.cle); return x?.dit ? 3 : x?.r ? 2 : x?.p ? 1 : 0; }, v = tri === 'valeur' ? new Map(l.map((o) => [o.cle, valeurTable(o) ?? -1])) : null, ctx = contexte(), repas = prochainRepas(ctx), n = selonRepas() ? new Map(l.map((o) => [o.cle, qualite(o) + pourRepas(ctx, o, repas) - Math.min(25, distance(o).auto * 0.4)])) : null;
  const rg2 = CATEG[s] ? new Map(classer({ max: 99, ok: () => true, plus: LISTES[{ 'café': 'cafe', 'bols et jus': 'bols' }[s]]?.plus }, l, jugement()).map((x) => [x.o.cle, x.n])) : null;
  l.sort((a, b) => (tri === 'distance' ? distance(a).km - distance(b).km : v ? v.get(b.cle) - v.get(a.cle) : rg2 ? (rg2.get(b.cle) ?? 0) - (rg2.get(a.cle) ?? 0) : n ? n.get(b.cle) - n.get(a.cle) : force(b) - force(a) || qualite(b) - qualite(a)));
  const plus = (o) => { const x = plat?.get(o.cle), p = x?.p?.[0]; return x?.n ? h`<p class="duree">${x.n}${p ? `, ${nb(p)} MXN${D.taux ? ` (${nb(Math.round(parMxn(p)))} $ CA)` : ''}` : ''}</p>` : x?.dit ? h`<p class="duree">On y recommande : ${x.dit[0].toLowerCase()}${x.dit.slice(1)}</p>` : ''; };
  const reg = E.f.rr && E.f.rr !== '*' ? REGIONS.find((r) => r.nom === E.f.rr) : position(), mot = plat ? norm(q).split(/[^a-z0-9]+/)[0] : '', re = mot ? new RegExp(mot.slice(0, 7)) : OSM[s], vaste = !rg && !serre && !qr && (!s || OSM[s] || CATEG[s]);
  const dec = serre || qr || (s && !re) ? [] : parRegion([...tous().values()].filter((o) => o.type === 'decouverte' && ['manger', 'boire'].includes(o.g) && ok(o) && (!re || re.test(norm(`${o.x.k ?? ''} ${o.nom} ${o.x.d ?? ''}`)))), 'rr', 60).map((o) => ({ o, km: distance(o).km })).sort((a, b) => (rangDe(b.o) ? 1 : 0) - (rangDe(a.o) ? 1 : 0) || a.km - b.km).slice(0, 12).map((x) => x.o);
  const osm = !vaste ? [] : [...tous().values()].filter((o) => o.type === 'lieu' && (CATEG[s] ? o.c === CATEG[s] : o.c === 'resto' || (o.c === 'cafe' && s === 'déjeuner')) && ok(o) && (!re || re.test(o.x.k ?? '') || re.test(norm(o.nom)))).map((o) => ({ o, t: trajet(reg, o) })).filter((x) => !x.t.traversier).sort((a, b) => a.t.km - b.t.km).slice(0, 15).map((x) => x.o);
  const rep = !vaste || CATEG[s] ? [] : parRegion(reperees().filter((o) => ok(o) && (!re || re.test(o.x.k ?? '') || re.test(norm(o.nom)))), 'rr', 60).sort((a, b) => distance(a).km - distance(b).km).slice(0, 10);
  return h`<div class="bloc"><h2 class="cache">Résultats</h2>${plat && l.length ? h`<p class="petit">${l.length} table${l.length > 1 ? 's' : ''} pour « ${q} ». ${tri ? '' : 'Celles où on le recommande passent d’abord.'}</p><button class="btn doux large plat-prefere" data-a="plat" data-v="${q}" aria-pressed="${platPrefere(q) ? 'true' : 'false'}">${icone('coeur')}${platPrefere(q) ? 'Dans tes plats préférés' : 'Ajouter à mes plats préférés'}</button>` : ''}${tri === 'valeur' ? h`<p class="petit">Les recommandations des guides, rapportées au prix d’un repas. Un prix inconnu passe à la fin.</p>` : ''}${l.length ? h`<ul class="liste">${l.map((o) => ligne(o, plus(o)))}</ul>` : rien(plat ? `Aucune table du guide ne sert « ${q} » ici, d’après les menus lus.${osm.length ? ' La carte libre en connaît peut-être.' : ' Essaie un autre mot ou une autre région.'}` : 'Aucun restaurant du guide ne correspond ici.', SANS_REPAS)}</div>
  ${rep.length ? h`<section class="bloc"><h2>Repérées pour toi</h2><p class="petit">Absentes du guide, mais nommées par au moins deux guides indépendants. La recherche recommence chaque lundi.</p>${liste(rep, '')}</section>` : ''}
  ${dec.length ? h`<section class="bloc"><h2>Décrits par des voyageurs</h2><p class="petit">Trouvés automatiquement sur Wikivoyage. Un trésor caché y est décrit comme local, familial ou peu connu.</p>${liste(dec, '')}</section>` : ''}
  <section class="bloc"><h2>Encore plus de choix</h2><p class="petit">Classement tiré du Guide Michelin 2026 et de guides indépendants, sans les étoiles Google.</p><button class="btn doux large" data-a="aller" data-v="decouvrir">Trouver de nouveaux lieux</button></section>
  ${osm.length ? h`<section class="bloc"><h2>Aussi dans le coin</h2><p class="petit">Tirés d’OpenStreetMap, du plus proche au plus loin. Aucun avis vérifié.</p>${liste(osm, '')}</section>` : ''}`;
}
// Les classements : un sujet, dix adresses, et la raison du rang. Ils se recalculent à chaque ouverture.
const TITRES_P = { tulum: 'restaurants de Tulum', dejeuner: 'déjeuners', cafe: 'cafés', bols: 'bols et smoothies', tacos: 'tacos', valeur: 'qualité-prix', enfant: 'avec un enfant', couple: 'pour une soirée à deux', locales: 'découvertes locales' };
const RANGEE = ['tulum', 'dejeuner', 'cafe', 'bols', 'tacos', 'valeur', 'enfant', 'couple', 'locales', 'az', 'lv', 'ce', 'zh', 'holbox', 'bacalar', 'playa'];
export const cartesPalmares = (sauf) => h`<div class="cartes" role="group" aria-label="Classements">${RANGEE.filter((k) => k !== sauf).map((k) => carteRubrique(LISTES[k].im, LISTES[k].t, 'raccourci', `palmares|top:${k}`))}</div>`;
export function palmares() {
  const k = LISTES[E.f.top] ? E.f.top : 'tulum', L = LISTES[k], tout = [...tous().values()], i = jugement(); let l = classer(k, L.lieu ? tout : parRegion(tout.filter((o) => o.type === 'resto' || o.type === 'activite'), 'rr', 60), i), loin = false;
  if (!L.lieu && !E.f.rr && l.length < 3) { l = classer(k, tout, i); loin = true; }
  const ou = L.lieu ? '' : loin ? 'Dans toute la péninsule, faute d’assez d’adresses près d’ici.' : E.f.rr === '*' ? 'Dans toute la péninsule.' : E.f.rr ? `À ${E.f.rr}.` : `Autour de ${position().nom}.`;
  return h`<div class="bloc"><button class="retour" data-a="aller" data-v="restos">${icone('fleche')}Restaurants</button><h1>Top ${l.length || L.max} ${TITRES_P[k] ?? L.t}</h1>${ou || L.d ? h`<p class="petit">${[ou, L.d].filter(Boolean).join(' ')}</p>` : ''}</div>
  <div class="bloc pile">${L.lieu ? '' : selRegion('rr')}<h2 class="cache">Classement</h2>${l.length ? h`<ol class="liste">${l.map((x, n) => ligne(x.o, h`<p class="petit">${capital(x.r.filter((y) => !/Michelin/.test(y)).join(', '))}.</p>`, false, n + 1))}</ol>` : h`<p class="vide">Aucune adresse assez documentée dans cette région. Choisis « Toute la péninsule ».</p>`}
  <details><summary>Comment c’est classé</summary><div><p>Le guide pèse le verdict des sources par leur nombre : quatre guides indépendants comptent plus qu’un seul avis enthousiaste. Une distinction Michelin ajoute des points, une critique qui revient en retire.</p><p>Ta note passe devant. Une adresse que tu masques, que tu signales fermée ou que tu n’as pas aimée disparaît.</p><p class="mini">Aucune étoile Google n’entre dans le calcul. Les sources sont relues chaque lundi, et l’ordre suit.</p></div></details></div>
  <section class="bloc"><h2>Autres classements</h2>${cartesPalmares(k)}</section>`;
}
const TRIS = { '': 'Recommandations', valeur: 'Qualité-prix', distance: 'Distance' };
export function restos() {
  const s = E.f.style ?? '', q = E.f.plat ?? '', opt = (k, l) => h`<select data-c="f" data-k="${k}">${l.map(([v, t]) => h`<option value="${v}" ${(E.f[k] ?? '') === String(v) ? h`selected` : ''}>${t}</option>`)}</select>`, prix = (m) => `Jusqu’à ${m} MXN${D.taux ? ` (${Math.round(parMxn(m))} $ CA)` : ''}`;
  return h`<div class="bloc">${segments('restos')}<h1>Restaurants</h1>${selonRepas() ? h`<p class="petit">Les meilleurs choix ${prochainRepas(contexte()).mot} d’abord.</p>` : ''}</div>
  <section class="bloc serre"><h2>Les meilleurs, classés</h2>${cartesPalmares()}</section>
  <div class="bloc pile"><input type="search" data-c="plat" value="${q}" aria-label="Chercher un plat ou une cuisine" placeholder="Un plat, une cuisine…" autocomplete="off" autocorrect="off" enterkeyhint="search">
  <div class="puces" role="group" aria-label="Cuisine ou plat">${Object.entries(NSTYLES).map(([v, n]) => puce('f', `style:${v}`, n, s === v))}${PLATS.filter((n) => n !== 'Pizza').map((n) => puce('f', `plat:${n}`, n, q === n))}</div>
  ${affiner(['rr'], h`<div class="deux">${selRegion('rr')}${(E.f.rr || region()) === 'Tulum' ? h`<label class="champ">Quartier${opt('qr', [['', 'Tous'], ...QUARTIERS.map((x) => [x, x])])}</label>` : ''}<label class="champ">Trier par${opt('tri', Object.entries(TRIS))}</label><label class="champ">Un repas, par adulte${opt('budget', [['', 'Tous les prix'], ...BUDGETS.map((m) => [m, prix(m)])])}</label><label class="champ">Ambiance${opt('amb', [['', 'Toutes'], ...Object.entries(AMBIANCES).map(([k, [n]]) => [k, n])])}</label>${selRang()}</div>${boutonFiltres(SANS_REPAS)}`, [s && NSTYLES[s]?.toLowerCase(), quartierVoulu(), E.f.budget && `moins de ${E.f.budget} MXN`, AMBIANCES[E.f.amb]?.[0].toLowerCase(), { valeur: 'qualité-prix', distance: 'par distance' }[E.f.tri], nbFiltres(SANS_REPAS) && `${nbFiltres(SANS_REPAS)} filtre${nbFiltres(SANS_REPAS) > 1 ? 's' : ''}`].filter(Boolean).join(', '), SANS_REPAS)}</div>
  <div id="tables">${tables()}</div>`;
}
const COM = [['fruiterie,marche', 'Fruits et marchés'], ['supermarche', 'Supermarchés'], ['bio', 'Bio'], ['boucherie', 'Boucheries'], ['poissonnerie', 'Poissonneries'], ['boulangerie', 'Boulangeries'], ['pharmacie', 'Pharmacies'], ['enfants', 'Enfants'], ['eau', 'Eau potable'], ['buanderie', 'Buanderies'], ['depanneur', 'Dépanneurs'], ['essence', 'Essence'], ['banque', 'Banques'], ['glace', 'Crème glacée']];
export function commerces() {
  const c = E.f.com ?? COM[0][0], cats = c.split(','), now = local(new Date(), DESTINATION.fuseau), m = +now.iso.slice(5, 7), fr = FRUITS[m];
  const l = [...tous().values()].filter((o) => (o.type === 'lieu' || o.type === 'decouverte') && cats.includes(o.c) && passe(o, SANS_COMMERCE) && !distance(o).traversier).map((o) => ({ o, d: distance(o).km, n: notePerso(o.cle) ?? 0, f: ouvertMaintenant(o) }))
    .sort((a, b) => (b.n >= 4) - (a.n >= 4) || a.d + (a.f === false ? 3 : 0) - (b.d + (b.f === false ? 3 : 0))).filter((x, i) => i < 6 || x.d < 25 || x.n >= 4).slice(0, 25).map((x) => x.o);
  return h`<div class="bloc">${segments('commerces')}${ouverture({ supermarche: 'epicerie', bio: 'epicerie.1', glace: 'paleta.1' }[c] ?? 'fruits.1', E.f.com ? COM.find(([v]) => v === c)[1] : 'Vie locale')}</div>
  <div class="bloc pile"><div class="puces" role="group" aria-label="Commerce">${COM.map(([v, n]) => puce('f', `com:${v}`, n, v === c))}</div>${eclair(SANS_COMMERCE)}
  ${attenteLieux()}<h2 class="cache">Résultats</h2>${l.length ? liste(l, '') : rien('Rien trouvé ici dans cette catégorie. Essaie une autre catégorie ou la carte.', SANS_COMMERCE)}
  ${EPICERIE[region()] ? h`<details class="courses"><summary>Où faire l’épicerie à ${region()}</summary><div class="pile">${EPICERIE[region()].l.map(([n, d, s]) => h`<div><h3>${n}</h3><p>${d}</p>${s ? h`<p class="mini"><a href="${s[1]}" target="_blank" rel="noopener noreferrer">${s[0]}</a></p>` : ''}</div>`)}<p class="mini">${EPICERIE[region()].u ? h`Pour le reste, <a href="${EPICERIE[region()].u}" target="_blank" rel="noopener noreferrer">${EPICERIE[region()].s}</a>. ` : ''}Pages lues le ${quand(EPICERIE[region()].lu)}.</p></div></details>` : ''}</div>
  <section class="bloc pile"><h2>Fruits de saison</h2>${h`<p>${fr.l.join(', ')}.</p><p class="mini"><a href="${fr.u}" target="_blank" rel="noopener noreferrer">${fr.s}</a>, liste nationale. Au marché, demande ce qui vient de la péninsule.</p>`}</section>
  ${region() !== 'Tulum' ? '' : h`<section class="bloc"><h2>Marché du samedi à Tulum</h2><p>« Frutas y Verduras », Plaza 26, de 8 h à 13 h. Des producteurs mayas et ruraux y vendent directement.</p><p class="mini"><a href="https://tulumtimes.com/tulum-community-market-economy-revival" target="_blank" rel="noopener noreferrer">The Tulum Times</a>, mis à jour le 17 juillet 2026. Confirme qu’il a toujours lieu avant d’y aller.</p></section>
  <section class="bloc"><h2>Livraison à Tulum</h2>${LIVRAISON.map((x) => h`<a class="tel" href="${x.u}" target="_blank" rel="noopener noreferrer"><span><h3>${x.nom}</h3><span class="petit">${x.d}</span></span></a>`)}<p class="mini">L’offre dépend de l’adresse exacte. Vérifie dans l’appli.</p></section>`}`;
}
// Tout ce que le guide connaît autour de l'endroit choisi, du plus marquant au plus pratique.
export function destination() {
  const pos = position(), km = E.rayon, vus = new Set(), l = [...tous().values()].filter((o) => (o.type !== 'lieu' || ['fruiterie', 'marche', 'supermarche'].includes(o.c)) && dansRayon(o, km)).map((o) => ({ o, km: distance(o).km, r: rangDe(o)?.e })).sort((a, b) => a.km - b.km);
  const prendre = (f, n, tri) => { const v = l.filter((x) => !vus.has(x.o.cle) && f(x)); if (tri) v.sort(tri); return v.slice(0, n).map((x) => { vus.add(x.o.cle); return x.o; }); };
  const manger = (o) => o.type === 'resto' || (o.type === 'decouverte' && ['manger', 'boire'].includes(o.g));
  const cl = classement(0).filter((c) => dansRayon(c.plage, km)).sort((a, b) => (b.note ?? -1) - (a.note ?? -1)).slice(0, 4), p = previsionDe(idRegion(), 0);
  const inc = prendre((x) => x.r === 'incontournable' && x.o.type !== 'plage', 6), tresor = prendre((x) => x.r === 'tresor' && x.o.type !== 'plage' && x.o.g !== 'acheter', 6);
  const sorties = prendre((x) => x.o.type === 'activite' && !service(x.o.x) && (!petit() || x.o.x.enfant.v !== 'non'), 6, (a, b) => (b.o.x.enfant.v === 'oui') - (a.o.x.enfant.v === 'oui') || a.km - b.km);
  const pop = prendre((x) => x.r === 'populaire' && x.o.type !== 'plage', 5);
  const table = prendre((x) => manger(x.o), 6, (a, b) => (b.o.type === 'resto' ? detour(b.o.x).note : 10) - (a.o.type === 'resto' ? detour(a.o.x).note : 10) || a.km - b.km), osm = table.length < 3 ? procheDe(['resto'], 5 - table.length, (o) => dansRayon(o, km)) : [];
  const fruits = prendre((x) => ['fruiterie', 'marche'].includes(x.o.c), 4), epic = prendre((x) => x.o.c === 'supermarche', 2);
  const clubs = prendre((x) => x.o.x.club && (!petit() || x.o.x.enfant.v !== 'non'), 6), verre = prendre((x) => dans('soir')(x.o) && x.o.type === 'activite', 6), evts = deRegion(region()), vers = E.choix && departPour(pos);
  const autres = prendre((x) => x.o.type === 'decouverte' && ['voir', 'faire'].includes(x.o.g), 6), neuf = recents(km).slice(0, 4);
  const bloc = (t, x, sous, a, v) => (x.length ? h`<section class="bloc"><h2>${t}</h2>${sous && h`<p class="petit">${sous}</p>`}${rail(x.map((o) => tuile(o)))}${a && h`<button class="btn doux large" data-a="tout" data-v="${a}|${v ?? ''}">Voir plus</button>`}</section>` : '');
  const loin = inc.length ? [] : [...tous().values()].filter((o) => o.type !== 'lieu' && o.type !== 'plage' && !vus.has(o.cle) && !dansRayon(o, km) && rangDe(o)?.e === 'incontournable' && !distance(o).traversier).map((o) => ({ o, km: distance(o).km })).filter((x) => x.km < 130).sort((a, b) => a.km - b.km).slice(0, 3).map((x) => x.o);
  const rien = !inc.length && !tresor.length && !sorties.length && !pop.length && !table.length && !autres.length && !cl.length;
  return h`<div class="bloc">${segments('destination')}<h1>${pos.nom}</h1><p class="petit">${p ? `${ciel(p.code, p.pluie)}, jusqu’à ${nb(p.tmax)} °C, pluie ${p.pluie} %.` : 'Météo non disponible.'}</p></div>
  <div class="bloc pile"><button class="btn large" data-a="journee">${icone('plan')}Organiser une journée ici</button><div class="rangee"><button class="btn doux" data-a="lieu">Changer de destination</button>${E.choix ? h`<button class="btn doux" data-a="gps">Revenir à ma position</button>` : ''}</div>${vers ? h`<button class="btn doux large" data-a="cheminVers" data-v="${pos.lat}|${pos.lon}|${pos.nom}">${icone('route')}Des arrêts en chemin vers ${pos.nom}</button>` : ''}<div><p class="petit" style="margin-bottom:.375rem">Rayon, à vol d’oiseau</p>${rayons()}</div></div>
  ${D.complet ? '' : h`<div class="bloc">${attenteLieux()}</div>`}${rien && D.complet ? h`<p class="bloc petit">Aucun lieu documenté à moins de ${km} km. Élargis le rayon.</p>` : ''}
  ${bloc('Incontournables', inc)}${bloc('Incontournables plus loin', loin, `Aucun à moins de ${km} km.`)}
  ${cl.length ? h`<section class="bloc"><h2>Plages du jour</h2>${cl.map((c) => lignePlage(c))}<button class="btn doux large" data-a="tout" data-v="plages|">Tout le classement</button></section>` : ''}
  ${bloc('Trésors cachés', tresor, 'Décrits par une source comme calmes, locaux ou authentiques.')}
  ${sorties.length ? bloc(petit() ? 'Sorties faciles avec un tout-petit' : 'Sorties', sorties, '', 'activites') : h`<section class="bloc"><h2>Sorties</h2><p class="petit">Aucune sortie vérifiée dans ce rayon. Les lieux marqués « Âge non évalué » sont à vérifier avant d’y aller avec un tout-petit.</p></section>`}
  ${bloc('Beach clubs', clubs, '', 'activites', 'u:clubs')}${evts.length ? h`<section class="bloc"><h2>Événements</h2>${listeEvenements(evts)}<button class="btn doux large" data-a="raccourci" data-v="activites|u:agenda">Tous les événements</button></section>` : ''}
  ${bloc('Où manger', [...table, ...osm], osm.length ? 'Complété avec OpenStreetMap, sans avis vérifié.' : '', 'restos')}
  ${bloc('Boire un verre', verre, '', 'activites', 'u:soir')}
  ${bloc('Tables repérées', reperees().filter((o) => dansRayon(o, km)).sort((a, b) => distance(a).km - distance(b).km).slice(0, 6), 'Nommées par au moins deux guides indépendants.')}
  ${bloc('Sorties repérées', sortiesReperees().filter((o) => dansRayon(o, km)).sort((a, b) => distance(a).km - distance(b).km).slice(0, 6), 'Nommées par au moins deux guides indépendants. Pas encore évaluées pour un tout-petit.')}
  ${bloc('Lieux populaires', pop, 'Attends-toi à y voir du monde.')}
  ${bloc('Fruits, marchés et épicerie', [...fruits, ...epic], '', 'commerces')}
  ${bloc('Aussi à découvrir', autres, 'Documentés, sans preuve suffisante pour les classer.')}
  ${bloc('Nouveau dans le coin', neuf, 'Ajoutés à OpenStreetMap depuis moins de 60 jours. Ils ne viennent pas forcément d’ouvrir.')}`;
}
export const surcarte = () => h`<h1 class="cache">Carte</h1><div class="surcarte"><div class="puces" role="group" aria-label="Lieux affichés">${boutonFiltres()}${Object.entries(GROUPES).filter(([v]) => (v !== 'miens' || E.perso.length) && (v !== 'tresors' || E.f.groupe === v)).map(([v, [n]]) => puce('groupe', v, n, (E.f.groupe ?? 'essentiel') === v))}</div>${eclair()}<button class="zone" data-a="zone" hidden>${icone('loupe')}Rechercher dans cette zone</button></div><button class="trouver" data-a="centrer" aria-label="Me trouver">${icone('viser')}</button><div id="apercu" aria-live="polite"></div>`;

export function sortie(s) {
  const cad = s.budget ? mxnVersCad(s.budget) : null, reste = (s.apporter ?? []).filter((x) => !x.ok).length;
  const i = Math.round((Date.parse(s.date) - Date.parse(isoJour(0))) / 864e5), p = i >= 0 && i < 7 && s.lat ? previsionDe(idRegion(s), i) : null;
  const o = s.ref && tous().get(s.ref);
  return h`<div class="sortie ${o ? '' : 'sans'}">${o ? vignette(o) : ''}<p class="petit">${capital(jourLong(s.date))}, ${s.heure}</p><h3>${s.titre}</h3><p class="petit">${s.budget ? `Budget de ${nb(s.budget)} MXN${cad ? `, environ ${nb(cad)} $ CA` : ''}. ` : ''}${reste ? `${reste} choses à préparer. ` : ''}${s.reservation ? `Réservation : ${s.reservation}. ` : ''}${p ? `Pluie ${p.pluie} %, ${nb(p.tmax)} °C.` : ''}</p><div class="puces-libres"><button class="puce" data-a="sortie" data-v="${s.id}">Modifier ou cocher</button>${s.ref && h`<button class="puce" data-a="fiche" data-v="${s.ref}">Voir la fiche</button>`}${o ? h`${ext(emplacement(o).fiche, 'Voir sur Google Maps', 'puce')}${ext(emplacement(o).gps, 'Itinéraire', 'puce')}` : ''}</div></div>`;
}
function depensesVue() {
  const l = [...E.depenses].sort((a, b) => b.date.localeCompare(a.date)), t = D.taux?.mxnParCad, b = bilanDepenses(l, t), max = b.postes[0]?.[1] ?? 1;
  return h`<section class="bloc" id="depenses"><h2>Dépenses</h2>${l.length ? h`<p class="somme"><b>${nb(b.cad)} $ CA</b><span class="petit">${nb(b.mxn)} MXN, notés sur ${b.jours} jour${b.jours > 1 ? 's' : ''}${b.sans ? `. ${b.sans} sans taux de change, hors du total` : ''}</span></p>
    <ul class="postes">${b.postes.map(([k, m]) => h`<li><span>${POSTES[k]}</span><meter min="0" max="${Math.round(max)}" value="${Math.round(m)}" aria-label="${POSTES[k]}"></meter><b>${nb(t ? m / t : m)} ${t ? '$ CA' : 'MXN'}</b></li>`)}</ul>
    <details><summary>Voir les dépenses (${l.length})</summary><div><ul class="liste">${l.map((d) => h`<li><button class="ligne sans" data-a="depense" data-v="${d.id}"><span><h3>${nb(d.montant, 2)} ${d.devise === 'CAD' ? '$ CA' : 'MXN'}, ${POSTES[d.poste].toLowerCase()}</h3><p class="petit">${capital(jourLong(d.date))}${d.note ? `. ${d.note}` : ''}</p></span></button></li>`)}</ul></div></details>` : h`<p class="petit">Note ce que tu paies, en pesos ou en dollars. Le guide garde le taux du jour et fait le total.</p>`}<button class="btn doux large" data-a="depense" data-v="">Noter une dépense</button></section>`;
}
const signalements = () => { const l = Object.entries(E.signalements).sort((a, b) => b[1].date.localeCompare(a[1].date)); return l.length ? h`<section class="bloc"><h2>Mes signalements</h2><ul class="liste">${l.map(([c, s]) => h`<li><button class="ligne sans" data-a="fiche" data-v="${c}"><span><h3>${s.nom}</h3><p class="petit">${[s.q.map((k) => SOUCIS[k]?.[0]).filter(Boolean).join(', '), s.t].filter(Boolean).join('. ')}</p></span></button></li>`)}</ul></section>` : ''; };
export function plan() {
  const auj = isoJour(0), l = [...E.sorties].sort((a, b) => (a.date + a.heure).localeCompare(b.date + b.heure)), v = l.filter((s) => s.date >= auj), pas = l.filter((s) => s.date < auj);
  const tot = v.reduce((t, s) => t + (+s.budget || 0), 0);
  E.listes ??= structuredClone(Object.fromEntries(Object.entries(LISTE_BASE).map(([k, x]) => [k, x.map((t) => ({ t, ok: false }))])));
  return h`<div class="bloc pile"><div class="affiche"><img src="${fichier('boat-in-clear-blue-ocean', true)}" alt=""><h1>Planifier</h1><button class="btn clair" data-a="journee">Organiser une journée</button></div><div class="rangee"><button class="btn doux" data-a="itineraire">Plusieurs jours</button><button class="btn doux" data-a="sortie" data-v="">Ajouter une sortie</button></div></div>
  <section class="bloc"><h2>À venir</h2>${v.length ? h`${v.map(sortie)}<p><b>Budget prévu : ${nb(tot)} MXN</b>${mxnVersCad(tot) ? `, environ ${nb(mxnVersCad(tot))} $ CA` : ''}</p><div class="rangee" style="margin-top:.75rem"><button class="btn doux" data-a="ics">Envoyer à mon calendrier</button>${v.some((s) => s.ref) ? h`<button class="btn doux" data-a="partagerPlan">Partager le plan</button>` : ''}</div><p class="mini" style="margin-top:.5rem">Les rappels sonnent ensuite dans Calendrier, même sans réseau et application fermée.</p>` : h`<p class="petit">Ajoute une sortie, ou demande un itinéraire de quelques jours. Chaque fiche a aussi un bouton Planifier.</p>`}</section>
  ${idees(contexte())}
  ${depensesVue()}
  <section class="bloc"><h2>À apporter</h2>${Object.entries(E.listes).map(([n, l2]) => h`<details><summary>${n} (${l2.filter((x) => x.ok).length} sur ${l2.length})</summary><div>${l2.map((x, i) => h`<label class="coche ${x.ok ? 'fait' : ''}"><input type="checkbox" data-c="liste" data-k="${n}" data-i="${i}" ${x.ok ? h`checked` : ''}><span>${x.t}</span></label>`)}<form class="demande" data-f="liste" data-k="${n}"><input name="t" aria-label="Ajouter à ${n}" placeholder="Ajouter un article"><button class="btn doux">Ajouter</button></form><button class="puce" data-a="decocher" data-v="${n}">Tout décocher</button></div></details>`)}</section>
  <section class="bloc"><button class="btn doux large" data-a="ancre" data-v="#decouvertes">${icone('etoile')}Mes meilleures découvertes</button></section>
  ${E.favoris.size ? h`<section class="bloc"><h2>Favoris</h2>${liste([...E.favoris].map((c) => tous().get(c)).filter(Boolean), '')}<button class="btn doux large" data-a="partagerFavoris">Partager mes favoris</button></section>` : ''}
  <section class="bloc pile" id="miens"><h2>Mes endroits</h2>${E.perso.length ? liste(E.perso.map((p) => tous().get(`perso:${p.id}`)), '') : h`<p class="petit">Une fruiterie au coin de la rue, une plage sans nom : ajoute-la avec ta note et tes photos. Elle apparaît ensuite sur ta carte et dans la recherche.</p>`}<button class="btn doux large" data-a="endroit" data-v="">Ajouter un endroit</button></section>
  ${signalements()}
  ${Object.keys(E.visites).length ? h`<section class="bloc"><h2>Déjà visités</h2>${liste(Object.keys(E.visites).map((c) => tous().get(c)).filter(Boolean), '')}</section>` : ''}
  ${pas.length ? h`<section class="bloc"><details><summary>Sorties passées (${pas.length})</summary><div>${pas.reverse().map(sortie)}</div></details></section>` : ''}`;
}
export const tels = (l) => l.map((n) => h`<a class="tel" href="tel:${n.tel.replace(/\s/g, '')}"><span>${n.nom}<span class="mini" style="display:block">${n.source}</span></span><b>${n.tel}</b></a>`);
export const procheDe = (cats, n, filtre = () => true) => [...tous().values()].filter((o) => o.type === 'lieu' && cats.includes(o.c) && !distance(o).traversier && filtre(o)).sort((a, b) => distance(a).km - distance(b).km).slice(0, n);
// Un laboratoire ou un cabinet spécialisé n'aide pas dans une urgence. Un hôpital reste, même spécialisé.
const soinsGeneraux = (o) => /hospital/i.test(o.nom) || !/labora|an[aá]lisis|dent|odonto|quirop|\bspa\b|veterin|g[iy]nec|est[eé]tic|[oó]ptic|fisio|nutri|psico/i.test(o.nom);
/* ---------- Fraîcheur des données ---------- */
const MOTS = { bon: 'À jour', echec: 'Dernier essai raté', retard: 'En retard', jamais: 'Jamais collecté', inactif: 'Pas activé' };
const ligneEtat = (n, e, d, plus) => h`<div><dt>${n}</dt><dd><span class="sante ${e}">${MOTS[e]}</span>${d ? ` ${age(d)}` : ''}${plus ? `, ${plus}` : ''}</dd></div>`;
const noms = (l) => l.map((n) => NOMS[n].toLowerCase()).join(', ');
const phrase = (b) => ({ bon: 'Toutes les sources répondent.', echec: `Une source n’a pas répondu au dernier essai : ${noms(b.echec)}. La dernière bonne donnée est gardée.`, retard: `En retard : ${noms(b.retard)}. Le guide affiche la dernière donnée connue, avec sa date.`, arret: 'Aucune mise à jour automatique depuis plus d’une journée. Fie-toi aux dates affichées et confirme sur place.' })[b.etat];
export function fraicheur() { // Une ligne sur l'accueil, qui mène au détail.
  const b = bilan(D.statut), net = navigator.onLine === false;
  return h`<button class="fraicheur" data-a="etatDonnees"><span class="sante ${b.etat}">${net ? 'Hors ligne' : { bon: 'Données à jour', echec: 'Une source en pause', retard: 'Données en retard', arret: 'Mises à jour arrêtées' }[b.etat]}</span><span class="mini">${b.passage ? `Dernière mise à jour ${age(b.passage)}` : 'Aucune mise à jour connue'}</span></button>`;
}
const resume = () => { const b = bilan(D.statut); return h`<p>${b.passage ? h`<b>Dernière mise à jour automatique ${age(b.passage)}.</b> ` : ''}${phrase(b)}</p>`; };
function journal() {
  const l = D.journal?.passages ?? []; if (!l.length) return '';
  const n = l.filter((p) => p.echecs.length).length;
  return h`<details><summary>Journal des collectes</summary><div><p class="petit">${l.length} derniers passages, ${n ? `${n} avec au moins une erreur` : 'aucune erreur'}. Après trois échecs de suite, une alerte s’ouvre dans le dépôt GitHub, qui prévient par courriel.</p><ul class="liste">${l.slice(0, 12).map((p) => h`<li><b>${quand(p.date)}</b><p class="petit">${p.echecs.length ? p.echecs.map((x) => `${NOMS[x.n] ?? x.n} : ${x.detail}`).join('. ') : `${p.ok} sources lues, aucune erreur`}</p></li>`)}</ul></div></details>`;
}
/* ---------- Couverture ---------- */
// Le guide dit aussi ce qui lui manque. Un trou veut dire « rien de vérifié encore », jamais « il n'y a rien ».
const MANQUE = { photo: 'vraie photo', horaires: 'heures', plats: 'plats recommandés', prix: 'prix', poussette: 'accès poussette', enfants: 'accueil des enfants', avis: 'avis recoupés' };
function couverture() {
  const c = D.couverture; if (!c?.villes?.length) return '';
  const v = c.villes.find((x) => x.nom === region()), vides = v ? Object.entries(v.cases).filter(([, [f]]) => !f).map(([k]) => c.genres[k].toLowerCase()) : [];
  return h`<section class="bloc pile" id="couverture"><h2>Ce qui manque encore</h2>${v ? h`<p>${vides.length ? `À ${v.nom}, aucune fiche vérifiée pour l’instant : ${vides.join(', ')}.` : `À ${v.nom}, chaque genre de sortie a au moins une fiche vérifiée.`}</p>` : ''}
    <p class="petit">Chaque lundi, le guide relit la carte et des dizaines de guides de voyage pour trouver de nouveaux lieux. Les villes les moins couvertes passent en premier.</p>
    ${c.file?.length ? h`<details><summary>Prochaines fiches à compléter</summary><div><p class="petit">Plusieurs fois par jour, le guide cherche les heures, le menu et une photo libre dans les sites officiels et sur Wikimedia. Les fiches près de ta destination et utiles avec un petit passent d’abord.</p><ul class="points">${c.file.map((x) => h`<li><b>${x.nom}</b> : ${x.manque.map((m) => MANQUE[m] ?? m).join(', ')}</li>`)}</ul></div></details>` : ''}
    <details><summary>Couverture par destination</summary><div><p class="petit">Part des genres de sortie qui ont assez de fiches vérifiées. À 100 %, chaque envie a sa réponse, mais tout n’est pas recensé.</p><ul class="couvre">${c.villes.toSorted((a, b) => b.note - a.note).map((x) => h`<li><span>${x.nom}</span><meter min="0" max="100" value="${x.note}" aria-label="${x.nom}"></meter><b>${x.note} %</b></li>`)}</ul><p class="mini">Mesuré ${age(c.maj)}.</p></div></details></section>`;
}
/* ---------- Installation ---------- */
const installee = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const ETAPES = { iphone: ['Ouvre cette page dans Safari.', 'Touche le bouton Partager, le carré avec une flèche vers le haut.', 'Choisis « Sur l’écran d’accueil », puis « Ajouter ».'], android: ['Ouvre cette page dans Chrome.', 'Touche le menu à trois points, en haut à droite.', 'Choisis « Ajouter à l’écran d’accueil », puis « Installer ».'] };
function installer() {
  if (installee()) return '';
  const bloc = (k, t) => h`<div><h3>${t}</h3><ol class="pas">${ETAPES[k].map((x) => h`<li>${x}</li>`)}</ol></div>`;
  return h`<section class="bloc pile" id="installer"><h2>Installer l’application</h2>${E.invite ? h`<button class="btn" data-a="installer">Installer sur cet appareil</button>` : ''}${APPAREIL !== 'android' ? bloc('iphone', 'Sur iPhone') : ''}${APPAREIL !== 'iphone' ? bloc('android', 'Sur Android') : ''}<p class="petit">Ouvre-la une première fois avec une bonne connexion : les fiches et les commerces restent ensuite sur le téléphone.</p></section>`;
}
// Les photos des rubriques n'ont pas de légende sur place : leur crédit complet est ici.
const creditsAmbiance = () => { const l = Object.values(D.ambiance ?? {}), libres = l.filter((x) => x[1] !== 'Burst'); return l.length ? h`<p class="petit">${l.length - libres.length} photos viennent de Burst, la banque libre de Shopify (<a href="https://www.shopify.com/stock-photos/legal/terms" target="_blank" rel="noopener noreferrer">licence</a>). Les autres, de Wikimedia Commons :</p><ul class="petit credits">${libres.map(([t, a, lic, u]) => h`<li><a href="${u}" target="_blank" rel="noopener noreferrer">${t}</a>, ${a}, ${lic}</li>`)}</ul>` : h`<p class="petit">La liste arrive avec la connexion.</p>`; };
const poidsRegion = () => { const l = [...tous().values()].filter((o) => o.region === region() && ['plage', 'activite', 'resto'].includes(o.type)); return Math.max(1, Math.round(l.reduce((n, o) => n + Math.max(1, photosDe(o).length), 0) * (D.poidsPhoto ?? 60) / 1000)); };
export function pratique() {
  const ph = procheDe(['pharmacie'], 4, (o) => ouvertMaintenant(o) === true), phn = procheDe(['pharmacie'], 3, (o) => ouvertMaintenant(o) == null), t = D.taux, s = D.statut;
  const revoir = Object.entries(D.fiches?.prix ?? {}).filter(([, p]) => p.etat === 'change').map(([id]) => trouver('activite', id)?.nom).filter(Boolean);
  return h`<div class="bloc"><h1>Pratique</h1></div>
  <section class="bloc"><h2>Urgences</h2>${tels(D.urgences.numeros)}</section>
  ${resumeProfil()}
  <section class="bloc"><h2>Soins les plus proches</h2><p class="petit">Pédiatre sur place non vérifié. Appelle avant de te déplacer.</p>${liste(procheDe(['hopital', 'clinique'], 5, soinsGeneraux), 'Aucun centre de soins trouvé ici sur la carte. Appelle le 911.')}</section>
  <section class="bloc"><h2>Pharmacies ouvertes maintenant</h2>${ph.length ? liste(ph, '') : h`<p class="petit">Aucune pharmacie avec un horaire publié n’est ouverte près d’ici.</p>`}${phn.length ? h`<h3 style="margin-top:1rem">Horaire non vérifié</h3>${liste(phn, '')}` : ''}</section>
  <section class="bloc pile"><h2>Météo à ${region()}</h2>${alertes()}<div class="heures">${[0, 1, 2, 3, 4, 5, 6].map((j) => { const p = previsionDe(idRegion(), j); return p && h`<div><span>${j ? jourCourt(isoJour(j)) : 'Auj.'}</span><b>${nb(p.tmax)}°</b><span>${nb(p.tmin)}°</span><span>${p.pluie} %</span><span class="mini">pluie</span></div>`; })}</div><p class="mini">Open-Meteo, reçu ${age(D.meteo?.recu)}. Cyclones : ${D.cyclones ? (D.cyclones.actifs.length ? 'bulletin en cours' : `aucun dans l’Atlantique, vérifié ${age(D.cyclones.maj)}`) : 'non vérifié'}.</p><div class="rangee">${ext('https://www.nhc.noaa.gov/?atlc', 'Centre des ouragans')}${ext('https://smn.conagua.gob.mx/es/', 'Météo du Mexique')}</div></section>
  <section class="bloc pile"><h2>Pesos et dollars</h2>${t ? h`<div class="deux"><label class="champ">Pesos (MXN)<input inputmode="decimal" data-c="mxn" id="mxn" value="500"></label><label class="champ">Dollars (CA)<input inputmode="decimal" data-c="cad" id="cad" value="${nb(500 / t.mxnParCad, 2)}"></label></div><p class="mini">1 $ CA vaut ${nb(t.mxnParCad, 2)} pesos. Taux du ${quand(t.date)}, ${t.source}. Ta carte ajoute souvent des frais.</p>` : h`<p class="petit">Taux non disponible.</p>`}</section>
  <section class="bloc pile"><h2>Traduire</h2><form class="pile" data-f="traduire"><label class="champ">Ton texte<textarea name="q" maxlength="450" required></textarea></label><div class="rangee"><button class="btn" name="s" value="fr|es">Vers l’espagnol</button><button class="btn doux" name="s" value="es|fr">Vers le français</button></div></form><div id="trad" aria-live="polite"></div><p class="mini">Traduction par MyMemory, avec connexion. N’y mets rien de confidentiel. Les phrases ci-dessous marchent sans réseau, touche pour les écouter.</p>
    <div>${PHRASES.map(([n, l]) => h`<details><summary>${n}</summary><div style="gap:0">${l.map(([f, e]) => h`<button class="phrase-es" data-a="dire" data-v="${e}"><b lang="es">${e}</b><span class="petit">${f}</span></button>`)}</div></details>`)}</div></section>
  <section class="bloc pile"><h2>Sur la route</h2><p>Aucune source gratuite ne donne l’état des routes en temps réel. Ouvre la circulation dans Google Maps ou Waze avant un long trajet.</p><div class="rangee">${ext(`https://www.google.com/maps/@?api=1&map_action=map&center=${position().lat.toFixed(3)},${position().lon.toFixed(3)}&zoom=11&layer=traffic`, 'Circulation en direct')}${ext('https://www.waze.com/live-map/', 'Waze')}</div></section>
  <section class="bloc"><h2>Taxis et transports</h2>${TRANSPORT.map((x) => h`<a class="tel" href="${x.u}" target="_blank" rel="noopener noreferrer"><span><h3>${x.nom}</h3><span class="petit">${x.d}</span></span></a>`)}</section>
  <section class="bloc"><h2>Avec un tout-petit</h2>${FAMILLE.map(([n, x, u]) => h`<details><summary>${n}</summary><div><p>${x}</p>${u && h`<a class="mini" href="${u}" target="_blank" rel="noopener noreferrer">Source : gouvernement du Canada</a>`}</div></details>`)}</section>
  <section class="bloc pile"><h2>Avis du gouvernement du Canada</h2>${D.avis ? h`<p><b>${D.avis.niveau}</b></p><p class="mini">Publié le ${D.avis.publie}. Vérifié ${age(D.avis.maj)}.</p><details><summary>Lire l’avis</summary><div>${D.avis.texte.split('\n').map((p) => h`<p>${p}</p>`)}</div></details>${ext(D.avis.url, 'Ouvrir la page officielle')}` : h`<p class="petit">Non disponible.</p>${ext('https://voyage.gc.ca/destinations/mexique', 'Ouvrir la page officielle')}`}</section>
  ${reglages()}
  <section class="bloc pile" id="photos"><h2>Photos et données mobiles</h2><p>${economie() ? 'En ce moment, le guide charge des photos légères.' : 'En ce moment, le guide charge des photos nettes.'} ${modePhotos() !== 'auto' ? '' : reseauConnu() ? 'Il passe tout seul aux photos légères sur ton réseau cellulaire.' : 'Ce téléphone ne dit pas quel réseau il utilise : choisis « Légères » quand tu n’as pas de Wi-Fi.'}</p><div class="segments" role="group" aria-label="Qualité des photos">${Object.entries(MODES).map(([k, n]) => h`<button data-a="photos" data-v="${k}" aria-pressed="${modePhotos() === k ? 'true' : 'false'}">${n}</button>`)}</div>
    <p>Avant de sortir, sur le Wi-Fi, garde les photos de la région : elles s’ouvrent ensuite sans réseau.</p><button class="btn doux" data-a="photosRegion">Garder les photos de ${region()}</button><p id="phl" class="petit" aria-live="polite">Environ ${poidsRegion()} Mo.</p></section>
  <section class="bloc pile"><h2>Hors ligne et sauvegarde</h2><p>Les fiches, les commerces et les urgences restent sur ton téléphone. Pour la carte, enregistre chaque région avant d’y aller.</p><button class="btn doux" data-a="horsligne">Garder la carte de ${position().nom}</button><p id="hl" class="petit" aria-live="polite"></p>
    <p>Ton profil, tes favoris, tes notes, tes photos, tes endroits, ce que tu masques et tes sorties sont seulement sur cet appareil. Fais une copie de temps en temps${nbPhotos() ? ` : elle contient aussi tes ${nbPhotos()} photo${nbPhotos() > 1 ? 's' : ''}` : ''}.</p><div class="rangee"><button class="btn doux" data-a="exporter">Sauvegarder mes données</button><label class="btn doux">Restaurer<input type="file" accept=".json,application/json" data-c="importer" class="cache" style="position:absolute;opacity:0;width:1px;min-height:0;height:1px;padding:0"></label></div></section>
  ${installer()}
  ${couverture()}
  <section class="bloc pile" id="etat"><h2>État des données</h2>${resume()}<dl>${ligneEtat('Météo', D.erreurs.meteo ? 'echec' : D.meteo?.recu ? 'bon' : 'jamais', D.meteo?.recu, D.meteo?.secours ? 'copie de secours, la source limite ce réseau' : 'lue par ton téléphone')}${ligneEtat('Mer', D.erreurs.mer ? 'echec' : D.meteo?.recu ? 'bon' : 'jamais', D.meteo?.recu, D.meteo?.secours ? 'copie de secours, la source limite ce réseau' : 'lue par ton téléphone')}${Object.entries(NOMS).map(([k, n]) => ligneEtat(n, etatSource(k, s[k]), s[k]?.reussite, s[k]?.echecs > 1 ? `${s[k].echecs} échecs de suite` : ''))}</dl>
  ${journal()}<dl>${D.version ? h`<div><dt>Application</dt><dd>Version du ${quand(D.version.date)}. Les suivantes s’installent seules, sans toucher à tes favoris.</dd></div>` : ''}<div><dt>Prochain passage</dt><dd>Vers ${prochainPassage().toLocaleTimeString('fr-CA', { hour: 'numeric', minute: '2-digit' })}, à l’heure de ton téléphone. Les données sont relues quatre fois par jour chez GitHub, même si ton ordinateur est éteint. Un retard d’une heure ou deux est possible.</dd></div><div><dt>Textes des fiches</dt><dd>Rédigés le ${quand(D.redige)}</dd></div>${revoir.length ? h`<div><dt>Prix à revoir</dt><dd>${revoir.join(', ')}</dd></div>` : ''}<div><dt>Avis de clients</dt><dd>Les avis Google ne peuvent pas être copiés. Chaque fiche ouvre les plus récents sur Google.</dd></div><div><dt>Qualité de l’eau</dt><dd>Résultat officiel trouvé pour ${D.plages.filter((p) => p.eauQualite).length} plages sur ${D.plages.length}. <a href="https://www.gob.mx/cofepris" target="_blank" rel="noopener noreferrer">Cofepris</a> publie ses résultats avant chaque période de vacances. Cette donnée n’est pas mise à jour automatiquement.</dd></div><div><dt>Couverture</dt><dd>${nb(D.lieux.length)} lieux et commerces, ${D.plages.length} plages, ${D.activites.length} sorties et ${D.restos.length} restaurants rédigés, ${D.decouvertes?.liste.length ?? 0} découvertes, ${nb(D.villes.length)} villes et villages.</dd></div></dl>
  <details><summary>Crédits des photos d’ambiance</summary><div>${creditsAmbiance()}</div></details>
  <p class="mini" style="margin-top:.75rem">Lieux et carte : © contributeurs OpenStreetMap, licence ODbL, et OpenFreeMap. Découvertes : Wikivoyage et Wikipédia, licence CC BY-SA 4.0, et Wikidata. Trajets : OSRM, serveur FOSSGIS. Météo : Open-Meteo. Photos d’ambiance : Burst et Wikimedia Commons, liste ci-dessus et crédit dans chaque fiche. Photos des lieux : Wikimedia Commons, auteur sous chaque photo. Le guide en sert une copie réduite, l’original s’ouvre par le lien de la licence.</p><p class="mini"><a href="confidentialite.html">Conditions d’utilisation et vie privée</a></p></section>`;
}
export function assistant() {
  return h`<div class="bloc pile"><h1>Réponses du guide</h1>${E.conv.length ? '' : h`<p class="petit">Je réponds avec les données du guide, même hors ligne. Je te dis quand une information manque.</p>`}
  <div id="conv">${E.conv.map((m, i) => (m.q ? h`<p class="bulle moi2">${m.q.replace(/ ([?!:;])/g, '\u00a0$1')}</p>` : h`<div class="bulle guide">${m.r.texte.replace(/(\d) (?=(h|min|km|\$|MXN|pesos)\b|\$|\d\d\b)/g, '$1\u00a0').replace(/ h (?=\d\d\b)|\u00a0h (?=\d\d\b)/g, '\u00a0h\u00a0')}</div>${m.r.urgence ? tels(D.urgences.numeros.slice(0, 3)) : ''}${m.r.journee ? h`<button class="btn doux" data-a="journee" data-v="${JSON.stringify(m.r.journee)}">Ouvrir la journée</button>` : ''}${m.r.chemin ? h`<button class="btn doux" data-a="cheminNom" data-v="${m.r.chemin}">Voir les arrêts vers ${m.r.chemin}</button>` : ''}${m.r.evenements?.length ? listeEvenements(m.r.evenements.map(evenementDe).filter(Boolean)) : ''}${m.r.comparer ? h`<button class="btn doux" data-a="comparer" data-v="${m.r.comparer.join('|')}">Comparer côte à côte</button>` : ''}${m.r.plan?.length ? planJours(m.r, i) : ''}${m.r.cartes?.length ? h`<ul class="liste">${m.r.cartes.map((c) => trouver(c.type, c.id)).filter(Boolean).map((o) => ligne(o))}</ul>` : ''}`))}</div>
  <form class="demande" data-f="demander"><input name="q" aria-label="Ta question" placeholder="Pose ta question" autocomplete="off" enterkeyhint="send"><button class="btn">Demander</button></form></div>`;
}
export const planJours = (r, i) => h`${r.plan.map((j) => h`<div class="sortie"><p class="petit">${capital(jourLong(isoJour(j.jour)))}${j.meteo ? `, ${ciel(j.meteo.code, j.meteo.pluie).toLowerCase()}, pluie ${j.meteo.pluie} %` : ', météo pas encore connue'}</p><ul class="liste">${[j.matin && trouver(j.matin.type ?? 'activite', j.matin.id), j.apresMidi && trouver(j.apresMidi.type ?? 'activite', j.apresMidi.id), j.repas && trouver('resto', j.repas.id)].filter(Boolean).map((o) => ligne(o))}</ul></div>`)}<button class="btn doux" data-a="ajouterPlan" data-v="${i}">Ajouter ces jours à mon calendrier</button>`;
