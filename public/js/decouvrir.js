// Nouveaux lieux autour de l'endroit choisi. Tout vient des données libres déjà dans l'appareil : guide, guides de voyage et OpenStreetMap.
// Google n'est qu'un lien, sauf si une clé de démonstration a été ajoutée.
import { D } from './donnees.js';
import { E, distance, ouvertMaintenant, position, recents, reperees, tous } from './etat.js';
import { h, $, feuille, puce, tete } from './ui.js';
import { distanceKm } from './geo.js';
import { cadreGoogle, compteur, lienMaps, lireGoogle, plein, trouvailles } from './google.js';
import { carteRubrique } from './images.js';
import { liste } from './listes.js';
import { chercher } from './recherche.js';
import { dans, filtresDe, service, UNIVERS } from './genres.js';
const cuisine = (style, mots) => (o) => (o.type === 'resto' ? o.x.styles.includes(style) : o.c === 'resto' && mots.test(`${o.x.k ?? ''} ${o.nom}`)), sortie = (type, c) => (o) => o.x.types?.includes(type) || o.c === c, cat = (...c) => (o) => c.includes(o.c);
// Photo, nom, mots espagnols pour Google Maps, puis ce qui en fait partie dans les données du guide.
export const RUBRIQUES = {
  tacos: ['taco', 'Tacos', 'tacos', cuisine('tacos', /taco|taquer|birria|carnitas/i)], local: ['mole', 'Cuisine locale', 'comida mexicana tradicional', cuisine('mexicain', /mexican|regional|yucat|local\b/i)],
  mer: ['mer', 'Fruits de mer', 'mariscos', cuisine('fruits de mer', /seafood|fish|marisc|ceviche|pescad/i)], sushi: ['sushi', 'Sushi', 'sushi', cuisine('sushi', /sushi|japanese/i)],
  tables: ['table.3', 'Restaurants', 'restaurantes', (o) => o.type === 'resto' || o.c === 'resto'], matin: ['cafe', 'Déjeuner', 'desayunos', (o) => cuisine('déjeuner', /breakfast|brunch|desayun/i)(o) || o.c === 'cafe'],
  feu: ['feu', 'Grillades', 'parrilla', cuisine('steakhouse', /steak|argentin|grill|parrill|barbecue|asador/i)], glaces: ['paleta', 'Glaces', 'helados y paletas', (o) => o.c === 'glace' || /ice_cream|helad|palet/i.test(o.x.k ?? '')],
  cenotes: ['cenote', 'Cénotes', 'cenote', sortie('cenote', 'cenote')], plages: ['plage', 'Plages', 'playa', (o) => o.type === 'plage' || o.c === 'plage'],
  voir: ['ruines', 'À voir', 'atracciones turísticas', (o) => (o.type === 'activite' && !service(o.x) && !o.x.types.includes('cenote')) || ['voir', 'faire'].includes(o.g) || o.c === 'attraction'],
  enfants: ['tortue', 'Pour enfants', 'actividades para niños', (o) => (o.type === 'activite' && !service(o.x) && o.x.enfant.v === 'oui') || ['jeux', 'jeuxint', 'zoo', 'ferme', 'eauparc', 'parctheme'].includes(o.c)],
  fruits: ['fruits', 'Fruiteries', 'frutería', cat('fruiterie')], marches: ['c-mercados-a-color', 'Marchés', 'mercado', cat('marche')], parcs: ['balancoire', 'Aires de jeux', 'parque infantil', cat('jeux')],
};
// Les univers de la page Activités servent aussi ici, sans autre liste à entretenir.
const DETENTE = Object.entries({ 'clubs.': 'club', 'soir.bar': 'cocktail', 'soir.cafe': 'cafe', 'soir.jus': 'jus', 'forme.yoga': 'lotus', 'forme.massage': 'galets', 'forme.gym': 'haltere', 'forme.padel': 'raquette', 'petits.artisanat': 'vase', 'petits.velo': 'velo', 'petits.parc': 'feuille.2', 'pluie.musee': 'eglise', 'pluie.cinema': 'notes', 'pluie.jeux': 'balancoire', 'forme.golf': 'feuille.2', 'forme.eau': 'bateau.1' }).map(([k, d]) => { const [u, f] = k.split('.'); RUBRIQUES[k] = [d, f ? filtresDe(u)[f][0] : UNIVERS[u][1], f ? filtresDe(u)[f][2] : UNIVERS[u][3], f ? dans(u, f) : (o) => dans(u)(o) || o.c === 'club']; return k; });
const MANGER = ['tacos', 'local', 'mer', 'sushi', 'tables', 'matin', 'feu', 'glaces'], SORTIR = ['cenotes', 'plages', 'voir', 'enfants', 'fruits', 'marches', 'parcs'], RAYONS = [1, 3, 10, 25], MAX = 20;
const choix = () => ({ km: +(E.f.gkm || 3), ouvert: !!E.f.gouvert });
// Ce que le guide connaît le mieux passe devant, puis le plus proche. Une île accessible par bateau n'est pas « autour ».
const PREUVE = { resto: 0, activite: 0, plage: 0, decouverte: 1, lieu: 2 };
export function autour(test, { km, ouvert } = choix()) {
  const p = position(), cites = new Set(reperees().map((o) => o.cle)), rang = (o) => (cites.has(o.cle) ? 1 : PREUVE[o.type]);
  return [...tous().values()].filter((o) => test(o) && distanceKm(p, o) <= km && !distance(o).traversier && (!ouvert || ouvertMaintenant(o) === true)).sort((a, b) => rang(a) - rang(b) || distanceKm(p, a) - distanceKm(p, b));
}
export const versMaps = (q, nom) => h`<a class="versgoogle" href="${lienMaps(`${q} ${position().nom}`)}" target="_blank" rel="noopener noreferrer"><b>${nom} : chercher plus large</b><span>Ouvre une liste de résultats dans Google Maps</span></a>`;
export function decouvrir(segments) {
  const c = choix(), pos = position(), t = trouvailles(), g = lireGoogle(), groupe = (n, l) => h`<div class="bloc"><h2>${n}</h2><div class="cartes" role="group" aria-label="${n}">${l.map((k) => carteRubrique(RUBRIQUES[k][0], RUBRIQUES[k][1], 'autour', k))}</div></div>`;
  const cites = reperees().filter((o) => !distance(o).traversier && distance(o).km <= 60).sort((a, b) => distance(a).km - distance(b).km).slice(0, 6), neufs = recents().slice(0, 6), gardes = t.toReversed().map((x) => h`<li><button class="ligne sans" data-a="googleLieu" data-v="${x.id}"><span><h3>${x.nom}</h3><p class="petit">${g.cle ? 'Note, heures et itinéraire' : 'Ouvrir dans Google Maps'}</p></span></button></li>`);
  return h`<div class="bloc">${segments('decouvrir')}<h1>Nouveaux lieux</h1><p class="petit">Autour de ${pos.nom}. Les adresses des guides d’abord, puis tout ce que les cartes libres connaissent.</p></div>
  <div class="bloc pile"><div class="puces" role="group" aria-label="Rayon">${RAYONS.map((r) => puce('googleRayon', r, `${r} km`, c.km === r))}</div><label class="coche"><input type="checkbox" data-c="f" data-k="gouvert" ${c.ouvert ? h`checked` : ''}><span>Ouvert maintenant</span></label></div>
  ${D.complet ? '' : h`<p class="petit bloc" role="status">Chargement des commerces et des découvertes…</p>`}${groupe('Manger', MANGER)}${groupe('Se détendre et bouger', DETENTE)}${groupe('Sortir et faire les courses', SORTIR)}
  <div class="bloc"><form class="pile" data-f="autour"><label class="champ">Autre chose<input name="q" type="search" required maxlength="80" placeholder="ramen, pizza, pharmacie" autocomplete="off" enterkeyhint="search"></label><button class="btn">Chercher autour de moi</button></form></div>
  ${cites.length ? h`<section class="bloc"><h2>Repérées par plusieurs guides</h2><p class="petit">Pas encore de fiche complète, mais au moins deux guides de voyage en parlent.</p>${liste(cites)}</section>` : ''}
  ${neufs.length ? h`<section class="bloc"><h2>Nouveau dans le coin</h2><p class="petit">Ajoutés récemment à OpenStreetMap. Confirme avant d’y aller.</p>${liste(neufs)}</section>` : ''}
  ${gardes.length ? h`<section class="bloc"><h2>Tes trouvailles</h2><ul class="liste">${gardes}</ul></section>` : ''}${g.cle ? h`<section class="bloc"><h2>Consommation Google</h2>${compteur()}</section>` : ''}`;
}
// Ouverte avant l'arrivée des commerces, la liste se complète toute seule ensuite.
let attente = null;
export function autourArrive() { const d = $('#feuille'), a = attente; attente = null; if (a && d.open && d.getAttribute('aria-label') === a.nom) voirAutour(a.k, a.texte); }
export function voirAutour(k, texte) {
  const c = choix(), p = position(), [, nom, q, test] = RUBRIQUES[k] ?? [, texte, texte], g = lireGoogle();
  const trouves = test ? autour(test) : chercher([...tous().values()].filter((o) => distanceKm(p, o) <= c.km && !distance(o).traversier && (!c.ouvert || ouvertMaintenant(o) === true)), texte, { km: (o) => distanceKm(p, o), max: 60 });
  const vide = `Rien trouvé dans les données libres à moins de ${c.km} km${c.ouvert ? ', avec un horaire qui le confirme ouvert' : ''}. Élargis le rayon ou regarde dans Google Maps.`;
  attente = D.complet ? null : { k, texte, nom };
  feuille(() => h`<div class="fiche">${tete(nom, `À moins de ${c.km} km de ${p.nom}${c.ouvert ? ', ouverts maintenant' : ''}`)}${versMaps(q, nom)}
    ${g.cle && !plein() ? h`<button class="btn doux large" data-a="googleAutour" data-v="${q}|${nom}">Chercher avec Google ici même</button>` : ''}
    ${trouves.length > MAX ? h`<p class="petit">Les ${MAX} premiers sur ${trouves.length}. Réduis le rayon pour voir plus près.</p>` : ''}${D.complet ? '' : h`<p class="petit" role="status">Chargement des autres adresses…</p>`}${trouves.length || D.complet ? liste(trouves.slice(0, MAX), vide) : ''}</div>`, nom, { cle: `autour:${k ?? texte}` });
}
const poser = (d, titre, params) => $('[data-cadre]', d).replaceChildren(cadreGoogle(titre, params));
export function chercherAutour(q, nom = q) {
  const c = choix(), p = position();
  feuille(() => h`<div class="fiche">${tete(nom, `Résultats de Google, à moins de ${c.km} km de ${p.nom}`)}<div class="google" data-cadre></div></div>`, nom, { cle: `google:${q}`, apres: (d) => poser(d, `Résultats Google : ${nom}`, { m: 'liste', q, lat: p.lat.toFixed(5), lon: p.lon.toFixed(5), km: c.km, ...(c.ouvert && { ouvert: 1 }) }) });
}
export function ouvrirTrouvaille(id) {
  const x = trouvailles().find((t) => t.id === id); if (!x) return;
  if (!lireGoogle().cle || plein()) { window.open(lienMaps(x.nom, id), '_blank', 'noopener'); return; }
  feuille(() => h`<div class="fiche">${tete(x.nom, 'Ta trouvaille, en direct de Google')}<div class="google" data-cadre></div></div>`, x.nom, { cle: `google:${id}`, apres: (d) => poser(d, `Fiche Google : ${x.nom}`, { m: 'lieu', id }) });
}
