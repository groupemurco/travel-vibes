// Comparer deux ou trois lieux. Même mesure pour chacun, l'avantage est dit en mots, et l'inconnu reste écrit « Non vérifié ».
import { D } from './donnees.js';
import { E, classement, distance, ouvertMaintenant, sauver, suivi, tous } from './etat.js';
import { feuille, h, puce, tete, dire } from './ui.js';
import { budget, photosDe, somme, synthese, taille, VCOURT, prixCourt } from './decision.js';
import { vignetteAmbiance } from './images.js';
import { distanceKm, fmtKm, fmtMin } from './geo.js';
import { enFrancais } from './heures.js';
import { ambianceClub, genre, miseClub, parPersonne, valeurClub } from './genres.js';
import { aCombien, libelleAge, profil, toutPetit } from './profil.js';

export const MAXI = 3;
const petit = () => toutPetit() || !profil().pret;
const usd = () => D.taux?.mxnParUsd;
const AGE = { oui: ['Facile', 3], prudence: ['Avec prudence', 2], non: ['Déconseillé', 0] };
const enfant = (o) => (o.type === 'activite' ? AGE[o.x.enfant.v] : o.type === 'resto' ? { oui: ['Facile', 3], non: ['Plutôt entre adultes', 0] }[o.x.enfant] : o.type === 'plage' && o.x.enfant != null ? [`${o.x.enfant} sur 10`, o.x.enfant / 3] : null);
const heures = (o) => { const h1 = o.x.horaires?.v ?? enFrancais(suivi(o)?.h ?? (o.type === 'lieu' ? o.x.h : null)), ou = ouvertMaintenant(o); return h1 ? [`${ou === true ? 'Ouvert. ' : ou === false ? 'Fermé en ce moment. ' : ''}${h1}`] : null; };
const plageDe = (o) => (o.type === 'plage' ? classement(0).find((c) => c.plage.id === o.id) : o.x.club ? classement(0).filter((c) => c.note != null && distanceKm(o, c.plage) <= 4).sort((a, b) => distanceKm(o, a.plage) - distanceKm(o, b.plage))[0] : null);
// Chaque critère rend [texte, valeur à comparer]. « bas » : le plus petit gagne.
const CRITERES = [
  ['prix', 'Prix', (o) => { const b = budget(o); if (!b) return null; if (!b.total[1]) return [o.x.club ? 'Sans minimum' : 'Gratuit', 0]; const p = parPersonne(o.x), s = p ? somme(...b.a) : somme(...b.total); return [`${s.cad ?? s.mxn} ${p ? 'par personne' : aCombien(b.compte)}`, p ? b.a[0] : b.total[0], s.mxn]; }, 'bas'],
  ['perdu', 'Argent non rendu, par adulte', (o) => { const m = miseClub(o.x.club, usd()); return m?.perdu == null ? null : m.perdu ? [somme(m.perdu).cad ?? somme(m.perdu).mxn, m.perdu] : ['Rien : tout se consomme', 0]; }, 'bas', (o) => o.x.club],
  ['route', 'Trajet', (o) => { const t = distance(o); return t.traversier ? ['Traversier nécessaire', 9999] : [`${fmtMin(t.auto)} en auto`, t.auto, fmtKm(t.km)]; }, 'bas'],
  ['enfant', () => libelleAge(), enfant, 'haut', () => petit()],
  ['mer', 'Plage aujourd’hui', (o) => { const c = plageDe(o); return c?.note != null ? [`${c.note} sur 100`, c.note, o.type === 'plage' ? null : c.plage.nom] : null; }, 'haut', (o) => o.type === 'plage' || o.x.club],
  ['valeur', 'Rapport qualité-prix', (o) => { const v = o.x.club && valeurClub(o.x, { usd: usd(), petit: petit() }); return v ? [`${v.note} sur 100`, v.note, 'calculé par le guide'] : null; }, 'haut', (o) => o.x.club],
  ['heures', 'Heures', heures],
  ['ambiance', 'Ambiance', (o) => { const a = ambianceClub(o.x.club); return a ? [a[0].toUpperCase() + a.slice(1)] : null; }, null, (o) => o.x.club],
  ['piscine', 'Piscine', (o) => (o.x.club ? [o.x.club.piscine ? 'Oui' : 'Non mentionnée'] : null), null, (o) => o.x.club],
  ['duree', 'Durée', (o) => (o.x.duree ? [o.x.duree] : null), null, (o) => o.x.duree],
  ['avis', 'Verdict', (o) => { const s = synthese(o); return s ? [VCOURT[s.v], { oui: 2, selon: 1, non: 0 }[s.v]] : null; }, 'haut'],
  ['plus', 'Le plus', (o) => { const s = synthese(o); return s?.plus[0] ? [s.plus[0].t] : null; }],
  ['moins', 'Le moins', (o) => { const s = synthese(o); return s?.moins[0] ? [s.moins[0].t] : null; }],
];
// Calcul séparé de l'affichage : lignes utiles, et qui gagne chaque critère quand la comparaison est complète et tranchée.
export function comparer(objets) {
  const l = CRITERES.filter(([, , , , si]) => !si || objets.some(si)).map(([k, nom, f, sens]) => {
    const v = objets.map(f), n = v.map((x) => x?.[1]); let mieux = null;
    if (sens && n.every((x) => typeof x === 'number') && new Set(n).size > 1) { const m = sens === 'bas' ? Math.min(...n) : Math.max(...n); if (n.filter((x) => x === m).length === 1) mieux = n.indexOf(m); }
    return { k, nom: typeof nom === 'function' ? nom() : nom, v, mieux };
  }).filter((x) => x.v.some(Boolean));
  const phrases = { prix: 'coûte le moins cher', perdu: 'te laisse perdre le moins', route: 'est le plus proche', enfant: 'convient le mieux à un tout-petit', mer: 'a la meilleure plage aujourd’hui', valeur: 'a le meilleur rapport qualité-prix' }, par = {};
  for (const x of l) if (x.mieux != null && phrases[x.k] && !(x.k === 'perdu')) (par[x.mieux] ??= []).push(phrases[x.k]);
  const bilan = Object.entries(par).map(([i, p]) => ({ nom: objets[i].nom, p: p.length > 1 ? `${p.slice(0, -1).join(', ')} et ${p.at(-1)}` : p[0], n: p.length })).sort((a, b) => b.n - a.n);
  return { lignes: l, bilan };
}
const choisis = () => (E.compare ??= []).map((c) => tous().get(c)).filter(Boolean);
// À côté de quoi le comparer : même genre, tout près, avec une fiche complète.
export function semblables(o, pris, n = 6) {
  const g = (x) => (x.type === 'activite' ? genre(x.x) ?? x.x.types[0] : x.type === 'resto' ? x.x.styles[0] : x.type);
  return [...tous().values()].filter((x) => x.type === o.type && !pris.includes(x.cle) && g(x) === g(o) && (o.type === 'lieu' ? x.c === o.c : true)).map((x) => ({ x, d: distanceKm(o, x) })).filter((y) => y.d < 60).sort((a, b) => a.d - b.d).slice(0, n).map((y) => y.x);
}
function contenu() {
  const l = choisis(), { lignes, bilan } = l.length > 1 ? comparer(l) : { lignes: [], bilan: [] }, plus = l.length && l.length < MAXI ? semblables(l[0], E.compare) : [];
  return h`<div class="fiche">${tete('Comparer', l.length > 1 ? '' : 'Ajoute un deuxième lieu.')}
    ${bilan.length ? h`<div class="verdict">${bilan.map((b, i) => (i ? h`<p>${b.nom} ${b.p}.</p>` : h`<strong>${b.nom}</strong><p>${b.p[0].toUpperCase()}${b.p.slice(1)}.</p>`))}</div>` : l.length > 1 ? h`<div class="verdict vide"><p>Aucun ne se détache nettement avec ce qui est vérifié.</p></div>` : ''}
    <div class="compa" style="--k:${Math.max(l.length, 1)}"><div class="tetes">${l.map((o) => { const p = photosDe(o)[0]; return h`<div><button data-a="fiche" data-v="${o.cle}">${p ? h`<img src="${taille(p.url, 330)}" alt="" data-cle="${o.cle}">` : vignetteAmbiance(o)}<b>${o.nom}</b></button><button class="puce" data-a="compareRetirer" data-v="${o.cle}" aria-label="Retirer ${o.nom}">Retirer</button></div>`; })}</div>
    ${lignes.map((x) => h`<div class="crit"><h3>${x.nom}</h3><div>${x.v.map((v, i) => h`<p class="${x.mieux === i ? 'mieux' : ''}">${v ? h`${v[0]}${v[2] ? h`<span class="mini">${v[2]}</span>` : ''}${x.mieux === i ? h`<span class="cache"> (le meilleur)</span>` : ''}` : h`<span class="nv">Non vérifié</span>`}</p>`)}</div></div>`)}</div>
    ${plus.length ? h`<div><h3>${l.length > 1 ? 'Ajouter un troisième' : 'Comparer avec'}</h3><ul class="liste compacte">${plus.map((o) => h`<li><button class="ligne courte" data-a="comparer" data-v="${o.cle}">${photosDe(o)[0] ? h`<img class="vignette" src="${taille(photosDe(o)[0].url, 330)}" alt="" data-cle="${o.cle}">` : vignetteAmbiance(o)}<span><h3>${o.nom}</h3><p class="petit">${[o.region, prixCourt(o)].filter(Boolean).join('. ')}</p></span></button></li>`)}</ul></div>` : l.length < MAXI ? h`<p class="petit">Ouvre la fiche d’un autre lieu, puis touche « Comparer ».</p>` : ''}</div>`;
}
export function montrerComparaison() { feuille(contenu, 'Comparer', { cle: 'comparer' }); }
export function ajouterComparaison(cles) {
  E.compare ??= []; let dehors = null;
  // Une plage ne se compare pas à un restaurant : un autre genre de lieu recommence la comparaison.
  const n = tous().get([cles].flat()[0]), avant = tous().get(E.compare[0]); if (n && avant && avant.type !== n.type) E.compare = [];
  if ([cles].flat().length > 1) E.compare = [];
  for (const c of [cles].flat()) if (tous().has(c) && !E.compare.includes(c)) { E.compare.push(c); if (E.compare.length > MAXI) dehors = E.compare.shift(); }
  sauver('compare'); montrerComparaison(); if (dehors) dire(`${tous().get(dehors)?.nom ?? 'Le premier lieu'} a laissé sa place : trois lieux au plus.`);
}
// Tous les beach clubs d'un coup d'œil : une ligne chacun, ce qu'on engage à droite, le reste en mots.
const TRIC = { valeur: 'Meilleur choix', prix: 'Moins cher', perdu: 'Rien de perdu', mer: 'Plage du jour', piscine: 'Avec piscine', route: 'Le plus proche' };
export function montrerClubs(cles, tri = 'valeur') {
  const arg = (m) => somme(m).cad ?? somme(m).mxn;
  let l = cles.map((c) => tous().get(c)).filter(Boolean).map((o, i) => ({ o, i, m: miseClub(o.x.club, usd()), p: plageDe(o), t: distance(o) }));
  if (tri === 'piscine') l = l.filter((x) => x.o.x.club.piscine); if (tri === 'perdu') l = l.filter((x) => x.m?.perdu != null);
  l.sort((a, b) => ({ prix: (a.m?.mise ?? 1e9) - (b.m?.mise ?? 1e9), perdu: a.m?.perdu - b.m?.perdu, mer: (b.p?.note ?? -1) - (a.p?.note ?? -1), route: a.t.km - b.t.km })[tri] || a.i - b.i);
  const mot = ({ o, m, p }) => { const a = ambianceClub(o.x.club); return [a && `Ambiance ${a}`, o.x.club.piscine && 'piscine', p?.note != null && `plage ${p.note} sur 100`].filter(Boolean).join(', '); };
  feuille(() => h`<div class="fiche">${tete('Les beach clubs', 'Ce qu’un adulte doit dépenser pour s’installer, et ce qui n’est pas rendu en consommation.')}
    <div class="puces" role="group" aria-label="Trier">${Object.entries(TRIC).map(([k, n]) => puce('clubs', `${cles.join('|')}#${k}`, n, k === tri))}</div>
    <ul class="liste clubs">${l.map((x) => h`<li><button data-a="fiche" data-v="${x.o.cle}"><span><b>${x.o.nom}</b><span class="petit">${x.o.region}. ${mot(x)}</span></span><span class="somme">${x.m ? (x.m.mise ? arg(x.m.mise) : 'Sans minimum') : h`<em class="nv">Non vérifié</em>`}${x.m?.mise ? h`<span class="mini">${x.m.perdu == null ? 'retour inconnu' : x.m.perdu ? `${arg(x.m.perdu)} perdus` : 'tout se consomme'}</span>` : ''}</span></button></li>`)}</ul>
    <p class="mini">« Sans minimum » : on paie seulement ce qu’on commande. Plage notée aujourd’hui à la plage voisine. Une piscine absente n’est pas mentionnée par nos sources.</p></div>`, 'Beach clubs', { cle: 'clubs' });
}
export function retirerComparaison(c) { E.compare = E.compare.filter((x) => x !== c); sauver('compare'); montrerComparaison(); }
