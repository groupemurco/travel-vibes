import { DESTINATION } from './destination.js';
import { budget, prixCourt, synthese } from './decision.js';
import { libre, miseClub, nature, service } from './genres.js';
import { chercherEvenements } from './agenda.js';
import { D, garder, previsionDe, isoJour } from './donnees.js';
import { distanceKm, regionDe, REGIONS, trajet, fuseau, hache } from './geo.js';
import { classer, detour } from './score.js';
import { ouvert, local, ecart } from './heures.js';
import { norm } from './assistant.js';
import { affinites, plusJeune, profil, traits } from './profil.js';
import { relireDepenses } from './depenses.js';
import { depuisSouvenir, rattacher } from './souvenirs.js';
import { clesPhotos, deplacerPhotos } from './mesphotos.js';

export const E = {
  gps: null, gpsEtat: 'inconnu', choix: garder.lire('region', null), maison: garder.lire('maison', null),
  favoris: new Set(garder.lire('favoris', [])), visites: garder.lire('visites', {}), observations: garder.lire('observations', []),
  sorties: garder.lire('sorties', []), depenses: relireDepenses(garder.lire('depenses', [])), notes: garder.lire('notes', {}), listes: garder.lire('listes', null),
  rayon: garder.lire('rayon', 25), q: '', idee: garder.lire('idee', { temps: 0, budget: 0 }), compare: garder.lire('compare', []),
  filtres: {}, jour: 0, f: {}, conv: [], titres: garder.lire('titres', {}), souvenirs: garder.lire('souvenirs', {}), invite: null,
  perso: garder.lire('perso', []), signalements: garder.lire('signalements', {}), masques: garder.lire('masques', {}), humeur: garder.lire('humeur', null), montres: garder.lire('montres', null), surpris: garder.lire('surpris', []), vus: garder.lire('vus', null),
};
export const sauver = (...k) => { for (const x of k) if (!garder.ecrire(x === 'choix' ? 'region' : x, E[x] instanceof Set ? [...E[x]] : E[x])) return false; return true; };
const BASE = DESTINATION.depart;

// Position utilisée partout : région choisie, sinon GPS s'il est dans la région, sinon maison, sinon le point de départ de la destination.
export function position() {
  if (E.choix?.lat) return { lat: E.choix.lat, lon: E.choix.lon, nom: E.choix.nom, note: 'Endroit choisi' };
  if (E.choix) { const r = REGIONS.find((x) => x.nom === E.choix); if (r) return { lat: r.lat, lon: r.lon, nom: r.nom, note: 'Région choisie' }; }
  if (E.gps && regionDe(E.gps)) return { ...E.gps, nom: regionDe(E.gps), note: 'Position GPS', gps: true };
  if (E.maison) return { ...E.maison, nom: regionDe(E.maison) ?? 'Maison', note: 'Depuis la maison' };
  return { ...BASE, note: E.gps ? `Hors région, depuis ${BASE.nom}` : `Distances depuis ${BASE.nom}` };
}
export const region = () => regionDe(position()) ?? BASE.nom;
export const idRegion = (pos = position()) => `r:${regionDe(pos) ?? BASE.nom}`;

const niveauPrix = (a) => { const p = a.prix; if (a.types.includes('gratuit')) return 0; if (p?.adulte == null) return null; return p.adulte === 0 ? 0 : p.adulte < 200 ? 1 : p.adulte < 600 ? 2 : p.adulte < 1500 ? 3 : 4; };
// Un petit commerce dont la carte ne connaît pas le nom s'affiche par ce qu'il est.
export const sansNom = (o) => /sans nom sur la carte/.test(o.nom);
export const nomDe = (o) => o.nom.replace(/ \(sans nom sur la carte\)/, '');
export const CATS = {
  resto: 'Restaurant', cafe: 'Café', glace: 'Crème glacée', boulangerie: 'Boulangerie', buanderie: 'Buanderie', supermarche: 'Supermarché', eauparc: 'Parc aquatique', cenote: 'Cénote', attraction: 'Attraction', eau: 'Eau potable', essence: 'Station d’essence', depanneur: 'Dépanneur', hopital: 'Hôpital', clinique: 'Clinique ou médecin', banque: 'Banque ou guichet', transport: 'Transport', boucherie: 'Boucherie', pharmacie: 'Pharmacie', plage: 'Plage', toilettes: 'Toilettes', police: 'Police', poissonnerie: 'Poissonnerie', fruiterie: 'Fruiterie', marche: 'Marché', enfants: 'Magasin pour enfants', jeux: 'Aire de jeux', bio: 'Épicerie bio',
  yoga: 'Yoga', gym: 'Gym', spa: 'Massage et spa', padel: 'Padel', tennis: 'Tennis', sport: 'Centre sportif', club: 'Beach club', bar: 'Bar', nuit: 'Boîte de nuit', jus: 'Bar à jus', spectacle: 'Salle de spectacle', atelier: 'Atelier', danse: 'École de danse', velo: 'Vélo', douceur: 'Pâtisserie', artisanat: 'Artisanat', parc: 'Parc', vue: 'Point de vue', port: 'Port', ferme: 'Ferme', musee: 'Musée', zoo: 'Zoo ou aquarium', parctheme: 'Parc d’attractions', cinema: 'Cinéma', biblio: 'Bibliothèque', nautique: 'Plongée et nautisme', golf: 'Golf', equitation: 'Équitation', jeuxint: 'Jeux intérieurs', piscine: 'Piscine', autre: 'Endroit à toi',
};
export const TYPES = { cenote: 'Cénotes', ruines: 'Ruines mayas', animaux: 'Animaux', plage: 'Plages', nautique: 'Sur l’eau', parc: 'Parcs', excursion: 'Excursions', culture: 'Culture', gratuit: 'Gratuit', pluie: 'Jour de pluie' };

const GENRES = { voir: 'À voir', faire: 'À faire', manger: 'Restaurant', boire: 'Café ou bar', acheter: 'Marché ou boutique' };
let index = null;
export function tous() { if (!index) for (const _ of dresser()); return index; }
// La même liste, dressée par petits morceaux : l'écran répond au doigt pendant que les 8 000 commerces s'ajoutent.
export async function dresserDoucement(souffle) { let fin = Date.now() + 25; for (const _ of dresser()) if (Date.now() > fin) { await souffle(); fin = Date.now() + 25; } }
function* dresser() {
  const index = new Map();
  for (const p of D.plages) index.set(`plage:${p.id}`, { cle: `plage:${p.id}`, type: 'plage', id: p.id, nom: p.nom, lat: p.lat, lon: p.lon, cat: 'Plage', region: p.region, prixN: p.prix ? 1 : null, x: p });
  for (const a of D.activites) index.set(`activite:${a.id}`, { cle: `activite:${a.id}`, type: 'activite', id: a.id, nom: a.nom, lat: a.lat, lon: a.lon, cat: nature(a), approx: a.approx, region: a.region, prixN: niveauPrix(a), x: a });
  for (const r of D.restos) index.set(`resto:${r.id}`, { cle: `resto:${r.id}`, type: 'resto', id: r.id, nom: r.nom, lat: r.lat, lon: r.lon, cat: 'Restaurant', region: r.region, prixN: r.prixNiveau, x: r });
  // Un restaurant déjà dans le guide n'est pas répété à partir de la carte.
  const connus = new Set(D.restos.map((r) => `${norm(r.nom)}|${r.lat.toFixed(2)}|${r.lon.toFixed(2)}`));
  const carreau = (y, x) => Math.round(y * 100) * 1e5 + Math.round(x * 100), places = new Set(D.restos.map((r) => carreau(r.lat, r.lon))), double = (l) => places.has(carreau(l.y, l.x)) && connus.has(`${norm(l.n)}|${l.y.toFixed(2)}|${l.x.toFixed(2)}`);
  const parId = new Map(D.lieux.map((l) => [l.i, l.c])), pris = new Set(Object.values(D.fiches?.osm ?? {}).map((x) => x.i)); // Un lieu déjà raconté par une fiche ne revient pas depuis la carte.
  let n = 0; yield;
  for (const x of D.decouvertes?.liste ?? []) {
    if (!(++n % 50)) yield;
    if (x.i) pris.add(x.i);
    const c = parId.get(x.i) ?? (x.g === 'acheter' && /mercado|market/i.test(x.n) ? 'marche' : { manger: 'resto', boire: 'cafe' }[x.g]);
    index.set(`decouverte:${x.id}`, { cle: `decouverte:${x.id}`, type: 'decouverte', id: x.id, nom: x.n, lat: x.y, lon: x.x, cat: x.cat ?? GENRES[x.g], region: regionDe({ lat: x.y, lon: x.x }), prixN: null, g: x.g, c, x });
  }
  for (const l of D.lieux) { if (!(++n % 400)) yield; if (!pris.has(l.i) && !double(l)) index.set(`lieu:${l.i}`, { cle: `lieu:${l.i}`, type: 'lieu', id: String(l.i), nom: l.n, lat: l.y, lon: l.x, cat: CATS[l.c] ?? 'Lieu', c: l.c, x: l }); }
  for (const p of E.perso) index.set(`perso:${p.id}`, { cle: `perso:${p.id}`, type: 'lieu', perso: true, id: p.id, nom: p.nom, lat: p.lat, lon: p.lon, cat: CATS[p.c] ?? CATS.autre, c: p.c, region: regionDe(p), prixN: null, x: { n: p.nom, y: p.lat, x: p.lon, c: p.c, mot: p.t, ajoute: p.date } });
  for (const cle of gardes()) if (!index.has(cle) && E.souvenirs[cle]) { const s = E.souvenirs[cle]; index.set(cle, depuisSouvenir(cle, s, regionDe({ lat: s.y, lon: s.x }))); }
  poser(index);
}
const poser = (m) => { index = m; };
const gardes = () => new Set([...E.favoris, ...Object.keys(E.visites), ...Object.keys(E.notes), ...Object.keys(E.signalements), ...Object.keys(E.masques), ...clesPhotos()]);
// Après chaque chargement complet et chaque geste : ce qui a changé de numéro est suivi, rien n'est effacé.
export function consolider() {
  const { garde, deplaces } = rattacher(gardes(), E.souvenirs, tous(), norm);
  if (D.lieux.length && D.decouvertes && deplaces.size) {
    E.favoris = new Set([...E.favoris].map((c) => deplaces.get(c) ?? c));
    for (const [de, vers] of deplaces) deplacerPhotos(de, vers).catch(() => {});
    for (const k of ['visites', 'notes', 'signalements', 'masques']) E[k] = Object.fromEntries(Object.entries(E[k]).map(([c, v]) => [deplaces.get(c) ?? c, v]));
    E.sorties = E.sorties.map((s) => (deplaces.has(s.ref) ? { ...s, ref: deplaces.get(s.ref) } : s));
    sauver('favoris', 'visites', 'notes', 'signalements', 'masques', 'sorties'); E.souvenirs = garde; index = null;
  } else E.souvenirs = { ...E.souvenirs, ...Object.fromEntries(Object.entries(garde).filter(([c]) => tous().get(c) && !tous().get(c).souvenir)) };
  const g = gardes(); E.souvenirs = Object.fromEntries(Object.entries(E.souvenirs).filter(([c]) => g.has(c))); sauver('souvenirs');
}
export const disparu = (o) => !!o.souvenir && D.complet && D.lieux.length > 0 && !!D.decouvertes;
export const reindexer = () => { index = null; };
export const trouver = (type, id) => tous().get(`${type}:${id}`) ?? (type === 'lieu' ? tous().get(`perso:${id}`) : undefined);
export const notePerso = (cle) => { const n = E.notes[cle]; if (!n) return null; const v = [n.f, n.p, n.q].filter(Boolean); return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null; };
export const suivi = (o) => (o.type === 'lieu' || o.type === 'decouverte' || o.type === 'plage' ? null : D.fiches?.osm?.[o.id] ?? null);
export const ouvertMaintenant = (o) => { if (o.x.ferme) return false; const h = o.type === 'lieu' ? o.x.h : o.type === 'decouverte' ? o.x.ho : suivi(o)?.h ?? o.x.h; return h ? ouvert(h, new Date(), fuseau(o)) : null; };
// Trois niveaux, avec la raison affichée. Sans preuve, aucun niveau.
export const RANGS = { incontournable: 'Incontournable', populaire: 'Populaire', tresor: 'Trésor caché' };
const GRANDS = new Set(['Cancún', 'Playa del Carmen', 'Mérida', 'Cozumel', 'Isla Mujeres']);
export function rangDe(o) {
  if (o.type === 'lieu') return null;
  if (o.type === 'decouverte') return o.x.e ? { e: o.x.e, r: o.x.r } : null;
  if (o.type === 'plage' && o.x.rang) return { e: o.x.rang[0], r: [o.x.rang[1]] };
  if (o.type === 'resto' && o.x.michelin === 'etoile') return { e: 'incontournable', r: ['Une étoile au Guide Michelin 2026'] };
  const m = D.decouvertes?.rangs?.[o.cle]; if (m?.e) return { e: m.e, r: m.r };
  if (o.x.tresor) return { e: 'tresor', r: [`Petite adresse confirmée par ${o.x.guides.length} guides indépendants : ${o.x.guides.map((g) => g.nom).join(', ')}`] };
  if (o.type === 'resto' && !o.x.michelin && o.x.guides.length && o.x.guides.length <= 2 && o.x.styles.some((s) => s === 'mexicain' || s === 'tacos') && (o.x.prixNiveau === 1 || (o.x.prixNiveau == null && !GRANDS.has(o.region)))) return { e: 'tresor', r: [`Table locale recommandée par ${o.x.guides.map((g) => g.nom).join(' et ')}, absente du Guide Michelin`] };
  return null;
}
// Description : Wikipédia en français, sinon traduction déjà faite, sinon l'original anglais annoncé comme tel.
export function texteDe(x) {
  if (x.f) return { t: x.f }; if (!x.d) return null;
  const t = D.trad[hache(x.d)]; return t ? { t, auto: true } : { t: x.d, en: true };
}
// Tables absentes du guide, mais nommées par plusieurs guides indépendants. Mises à jour chaque lundi.
export const repere = (o) => (o.type === 'lieu' ? [...(D.reperes?.liste ?? []), ...(D.reperes?.sorties ?? [])].find((r) => r.i === o.id) ?? null : null);
export const sortiesReperees = () => (D.reperes?.sorties ?? []).map((r) => tous().get(`lieu:${r.i}`)).filter(Boolean);
export const reperees = () => (D.reperes?.liste ?? []).map((r) => tous().get(`lieu:${r.i}`)).filter(Boolean);
export const recents = (km = 40) => (D.nouveautes?.liste ?? []).map((n) => tous().get(`lieu:${n.i}`)).filter((o) => o && visible(o) && !distance(o).traversier && distance(o).km <= km).sort((a, b) => distance(a).km - distance(b).km);
export const distance = (o) => trajet(position(), o);

const ctxPlage = (p, j) => ({ prevision: previsionDe(p.id, j), recu: D.meteo?.points?.[p.id]?.recu ?? D.meteo?.recu, maintenant: Date.now(), satellite: D.sargasses, releves: D.releves, observations: E.observations });
let cache = { k: '', v: null };
export function classement(j = 0) {
  const k = [j, D.meteo?.recu, E.observations.length, D.sargasses?.image, isoJour(0)].join();
  if (cache.k !== k) cache = { k, v: classer(D.plages, j, (p) => ctxPlage(p, j)) };
  return cache.v;
}
export function qualite(o) {
  const n = notePerso(o.cle); if (n) return n * 20;
  if (o.type === 'resto') return detour(o.x).note;
  if (o.type === 'plage') return classement(0).find((c) => c.plage.id === o.id)?.note ?? null;
  if (o.type === 'activite') return { oui: 90, prudence: 60, non: 10 }[o.x.enfant.v];
  return null;
}
// Filtres rapides : un toucher, ils se cumulent et suivent partout, listes et carte. Sans preuve, un lieu ne passe pas.
const PETITS = new Set(['parc', 'jeux', 'jeuxint', 'zoo', 'ferme', 'glace', 'eauparc']);
export const RAPIDES = {
  ouvert: ['Ouvert maintenant', (o) => ouvertMaintenant(o) === true],
  proche: ['À moins de 15 minutes', (o) => { const t = distance(o); return !t.traversier && Math.min(t.auto, t.pied) <= 15; }],
  gratuit: ['Gratuit', (o) => libre(o)],
  enfants: ['Avec les enfants', (o) => (o.type === 'activite' ? o.x.enfant.v === 'oui' : o.type === 'plage' ? (o.x.enfant ?? 0) >= 6 : o.type === 'resto' ? o.x.enfant === 'oui' || (o.x.enfant == null && o.x.styles.includes('familial')) : PETITS.has(o.c))],
  detour: ['Ça vaut le détour', (o) => { const n = notePerso(o.cle); if (n) return n >= 4; const r = rangDe(o)?.e; return o.type === 'resto' ? detour(o.x).note >= 45 : o.type === 'plage' ? (qualite(o) ?? 0) >= 70 : o.type === 'activite' ? synthese(o)?.v === 'oui' && (!!r || synthese(o).src.length >= 3) : r === 'incontournable' || r === 'populaire'; }],
  tresor: ['Trésors cachés', (o) => rangDe(o)?.e === 'tresor'],
};
// « sauf » : les filtres sans objet sur la page affichée, un repas n'étant jamais gratuit.
// Un lieu masqué ne revient ni dans les listes ni sur la carte. La recherche par son nom le trouve encore, et « Pour toi » permet de le remettre.
export const visible = (o) => !E.masques[o.cle];
export function passe(o, sauf = []) {
  const f = E.filtres; if (!visible(o)) return false;
  for (const k in RAPIDES) if (f[k] && !sauf.includes(k) && !RAPIDES[k][1](o)) return false;
  if (f.km && distance(o).km > f.km) return false;
  if (f.prix && !(o.prixN != null && o.prixN <= f.prix)) return false;
  if (f.qualite && !((qualite(o) ?? 0) >= f.qualite)) return false;
  return true;
}
export const nbFiltres = (sauf = []) => Object.entries(E.filtres).filter(([k, v]) => v && !sauf.includes(k)).length;
export const mxnVersCad = (m) => (D.taux ? m / D.taux.mxnParCad : null);
// Même calcul que la fiche. On retient le haut de la fourchette, pour ne pas dépasser un budget.
export const coutFamille = (a) => { const b = budget({ cle: `activite:${a.id}`, type: 'activite', x: a }); return b ? Math.round(b.total[1]) : null; };
export const coutRepas = (r) => { const b = budget({ cle: `resto:${r.id}`, type: 'resto', x: r }); return b ? Math.round(b.total[1]) : null; };
// Ouvert à une heure future, comptée à l'heure du point de départ ? Horaire suivi chaque semaine, sinon inconnu.
function ouvertA(o, jour, min) {
  const x = D.fiches?.osm?.[o.id]?.h ?? o.h; if (o.ferme) return false; if (!x) return /^le matin/i.test(o.horaires?.v ?? '') && min > 870 ? false : null; // Une table du matin ne sert pas le souper.
  return ouvert(x, new Date(+new Date(`${isoJour(jour)}T00:00:00${DESTINATION.decalage}`) + (min - ecart(DESTINATION.fuseau, fuseau(position()))) * 6e4), fuseau(o));
}
// Ce qui nourrit les classements : les sources lues, le contrôle du lundi, puis tes notes, tes masques et tes signalements.
export const jugement = () => ({ commander: D.commander, synthese, cites: D.reperes?.cites, note: notePerso, repas: repasDe, rang: (o) => rangDe(o)?.e, ecarte: (o) => !visible(o) || !!E.signalements[o.cle]?.q.includes('ferme') || !!D.fiches?.fermes?.[o.id] });
const repasDe = (o) => { const b = o.type === 'resto' ? budget(o)?.a : null; return b ? (b[0] + b[1]) / 2 : null; };
export const signaux = () => ({ favoris: E.favoris, notes: E.notes, visites: E.visites, masques: E.masques, trouver: (c) => tous().get(c) });
function affinite() {
  const { s } = affinites(signaux());
  return (type, id) => { const o = trouver(type, id); return o && type !== 'decouverte' ? Math.max(-20, Math.min(25, traits(o).reduce((a, t) => a + (s[t] ?? 0), 0) * 6)) : 0; };
}
export function contexte() {
  const pos = position(), ouverts = (t, l) => l.filter((x) => !E.masques[`${t}:${x.id}`] && !E.signalements[`${t}:${x.id}`]?.q.includes('ferme')); // Un lieu masqué, ou que tu signales fermé, n'est plus proposé.
  return { pos, gps: !!pos.gps, age: plusJeune() ?? (profil().pret ? 99 : 2.5), maintenant: new Date(), heure: local(new Date(), DESTINATION.fuseau).heure, minute: local(new Date(), DESTINATION.fuseau).min,
    synthese, service, ...jugement(), rang: undefined, visites: new Set(Object.keys(E.visites)), prixDe: (a) => prixCourt(tous().get(`activite:${a.id}`)), engage: (a) => miseClub(a.club, D.taux?.mxnParUsd)?.mise ?? null, evenements: chercherEvenements,
    plages: ouverts('plage', D.plages), activites: ouverts('activite', D.activites), restos: ouverts('resto', D.restos), cartes: D.cartes, lieux: D.lieux, taux: D.taux, villes: D.villes, cout: coutFamille, coutRepas, ouvertA, affin: affinite(), prevues: new Set(E.sorties.filter((s) => s.date >= isoJour(0) && s.ref).map((s) => s.ref)), decouvertes: [...tous().values()].filter((o) => o.type === 'decouverte' && visible(o)), rang: (t, id) => rangDe(trouver(t, id))?.e, tous: [...tous().values()].filter(visible), rangDe, faits: new Set(Object.keys(E.visites).filter((k) => k.startsWith('activite:')).map((k) => k.slice(9))), dernier: E.dernier, prevision: (j, p) => previsionDe(idRegion(p), j), classement: (j) => classement(j).filter((c) => !E.masques[`plage:${c.plage.id}`]) };
}
// Le premier départ assez loin de la destination : ta position, la ville choisie, ou le point de départ du séjour.
export function departPour(dest, km = 15) {
  const g = E.gps && regionDe(E.gps) ? { ...E.gps, nom: 'ta position' } : null, p = position();
  return [g, { lat: p.lat, lon: p.lon, nom: p.nom }, DESTINATION.depart].find((x) => x && distanceKm(x, dest) > km) ?? null;
}
