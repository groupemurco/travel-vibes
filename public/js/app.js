import { DESTINATION } from './destination.js';
import { D, garder, chargerBase, chargerReste, majMeteo, majHeures, majTaux, meteoEnVol, isoJour, relire, traduire } from './donnees.js';
import { E, sauver, position, region, tous, dresserDoucement, trouver, contexte, consolider, coutFamille, reindexer, nbFiltres, RAPIDES } from './etat.js';
import { suivreVersion } from './version.js';
import { ouvrirGoogle, regler, reglerCle, garderTrouvaille, trouvailles } from './google.js';
import { chercherAutour, decouvrir, ouvrirTrouvaille, voirAutour, autourArrive } from './decouvrir.js';
import { h, $, icone, feuille, feuilleOuverte, fermer, preparerFeuille, tete, dire, nb, capital, jourCourt, jourLong } from './ui.js';
import { ETATS, REGIONS, regionDe, fmtKm, fuseau, distanceKm } from './geo.js';
import { norm, repondre, itineraire } from './assistant.js';
import { chercherVilles } from './villes.js';
import { local } from './heures.js';
import { versIcs } from './ics.js';
import * as V from './vues.js';
import { accueil, formProfil, ligneCourte, recherche, resultats } from './accueil.js';
import { ligne } from './listes.js';
import { APPAREIL } from './appareil.js';
import { propre as profilPropre, profil, reglerProfil, texteAge } from './profil.js';
import { vignetteAmbiance } from './images.js';
import { emplacement } from './emplacement.js';
import { autreEtape, etapesAGarder, ouvrirJournee, reglerJournee } from './journee.js';
import { lienPartage, lire as lirePartage } from './partage.js';
import { depense, POSTES, relireDepenses } from './depenses.js';
import { agrandir, creditArrive } from './decision.js';
import { allerSection, cartesArrivees, meteoArrivee, ouvrirFiche } from './fiches.js';
import * as C from './carte.js';
import { chercherZone } from './zone.js';
import { NIVEAUX } from './score.js';
import { evenementDe, ouvrirEvenement } from './agenda.js';
import { ajouterPhotos, chargerPhotos, nbPhotos, photosDeMoi, rentrerPhotos, retirerPhoto, sortirPhotos } from './mesphotos.js';
import { reglerPhotos } from './reseau.js';

let toi = null; // « Pour toi » arrive au premier toucher, puis reste en mémoire.
function pageToi() { if (toi) return toi.vue(); pourtoi((m) => { toi = m; if (page() === 'pourtoi') dessiner(); }); return h`<p class="attente" role="status">Le guide prépare tes idées…</p>`; }
const VUES = { accueil, chercher: recherche, destination: V.destination, explorer: V.explorer, carte: V.surcarte, plages: V.plages, activites: V.activites, restos: V.restos, palmares: V.palmares, commerces: V.commerces, reservables: V.reservables, decouvrir: () => decouvrir(V.segments), plan: V.plan, pratique: V.pratique, assistant: V.assistant, pourtoi: pageToi };
const ONG = [['accueil', 'Accueil'], ['carte', 'Carte'], ['explorer', 'Explorer'], ['plan', 'Planifier'], ['pratique', 'Pratique']];
const EXP = ['destination', 'plages', 'activites', 'restos', 'palmares', 'commerces', 'reservables', 'decouvrir'];
const ALIAS = { planifier: 'plan', restaurants: 'restos', nouveaux: 'decouvrir', aujourdhui: 'accueil' };
const page = () => { const p = location.hash.slice(1); return VUES[p] ? p : ALIAS[p] ?? 'accueil'; };
let courante = null, cible = null; // cible : section à garder à l'écran pendant que sa page se remplit, jusqu'au premier geste.
const fiche = (cle, j = 0) => { const o = tous().get(cle); if (o) ouvrirFiche(o, +j); else dire('Ce lieu n’est plus dans les données.'); };

const RANGS_H = 'main .puces, main .cartes, main .rail';
let peint = ''; const ecrits = {};
const ecrire = (z, t) => { if (ecrits[z] !== `${t}`) $(z).innerHTML = ecrits[z] = `${t}`; };
// À l'accueil, seules les sections qui ont changé sont remplacées : la grande photo ne clignote pas quand la météo arrive.
function remplacer(v, texte) {
  const m = document.createElement('template'); m.innerHTML = texte; const a = [...v.childNodes], b = [...m.content.childNodes]; let i = 0, f = 0;
  while (i < a.length && i < b.length && a[i].isEqualNode(b[i])) i++;
  while (f < a.length - i && f < b.length - i && a.at(-1 - f).isEqualNode(b.at(-1 - f))) f++;
  const suite = f ? a[a.length - f] : null; a.slice(i, a.length - f).forEach((x) => x.remove()); b.slice(i, b.length - f).forEach((x) => v.insertBefore(x, suite));
}
function dessiner(haut = false, auto = false) {
  const p = page(), pos = position();
  ecrire('#entete', h`<button class="ou" data-a="lieu" aria-label="Autour de ${pos.nom}. ${pos.note}. Changer"><span>${pos.gps ? 'Autour de toi' : 'Autour de'}</span><b>${pos.nom}${icone('fleche')}</b></button><button class="loupe" data-a="aller" data-v="chercher">${icone('loupe')}<span>Chercher, demander</span></button><button class="rond sos" data-a="sos" aria-label="Urgences">SOS</button>`);
  ecrire('#onglets', h`${ONG.map(([v, t]) => { const on = v === p || (v === 'accueil' && p === 'pourtoi') || (v === 'explorer' && EXP.includes(p)); return h`<button data-a="aller" data-v="${v}" ${on ? h`aria-current="page"` : ''}>${icone(v)}${t}</button>`; })}`);
  const y = scrollY, defil = [...document.querySelectorAll(RANGS_H)].map((e) => e.scrollLeft), ouverts = [...document.querySelectorAll('main details')].map((d) => d.open);
  const page1 = String(VUES[p]()), pareil = auto && !haut && courante === p && page1 === peint; // Une donnée relue sans changement ne redessine rien : la page ne tremble pas et la pile s'use moins.
  if (pareil) { if (p === 'carte') C.majCarte(); chargerMeteo(); return; }
  peint = page1; if (auto && !haut && courante === p && p === 'accueil') remplacer($('#vue'), page1); else $('#vue').innerHTML = page1;
  document.body.dataset.page = p;
  if (p === 'carte') { C.montrerCarte(apercu); if (choisie) apercu(choisie); else if (zone) montrerZone(); const z = $('.zone'); if (z) z.hidden = !bougee; } else { choisie = zone = null; bougee = false; C.cacherCarte(); }
  if (haut || courante !== p) { if (courante) scrollTo(0, 0); } else { document.querySelectorAll(RANGS_H).forEach((e, i) => { if (defil[i]) e.scrollLeft = defil[i]; }); document.querySelectorAll('main details').forEach((d, i) => { d.open = ouverts[i] ?? false; }); scrollTo(0, y); }
  document.querySelectorAll('main .puces, main .cartes').forEach((z) => { const b = z.querySelector('[aria-pressed=true]:last-of-type, [aria-pressed=true]'); if (b && (b.offsetLeft < z.scrollLeft || b.offsetLeft + b.offsetWidth > z.scrollLeft + z.clientWidth)) z.scrollLeft = b.offsetLeft - 60; });
  if (cible) $(cible)?.scrollIntoView({ block: 'start' });
  courante = p; chargerMeteo(); if (p === 'plages') traduirePresse();
}
// Demande la météo qui manque à l'écran : une autre région, un rayon plus large, toute la péninsule.
let voulue = null; // Une plage ouverte loin d'ici demande aussi sa prévision.
document.addEventListener('meteo-voulue', (e) => { voulue = e.detail; chargerMeteo(); });
document.addEventListener('endroit-ici', (e) => carnet((m) => m.formEndroit({ p: e.detail, note: 'Position prise là où tu as appuyé sur la carte.' })));
let relance = 0; // Après un refus ou une coupure, un seul nouvel essai est programmé à la fois.
function chargerMeteo(force = false) { const r = E.f.rp; return majMeteo(position(), (x) => x.id === voulue || page() === 'plages' && (r === '*' || (r && D.plages.find((y) => y.id === x.id)?.region === r)), force).then((ok) => { if (ok) { rafraichir(); meteoArrivee(); if (voulue) chargerMeteo(); } return ok; }).catch(() => { rafraichirErreur(); meteoArrivee(true); clearTimeout(relance); relance = setTimeout(() => { if (!document.hidden) chargerMeteo(); }, 185e3); return false; }); }
// Si le service hébergé n'a pas pu traduire un titre, le téléphone essaie une fois et garde le résultat.
let presse = false;
async function traduirePresse() {
  const l = (D.nouvelles?.articles ?? []).slice(0, 6).filter((a) => !a.fr && !E.titres[a.titre]); if (presse || !l.length || !navigator.onLine) return;
  presse = true; let n = 0; for (const a of l) try { E.titres[a.titre] = await traduire(a.titre, 'es|fr'); n++; } catch { break; }
  if (n) { E.titres = Object.fromEntries(Object.entries(E.titres).slice(-40)); sauver('titres'); if (page() === 'plages') rafraichir(); }
}
let erreurVue = false; const rafraichirErreur = () => { if (!erreurVue) { erreurVue = true; rafraichir(); } };
// Ne remplace pas l'écran pendant une saisie.
// Un réaffichage pendant que le doigt touche l'écran ferait disparaître le bouton visé : il attend que le doigt se lève.
let doigt = false, retenu = false;
const rafraichir = () => { if (doigt) { retenu = true; return; } const a = document.activeElement; if (!(a?.matches?.('main input, main textarea, main select'))) { dessiner(false, true); return; } const z = a.dataset.c === 'plat' && $('#tables'); if (z) z.innerHTML = String(V.tables()); };
const aller = async (v) => { await fermer(); if (['accueil', 'explorer'].includes(page())) E.depuis = page(); if (page() === v) dessiner(true); else location.hash = v; if (v === 'chercher') setTimeout(() => $('main input[type=search]')?.focus({ preventScroll: true }), 40); };

// Un point touché sur la carte montre d'abord un aperçu : la carte reste visible.
let choisie = null, zone = null, bougee = false; // zone : la partie de carte cherchée. bougee : la carte a été déplacée depuis.
document.addEventListener('carte-bougee', () => { bougee = true; const z = $('.zone'); if (z) z.hidden = false; });
function montrerZone() {
  const z = $('#apercu'), { l, guide, carte } = chercherZone(zone), n = l.length; if (!z) return;
  z.innerHTML = h`<div class="zoneboite"><div class="zt"><b>${n ? `${n} ${n > 1 ? 'lieux' : 'lieu'} ici` : 'Rien de connu ici'}</b>${n ? h`<button class="lien" data-a="zoneTout">Tout voir</button>` : ''}<button class="fermer" data-a="finZone" aria-label="Fermer la recherche">×</button></div>
    ${n ? h`<ul class="rail">${[...guide, ...carte].slice(0, 20).map(ligneCourte)}</ul>` : h`<p class="petit">${D.complet ? 'Éloigne un peu la carte ou change de genre.' : 'Les commerces se chargent encore. Réessaie dans un instant.'}</p>${nbFiltres() ? h`<button class="btn doux large" data-a="sansfiltre">Effacer les filtres</button>` : ''}`}</div>`;
  // Les boutons de la carte se posent juste au-dessus, quelle que soit la taille du texte.
  document.body.style.setProperty('--zone', `${Math.round(innerHeight - z.getBoundingClientRect().top + 8)}px`);
}
function feuilleZone() {
  const { centre, guide, carte } = chercherZone(zone), r = regionDe(centre), bloc = (t, l, max) => (l.length ? h`<section><h3>${t}</h3><ul class="liste">${l.slice(0, max).map(ligneCourte)}</ul>${l.length > max ? h`<p class="petit">Et ${l.length - max} autres. Rapproche la carte pour les voir.</p>` : ''}</section>` : '');
  feuille(h`<div class="fiche">${tete('Dans cette zone', r ? `Près de ${r}, du centre de la carte vers les bords.` : 'Du centre de la carte vers les bords.')}${bloc('Dans le guide', guide, 40)}${bloc('Aussi sur la carte libre', carte, 30)}<button class="btn doux large" data-a="ville" data-v="${centre.lat.toFixed(5)}|${centre.lon.toFixed(5)}|${r ? `Zone de ${r}` : 'Zone de la carte'}">Placer tout le guide ici</button></div>`, 'Dans cette zone');
}
function apercu(cle) {
  choisie = cle; zone = null; const o = cle && tous().get(cle), z = $('#apercu'); if (!z) return;
  z.innerHTML = o ? h`<div class="choisi"><ul class="liste">${ligneCourte(o)}</ul><button class="fermer" data-a="finApercu" aria-label="Fermer l’aperçu">×</button></div>` : '';
}
// Ces deux écrans se chargent au premier toucher : l'accueil reste rapide, et le mode hors ligne les garde aussi.
const plusTard = (charger) => (f) => charger().then(f, () => dire('Cette page ne s’ouvre pas. Vérifie ta connexion, puis réessaie.')); // Seul le chargement est excusé : une vraie erreur reste visible.
const comparaison = plusTard(() => import('./comparer.js')), chemin = plusTard(() => import('./chemin.js')), carnet = plusTard(() => import('./carnet.js')), pourtoi = plusTard(() => import('./pourtoi.js'));
function demander(q) {
  q = q.trim().slice(0, 300); if (!q) return;
  E.conv.push({ q }, { r: repondre(q, contexte()) }); E.conv = E.conv.slice(-20);
  const c = E.conv.at(-1).r.cartes?.[0], o = c && E.conv.at(-1).r.cartes.length === 1 && trouver(c.type, c.id); if (o) E.dernier = { type: o.type, x: o.x };
  if (page() !== 'assistant') aller('assistant'); else dessiner();
  const nv = E.conv.at(-1).r; if (nv.chemin || (nv.comparer && !nv.cartes.length)) setTimeout(() => (nv.chemin ? A.cheminNom(nv.chemin) : A.comparer(nv.comparer.join('|'))), 120);
  if (E.conv.at(-1).r.journee) setTimeout(() => ouvrirJournee(E.conv.at(-1).r.journee), 120);
  setTimeout(() => { const b = document.querySelectorAll('.bulle.moi2'); if (b.length < 2) scrollTo(0, 0); else { b[b.length - 1].scrollIntoView({ block: 'start' }); scrollBy(0, -90); } }, 60);
}
function formSortie(s) {
  feuille(h`<div class="fiche">${tete(s.nouveau ? 'Nouvelle sortie' : s.titre)}<form class="pile" data-f="sortie" data-k="${s.id}">
    <label class="champ">Titre<input name="titre" required maxlength="80" value="${s.titre}"></label>
    <div class="deux"><label class="champ">Date<input type="date" name="date" required value="${s.date}"></label><label class="champ">Heure<input type="time" name="heure" required value="${s.heure}"></label></div>
    <div class="deux"><label class="champ">Budget en pesos<input name="budget" inputmode="numeric" value="${s.budget}"></label><label class="champ">Rappel<select name="rappel">${[[30, '30 min avant'], [60, '1 h avant'], [120, '2 h avant'], [180, '3 h avant']].map(([v, t]) => h`<option value="${v}" ${+s.rappel === v ? h`selected` : ''}>${t}</option>`)}</select></label></div>
    <label class="champ">Réservation ou billets<input name="reservation" value="${s.reservation}" placeholder="Numéro, nom, heure"></label><label class="champ">Notes<textarea name="note">${s.note}</textarea></label>
    <label class="champ">À apporter, un article par ligne<textarea name="apporter">${(s.apporter ?? []).map((x) => x.t).join('\n')}</textarea></label><button class="btn">Enregistrer la sortie</button></form>
    ${!s.nouveau && s.apporter?.length ? h`<div><h3>Cocher ce qui est prêt</h3>${s.apporter.map((x, i) => h`<label class="coche ${x.ok ? 'fait' : ''}"><input type="checkbox" data-c="pret" data-k="${s.id}" data-i="${i}" ${x.ok ? h`checked` : ''}><span>${x.t}</span></label>`)}</div>` : ''}
    ${s.nouveau ? '' : h`<button class="btn doux" data-a="supprimer" data-v="${s.id}">Supprimer cette sortie</button>`}</div>`, 'Sortie');
}
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
let brouillon = null;
function depuis(o, date, heure) {
  const x = o.x, act = o.type === 'activite';
  return { id: uid(), titre: o.nom, ref: o.cle, date: date ?? isoJour(1), heure: heure ?? (o.type === 'resto' ? '17:00' : '09:00'), minutes: 120, lat: o.lat, lon: o.lon, lieu: `${o.nom}, ${o.region ?? ''}`, budget: act ? coutFamille(x) || '' : '', rappel: 60, reservation: '', note: act ? [x.reservation, x.horaires?.v && `Heures : ${x.horaires.v}`].filter(Boolean).join('. ') : '', apporter: (act ? x.equipement : o.type === 'plage' ? ['Vêtement anti-UV et chapeau', 'Couches de baignade', 'Gilet de flottaison pour enfant', 'Serviettes', 'Eau et collations', 'Parasol'] : []).map((t) => ({ t, ok: false })) };
}
// Ajoute au plan ce qui n'y est pas déjà. Un lieu inconnu de ce guide est ignoré.
function ajouterSorties(l) {
  let n = 0; for (const [date, heure, cle, y] of l) { const x = y === 1 ? null : y, autre = y; const o = tous().get(cle); if (!o || E.sorties.some((s) => s.ref === cle && s.date === date)) continue; const s = depuis(o, date, heure); if (x) { s.minutes = x.minutes; if (x.cout) s.budget = x.cout; }
    const z = x?.fuseau ?? (autre === 1 ? DESTINATION.limite.ouest : null); if (z && z !== DESTINATION.fuseau) s.fuseau = z; E.sorties.push(s); n++; }
  return n;
}
async function envoyerLien(titre, x) {
  const url = lienPartage(x, `${location.origin}${location.pathname}`);
  try { if (navigator.share) await navigator.share({ title: titre, text: titre, url }); else { await navigator.clipboard.writeText(url); dire('Lien copié. Il contient les lieux, les dates et les heures, rien d’autre.'); } } catch (e) { if (e.name !== 'AbortError') dire('Le partage n’est pas disponible ici.'); }
}
let recu = null;
function montrerPartage(x) {
  recu = x; const s = x.s.map(([d, hr, c]) => [d, hr, tous().get(c)]).filter((y) => y[2]).sort((a, b) => (a[0] + a[1]).localeCompare(b[0] + b[1])), f = x.f.map((c) => tous().get(c)).filter(Boolean), perdus = x.s.length + x.f.length - s.length - f.length;
  feuille(h`<div class="fiche">${tete('On t’a envoyé des idées', 'Rien n’est ajouté sans ton accord.')}${s.length ? h`<div><h3>Le plan</h3><ul class="liste">${s.map(([d, hr, o]) => h`<li><button class="ligne sans" data-a="fiche" data-v="${o.cle}"><span><h3>${o.nom}</h3><p class="petit">${capital(jourLong(d))}, ${hr.replace(':', ' h ')}. ${o.region ?? ''}</p></span></button></li>`)}</ul></div>` : ''}${f.length ? h`<div><h3>Des favoris</h3><ul class="liste compacte">${f.map((o) => ligneCourte(o))}</ul></div>` : ''}${perdus ? h`<p class="petit">${perdus} lieu${perdus > 1 ? 'x' : ''} de ce lien ${perdus > 1 ? 'ne sont' : 'n’est'} pas dans ta version du guide.</p>` : ''}${s.length + f.length ? h`<button class="btn" data-a="accepterPartage">Ajouter à mon guide</button>` : ''}</div>`, 'Idées reçues', { cle: 'recu' });
}
function formDepense(d) {
  const x = d ?? { id: '', date: isoJour(0), montant: '', devise: 'MXN', poste: 'repas', note: '' }, o = (l, v) => l.map(([k, t]) => h`<option value="${k}" ${k === v ? h`selected` : ''}>${t}</option>`);
  feuille(h`<div class="fiche">${tete(d ? 'Modifier la dépense' : 'Noter une dépense')}<form class="pile" data-f="depense" data-k="${x.id}"><div class="deux"><label class="champ">Montant<input name="montant" inputmode="decimal" autocomplete="off" required value="${x.montant}"></label><label class="champ">Devise<select name="devise">${o([['MXN', 'Pesos'], ['CAD', 'Dollars CA']], x.devise)}</select></label></div>
    <div class="deux"><label class="champ">Pour<select name="poste">${o(Object.entries(POSTES), x.poste)}</select></label><label class="champ">Jour<input type="date" name="date" required value="${x.date}"></label></div><label class="champ">Note, facultative<input name="note" maxlength="80" value="${x.note}"></label><button class="btn">Enregistrer</button></form>${d ? h`<button class="btn doux" data-a="effacerDepense" data-v="${d.id}">Effacer cette dépense</button>` : ''}</div>`, 'Dépense');
}
async function partager(contenu, nom, type, secours) {
  const f = new File([].concat(contenu), nom, { type });
  if (navigator.canShare?.({ files: [f] })) { try { await navigator.share({ files: [f] }); return; } catch (e) { if (e.name === 'AbortError') return; } }
  const u = URL.createObjectURL(f), a = Object.assign(document.createElement('a'), { href: u, download: nom }); a.click(); setTimeout(() => URL.revokeObjectURL(u), 30000); dire(secours);
}
function feuilleLieu() {
  const g = E.gpsEtat;
  feuille(h`<div class="fiche">${tete('Où es-tu ?', 'Les distances et les suggestions partent d’ici.')}<button class="btn" data-a="gps">Utiliser ma position GPS</button>
    ${g === 'refuse' ? h`<p class="alerte">Le GPS est refusé. ${APPAREIL === 'android' ? 'Dans Chrome, ouvre le menu, Paramètres, Paramètres des sites, Position, puis autorise ce guide.' : 'Dans Réglages, ouvre Confidentialité, Service de localisation, puis Sites Safari, et choisis « Lorsque l’app est active ».'}</p>` : E.gps && !regionDe(E.gps) ? h`<p class="alerte">Le GPS fonctionne, mais tu es loin de la région. Il prendra le relais tout seul à ton arrivée.</p>` : ''}
    <div class="pile"><label class="champ">Chercher une ville, un village ou un quartier<input type="search" data-c="ville" placeholder="Izamal, Chiquilá, Xcalak…" autocomplete="off" autocorrect="off" enterkeyhint="search"></label><div id="villes" aria-live="polite"></div></div>
    <div class="pile"><h3>Choisir une destination</h3>${ETATS.map((e) => h`<div><p class="petit">${e}</p><div class="rangee" style="margin-top:.375rem">${REGIONS.filter((r) => r.etat === e).map((r) => h`<button class="puce" data-a="region" data-v="${r.nom}" aria-pressed="${E.choix === r.nom}">${r.nom}</button>`)}</div></div>`)}</div>
    <div class="pile"><h3>La maison</h3><p class="petit">${E.maison ? 'Enregistrée sur cet appareil. Elle sert de départ quand le GPS est absent.' : 'Enregistre-la une fois sur place. Elle reste sur cet appareil.'}</p><div class="rangee">${E.gps ? h`<button class="btn doux" data-a="maison" data-v="gps">Je suis à la maison</button>` : ''}<button class="btn doux" data-a="maison" data-v="carte">Utiliser le centre de la carte</button>${E.maison ? h`<button class="btn doux" data-a="maison" data-v="">Effacer la maison</button>` : ''}</div></div></div>`, 'Position');
}
function feuilleFiltres() {
  const f = E.filtres, o = (v, t, k) => h`<option value="${v}" ${+(f[k] ?? 0) === v ? h`selected` : ''}>${t}</option>`;
  feuille(h`<div class="fiche">${tete('Filtres', 'Pour la carte et toutes les listes')}<label class="champ">Distance<select data-c="filtre" data-k="km">${[[0, 'Sans limite'], [2, '2 km'], [5, '5 km'], [15, '15 km'], [50, '50 km']].map(([v, t]) => o(v, t, 'km'))}</select></label>
  <label class="champ">Prix maximum<select data-c="filtre" data-k="prix">${[[0, 'Tous les prix'], [1, 'Prix doux'], [2, 'Prix modéré'], [3, 'Prix élevé']].map(([v, t]) => o(v, t, 'prix'))}</select></label>
  <label class="champ">Qualité minimum<select data-c="filtre" data-k="qualite">${[[0, 'Toutes'], [40, '40 sur 100'], [60, '60 sur 100'], [80, '80 sur 100']].map(([v, t]) => o(v, t, 'qualite'))}</select></label>
  ${Object.entries(RAPIDES).map(([k, [n]]) => h`<label class="coche"><input type="checkbox" data-c="filtre" data-k="${k}" ${f[k] ? h`checked` : ''}><span>${n}${k === 'ouvert' ? ', selon l’horaire publié' : ''}</span></label>`)}<p class="mini">Un lieu sans prix, sans note ou sans horaire connu disparaît quand tu utilises le filtre correspondant.</p>
  <div class="rangee"><button class="btn" data-a="fermer">Voir les résultats</button><button class="btn doux" data-a="sansfiltre">Tout effacer</button></div></div>`, 'Filtres');
}
function feuilleItineraire() {
  feuille(h`<div class="fiche">${tete('Créer un itinéraire', 'Une sortie le matin, la sieste, puis une plus courte.')}<form class="pile" data-f="itineraire"><label class="champ">Région<select name="r">${V.optRegions(region())}</select></label><div class="deux"><label class="champ">Premier jour<input type="date" name="d" required min="${isoJour(0)}" value="${isoJour(1)}"></label><label class="champ">Durée<select name="n">${[1, 2, 3, 4, 5].map((n) => h`<option value="${n}" ${n === 3 ? h`selected` : ''}>${n} jour${n > 1 ? 's' : ''}</option>`)}</select></label></div><button class="btn">Proposer un itinéraire</button></form></div>`, 'Itinéraire');
}
const enr = (msg, ...k) => { const ok = sauver(...k); if (k.some((x) => ['favoris', 'visites', 'notes', 'signalements', 'masques'].includes(x))) consolider(); dire(ok ? msg : 'Enregistrement impossible : la mémoire de l’appareil est pleine.'); };

// Une destination choisie s'ouvre tout de suite, sauf depuis la carte qui se déplace elle-même.
const voirDestination = () => { if (page() === 'carte') dessiner(true); else aller('destination'); };
let annulable = null; // Le dernier lieu masqué, tant que son avis est à l'écran.
const revoir = (v) => { const k = feuilleOuverte(); if (k === 'surprise') pourtoi((m) => m.montrerSurprise(false)); else if (k) fiche(v); };
const A = {
  rayon: (v) => { E.rayon = +v; sauver('rayon'); dessiner(); },
  tout: (v) => { E.f.rang = ''; A.raccourci(v); },
  traduireFiche: async (v, b) => { const o = tous().get(v), z = $('#desc'); b.disabled = true; b.textContent = 'Traduction…'; try { z.textContent = await traduire(o.x.d, 'en|fr'); z.removeAttribute('lang'); b.outerHTML = h`<p class="mini">Traduction automatique de l’anglais.</p>`; } catch { b.disabled = false; b.textContent = 'La traduction ne répond pas. Réessayer'; } },
  aller: aller, fermer, fiche: (v, b) => fiche(v, b.dataset.j), lieu: feuilleLieu, filtres: feuilleFiltres, itineraire: feuilleItineraire, question: demander,
  sos: () => feuille(h`<div class="fiche">${tete('Urgences', 'Touche un numéro pour appeler.')}<div>${V.tels(D.urgences.numeros)}</div><div><h3>Soins les plus proches</h3><ul class="liste">${V.procheDe(['hopital', 'clinique'], 4).map((o) => ligne(o))}</ul></div></div>`, 'Urgences'),
  jour: (v) => { E.jour = +v; dessiner(); }, f: (v) => { const i = v.indexOf(':'), k = v.slice(0, i), x = v.slice(i + 1); E.f[k] = E.f[k] === x && k !== 'com' ? '' : x; if (k === 'u') E.f.fu = ''; dessiner(); }, // Toucher la carte active la retire.
  regler: (v) => { const [k, x] = v.split(':'); E.f[k] = x; dessiner(); }, besoin: (v) => { const l = (E.f.b ?? '').split(',').filter(Boolean); E.f.b = (l.includes(v) ? l.filter((x) => x !== v) : [...l, v]).join(','); dessiner(); },
  groupe: (v) => { E.f.groupe = v; dessiner(); if (['tresors', 'incontournables'].includes(v) && C.carte?.getZoom() > 9) C.centrer(position(), 9); }, centrer: () => { if (!E.gps) demarrerGps(true); C.centrerMoi(); },
  sansfiltre: () => { E.filtres = {}; fermer(); dessiner(); }, rapide: (v) => { E.filtres[v] = !E.filtres[v]; dessiner(); },
  zone: () => { zone = C.bornesCarte(); if (!zone) return; choisie = null; C.choisir(''); bougee = false; $('.zone').hidden = true; montrerZone(); }, zoneTout: feuilleZone, finZone: () => { zone = null; $('#apercu').innerHTML = ''; },
  gps: () => { E.choix = null; sauver('choix'); demarrerGps(true); fermer(); dessiner(); },
  ville: (v) => { const [lat, lon, ...n] = v.split('|'); E.choix = { lat: +lat, lon: +lon, nom: n.join('|') }; sauver('choix'); fermer(); if (C.carte) C.centrer(position(), 13); voirDestination(); majHeures(position()).then(rafraichir).catch(() => {}); },
  region: (v) => { E.choix = E.choix === v ? null : v; sauver('choix'); fermer(); if (C.carte && E.choix) C.centrer(position(), 12); voirDestination(); majHeures(position()).then(rafraichir).catch(() => {}); },
  maison: (v) => { if (v === 'gps') E.maison = { lat: E.gps.lat, lon: E.gps.lon }; else if (v === 'carte') { if (!C.carte) { fermer(); aller('carte'); dire('Place la maison au centre de la carte, puis reviens ici.'); return; } const c = C.carte.getCenter(); E.maison = { lat: c.lat, lon: c.lng }; } else E.maison = null; fermer(); enr(E.maison ? 'Maison enregistrée sur cet appareil.' : 'Maison effacée.', 'maison'); dessiner(); },
  favori: (v, b) => { const on = !E.favoris.has(v); if (on) E.favoris.add(v); else E.favoris.delete(v); enr(on ? 'Gardé. Tu le retrouves dans Planifier.' : 'Retiré de tes favoris.', 'favoris'); document.querySelectorAll('[data-a="favori"]').forEach((x) => { if (x.dataset.v === v) { x.classList.toggle('on', on); x.setAttribute('aria-pressed', on); } }); if (on) b.classList.add('bat'); if (page() === 'plan') dessiner(); },
  section: allerSection, finApercu: () => { C.choisir(''); apercu(null); },
  raccourci: (v) => { const [p, f = ''] = v.split('|'); if (p === 'activites') Object.assign(E.f, { u: '', fu: '', type: '', b: '', plus: '', ev: '', evt: '' }); if (p === 'restos') E.f.qr = ''; E.f.affiner = ''; for (const x of f.split(';')) { const i = x.indexOf(':'); if (i > 0) E.f[x.slice(0, i)] = x.slice(i + 1); } aller(p); },
  comparer: (v) => comparaison((m) => m.ajouterComparaison(v.split('|'))), clubs: (v) => { const [c, t] = v.split('#'); comparaison((m) => m.montrerClubs(c.split('|'), t)); }, compareRetirer: (v) => comparaison((m) => m.retirerComparaison(v)),
  chemin: (v) => { const o = tous().get(v); chemin((R) => R.ouvrirChemin(o, o.nom)); }, cheminVers: (v) => { const [lat, lon, nom] = v.split('|'); chemin((R) => R.ouvrirChemin({ lat: +lat, lon: +lon }, nom)); }, cheminNom: (v) => { const r = REGIONS.find((x) => x.nom === v); chemin((R) => R.ouvrirChemin(r, r.nom)); },
  cheminOu: () => { const p = E.gps && regionDe(E.gps) ? E.gps : position(); chemin((R) => R.choisirDestination(REGIONS.filter((r) => distanceKm(p, r) > 15))); }, cheminTheme: (v) => chemin((R) => R.regler('theme', v)), cheminMax: (v) => chemin((R) => R.regler('max', v)), cheminArret: (v) => chemin((R) => R.basculerArret(v)),
  evenement: ouvrirEvenement,
  planifierEvt: (v) => { const e = evenementDe(v), z = e.lat == null ? DESTINATION.fuseau : fuseau(e); brouillon = { id: uid(), titre: e.nom, date: e.date, heure: e.heure ?? '18:00', minutes: 120, lat: e.lat, lon: e.lon, lieu: e.region ? `${e.lieu}, ${e.region}` : e.lieu, budget: '', rappel: 120, reservation: '', note: e.sur ? '' : 'Date à confirmer', apporter: [], ...(z !== DESTINATION.fuseau && { fuseau: z }), nouveau: true }; formSortie(brouillon); },
  copierPosition: async (v) => { try { await navigator.clipboard.writeText(emplacement(tous().get(v)).copie); dire('Copié. Colle-le dans la recherche de ton GPS.'); } catch { dire('La copie n’est pas permise ici. Garde le doigt sur la position pour la sélectionner.'); } },
  partager: async (v) => { const o = tous().get(v), url = o.perso ? `https://www.google.com/maps/search/?api=1&query=${o.lat},${o.lon}` : `${location.origin}${location.pathname}?lieu=${encodeURIComponent(v)}`; try { if (navigator.share) await navigator.share({ title: o.nom, text: `${o.nom}, ${o.region ?? ''}`, url }); else { await navigator.clipboard.writeText(url); dire('Lien copié.'); } } catch (e) { if (e.name !== 'AbortError') dire('Le partage n’est pas disponible ici.'); } },
  profil: () => feuille(formProfil, 'Profil'),
  pas: (v) => { const [k, n] = v.split('|'), p = profil(); reglerProfil(k === 'adultes' ? { adultes: p.adultes + +n } : { enfants: +n > 0 ? [...p.enfants, 2] : p.enfants.slice(0, -1) }); feuille(formProfil, 'Profil'); },
  gout: (v) => { const g = profil().gouts; reglerProfil({ gouts: g.includes(v) ? g.filter((x) => x !== v) : [...g, v] }); feuille(formProfil, 'Profil'); },
  profilPret: async () => { const ok = reglerProfil({ pret: true }); await fermer(); dire(ok ? 'C’est noté. Les prix et les idées suivent.' : 'Enregistrement impossible : la mémoire de l’appareil est pleine.'); dessiner(); },
  visite: (v) => { if (E.visites[v]) delete E.visites[v]; else E.visites[v] = isoJour(0); enr(E.visites[v] ? 'Visité. Ajoute tes étoiles si tu veux.' : 'Visite retirée.', 'visites'); revoir(v); dessiner(); },
  // Une étoile touchée deux fois s'enlève. Une note vaut une visite.
  noter: (v) => { const [c, n] = v.split('|'), a = E.notes[c] ?? {}; if (a.q === +n) { const { q, ...r } = a; if (r.f || r.p || r.t) E.notes[c] = r; else delete E.notes[c]; } else { E.notes[c] = { ...a, q: +n, date: isoJour(0) }; E.visites[c] ??= isoJour(0); } const appris = profil().apprendre; enr(a.q === +n ? 'Note retirée.' : +n >= 4 && appris ? 'Noté. Le guide proposera plus d’endroits de ce genre.' : +n <= 2 && appris ? 'Noté. Le guide proposera moins ce genre d’endroit.' : 'Noté.', 'notes', 'visites'); revoir(c); dessiner(); },
  masquer: async (v) => { const on = !E.masques[v]; if (on) E.masques[v] = isoJour(0); else delete E.masques[v]; enr(on ? 'Masqué.' : 'De retour dans le guide.', 'masques'); if (on) { if (feuilleOuverte() === 'surprise') { pourtoi((m) => m.montrerSurprise()); dessiner(); } else { await fermer(); dessiner(); } dire('Masqué. Le guide ne le proposera plus.', ['demasquer', 'Annuler']); annulable = v; } else { revoir(v); dessiner(); } },
  demasquer: () => { if (annulable) A.masquer(annulable); annulable = null; },
  humeur: (v) => { E.humeur = E.humeur?.v === v && E.humeur.jour === isoJour(0) ? null : { v, jour: isoJour(0) }; sauver('humeur'); dessiner(); },
  surprise: () => pourtoi((m) => { m.montrerSurprise(); $('#feuille').scrollTop = 0; }),
  oublier: (v) => { reglerProfil({ sauf: v ? [...profil().sauf, v] : [] }); dire(v ? 'Oublié. Tes favoris et tes notes restent.' : 'Tout est repris en compte.'); dessiner(); },
  apprendre: () => { const on = !profil().apprendre; reglerProfil({ apprendre: on }); dire(on ? 'Le guide apprend de tes gestes.' : 'Le guide n’apprend plus de tes gestes.'); dessiner(); },
  plat: (v) => { const p = profil().plats, on = p.some((x) => norm(x) === norm(v)); reglerProfil({ plats: on ? p.filter((x) => norm(x) !== norm(v)) : [...p, v] }); if (feuilleOuverte() === 'Profil') feuille(formProfil, 'Profil'); else dire(on ? 'Retiré de tes plats préférés.' : 'Ajouté à tes plats préférés.'); dessiner(); },
  rappel: () => pourtoi(async (m) => { dire(await m.basculerRappel()); dessiner(); }),
  ancre: (v) => { cible = v; aller('pourtoi'); },
  observer: (v, b) => { const n = +b.dataset.n; E.observations = [...E.observations.filter((o) => o.plage !== v), { plage: v, niveau: n, date: new Date().toISOString() }].slice(-60); enr(`Noté : sargasses ${NIVEAUX[n].toLowerCase()}. La note est à jour.`, 'observations'); fiche(`plage:${v}`); dessiner(); },
  surcarte: async (v) => { const o = tous().get(v); await fermer(); if (o.type === 'lieu') E.f.groupe = Object.keys(C.GROUPES).find((g) => g !== 'essentiel' && C.GROUPES[g][1](o)) ?? 'essentiel'; C.centrer(o, 15); await aller('carte'); choisie = v; setTimeout(() => { apercu(v); C.choisir(v); }, 60); },
  planifier: (v) => { brouillon = { ...depuis(tous().get(v)), nouveau: true }; formSortie(brouillon); },
  journee: (v) => { let r = {}; try { r = v ? JSON.parse(v) : {}; } catch { /* réglages par défaut */ } ouvrirJournee(v || page() !== 'accueil' ? r : { ...(E.idee.jour != null && { jour: E.idee.jour }), budget: [0, 800, 1500, 3000, 6000].includes(E.idee.budget) ? E.idee.budget : 0 }); },
  autreEtape: (v) => { if (!autreEtape(v)) dire('Je n’ai rien d’autre qui tienne ici. Change l’heure ou le budget.'); },
  garderJournee: () => { const l = etapesAGarder(), n = ajouterSorties(l.map((x) => [x.date, x.heure, x.cle, x])); fermer(); aller('plan'); enr(n ? `${n} étape${n > 1 ? 's ajoutées' : ' ajoutée'} à ton plan.` : 'Cette journée est déjà dans ton plan.', 'sorties'); dessiner(); },
  partagerJournee: () => envoyerLien('Notre journée', { sorties: etapesAGarder().map((x) => ({ date: x.date, heure: x.heure, ref: x.cle, fuseau: x.fuseau })) }),
  partagerPlan: () => envoyerLien('Notre plan', { sorties: E.sorties.filter((s) => s.ref && s.date >= isoJour(0)) }),
  partagerFavoris: () => envoyerLien('Mes favoris', { favoris: [...E.favoris] }),
  accepterPartage: () => { const x = recu; if (!x) return; const n = ajouterSorties(x.s), av = E.favoris.size; x.f.filter((c) => tous().has(c)).forEach((c) => E.favoris.add(c)); const f = E.favoris.size - av; recu = null; fermer(); aller('plan'); enr(n + f ? `Ajouté : ${[n && `${n} sortie${n > 1 ? 's' : ''}`, f && `${f} favori${f > 1 ? 's' : ''}`].filter(Boolean).join(' et ')}.` : 'Tout est déjà dans ton plan.', 'sorties', 'favoris'); dessiner(); },
  depense: (v) => formDepense(E.depenses.find((d) => d.id === v)),
  effacerDepense: (v, b) => { if (b.dataset.sur) { E.depenses = E.depenses.filter((d) => d.id !== v); enr('Dépense effacée.', 'depenses'); fermer(); dessiner(); } else { b.dataset.sur = 1; b.textContent = 'Toucher encore pour effacer'; } },
  sortie: (v) => { const s = E.sorties.find((x) => x.id === v); brouillon = s ?? { id: uid(), titre: '', date: isoJour(1), heure: '09:00', minutes: 120, rappel: 60, budget: '', apporter: [], nouveau: true }; formSortie(brouillon); },
  supprimer: (v, b) => { if (b.dataset.sur) { E.sorties = E.sorties.filter((s) => s.id !== v); enr('Sortie supprimée.', 'sorties'); fermer(); dessiner(); } else { b.dataset.sur = 1; b.textContent = 'Toucher encore pour supprimer'; } },
  ajouterPlan: (v, b) => { const r = E.conv[+v]?.r ?? E.itin; let n = 0; for (const j of r.plan) { const d = isoJour(j.jour); for (const [t, x, hr] of [[j.matin?.type ?? 'activite', j.matin, '09:00'], [j.apresMidi?.type ?? 'activite', j.apresMidi, '15:30'], ['resto', j.repas, '17:30']]) if (x) { E.sorties.push(depuis(trouver(t, x.id), d, hr)); n++; } } enr(`${n} sorties ajoutées.`, 'sorties'); b.disabled = true; fermer(); aller('plan'); },
  ics: () => partager(versIcs(E.sorties.filter((s) => s.date >= isoJour(0)).map((s) => ({ ...s, note: [s.note, s.budget && `Budget : ${s.budget} MXN`].filter(Boolean).join('\n') }))), 'sorties.ics', 'text/calendar', 'Ouvre le fichier sorties.ics pour l’ajouter à ton calendrier.'),
  decocher: (v) => { E.listes[v].forEach((x) => { x.ok = false; }); sauver('listes'); dessiner(); },
  dire: (v) => { const s = window.speechSynthesis; if (!s) { dire('La lecture à voix haute n’est pas disponible ici.'); return; } s.cancel(); const u = new SpeechSynthesisUtterance(v); u.lang = 'es-MX'; u.rate = 0.9; const x = s.getVoices().find((k) => /^es[-_]MX/i.test(k.lang)) ?? s.getVoices().find((k) => /^es/i.test(k.lang)); if (x) u.voice = x; s.speak(u); },
  horsligne: async (v, b) => { const z = $('#hl'); if (!navigator.serviceWorker?.controller) { z.textContent = 'Ouvre l’application une deuxième fois, puis réessaie : l’accès hors ligne se met en place.'; return; } b.disabled = true; try { const r = await C.garderHorsLigne(position(), (i, n) => { z.textContent = `${i} morceaux sur ${n}…`; }); z.textContent = r.ok === r.total ? `Carte gardée, environ 10 km autour de ${position().nom}.` : `${r.ok} morceaux gardés sur ${r.total}. Réessaie avec une meilleure connexion.`; } catch { z.textContent = 'La carte n’a pas pu être gardée. Réessaie avec une connexion.'; } b.disabled = false; },
  neuve: () => location.reload(),
  etatDonnees: () => { cible = '#etat'; aller('pratique'); },
  installer: async () => { const i = E.invite; if (!i) return; E.invite = null; i.prompt(); await i.userChoice.catch(() => {}); dessiner(); },
  agrandir: (v, b) => agrandir(tous().get(v), +b.dataset.i), retour: () => history.back(),
  google: (v, b) => ouvrirGoogle(tous().get(v), b),
  autour: (v) => voirAutour(v), googleAutour: (v) => chercherAutour(...v.split('|')), googleLieu: ouvrirTrouvaille, googleRayon: (v) => { E.f.gkm = v; dessiner(); },
  googleRetirer: () => { reglerCle(null); dire('Clé retirée de cet appareil.'); dessiner(); },
  signaler: (v) => carnet((m) => m.formSignaler(tous().get(v))), envoyerSignalement: (v) => carnet((m) => m.merci(v)),
  retirerSignalement: (v) => { delete E.signalements[v]; enr('Signalement retiré.', 'signalements'); if ($('#feuille').open) fiche(v); dessiner(); },
  partagerSignalement: (v) => carnet(async (m) => { const t = m.texteSignalement(v); try { if (navigator.share) await navigator.share({ title: 'Correction pour Travel Vibes', text: t }); else { await navigator.clipboard.writeText(t); dire('Texte copié. Colle-le où tu veux.'); } } catch (e) { if (e.name !== 'AbortError') dire('Le partage n’est pas disponible ici.'); } }),
  endroit: (v) => carnet((m) => m.formEndroit({ id: v })),
  ouCarte: () => carnet((m) => { const c = C.carte?.getCenter(); if (c) m.poserPosition({ lat: c.lat, lon: c.lng }, 'Position prise au centre de la carte.'); }),
  ouGps: () => carnet((m) => { const z = $('#ouDit'); if (E.gps?.precision < 60) { m.poserPosition(E.gps, `Position trouvée, à ${Math.max(1, Math.round(E.gps.precision))} m près.`); return; } z.textContent = 'Recherche de ta position…'; navigator.geolocation?.getCurrentPosition((p) => m.poserPosition({ lat: p.coords.latitude, lon: p.coords.longitude }, `Position trouvée, à ${Math.max(1, Math.round(p.coords.accuracy))} m près.`), () => { z.textContent = 'Position introuvable. Vérifie que la localisation est permise, ou colle les coordonnées.'; }, { enableHighAccuracy: true, timeout: 15000 }); }),
  effacerEndroit: (v, b) => { if (!b.dataset.sur) { b.dataset.sur = 1; b.textContent = 'Toucher encore pour effacer, avec ses photos'; return; } carnet(async (m) => { await m.effacerEndroit(v); await fermer(); dire('Endroit effacé.'); dessiner(); }); },
  retirerPhoto: async (v, b) => { if (!b.dataset.sur) { b.dataset.sur = 1; b.textContent = 'Toucher encore pour effacer'; return; } const cle = await retirerPhoto(v); dire('Photo effacée.'); await fermer(); dessiner(); if (cle) fiche(cle); },
  photos: (v) => { reglerPhotos(v); dessiner(); },
  photosRegion: (v, b) => carnet(async (m) => { const z = $('#phl'); if (!navigator.serviceWorker?.controller) { z.textContent = 'Ouvre l’application une deuxième fois, puis réessaie : l’accès hors ligne se met en place.'; return; } b.disabled = true; const r = await m.telechargerPhotos((i, n) => { z.textContent = `${i} photos sur ${n}…`; }); z.textContent = r.ok === r.n ? `${r.n} photos gardées. Elles s’ouvrent maintenant sans réseau.` : `${r.ok} photos gardées sur ${r.n}. Réessaie avec une meilleure connexion.`; b.disabled = false; }),
  exporter: async () => partager(((s, p) => (p.length ? [s.slice(0, -1), ',"photos":[', p.join(','), ']}'] : [s]))(JSON.stringify({ perso: E.perso, signalements: E.signalements, guide: 1, profil: profil(), date: new Date().toISOString(), favoris: [...E.favoris], visites: E.visites, masques: E.masques, observations: E.observations, sorties: E.sorties, depenses: E.depenses, notes: E.notes, souvenirs: E.souvenirs, listes: E.listes, maison: E.maison, trouvailles: trouvailles() }), await sortirPhotos().catch(() => [])), `travel-vibes-${isoJour(0)}.json`, 'application/json', 'Copie enregistrée dans tes téléchargements.'),
};
document.addEventListener('click', (e) => { const b = e.target.closest('[data-a]'); if (b) A[b.dataset.a]?.(b.dataset.v, b); else if (e.target.id === 'feuille') fermer(); });
document.addEventListener('toggle', (e) => { if (e.target.dataset?.garder) E.f[e.target.dataset.garder] = e.target.open; }, true);
document.addEventListener('error', (e) => { if (e.target.matches?.('img.fond')) { e.target.parentElement.classList.remove('photo'); e.target.remove(); } else if (e.target.matches?.('img.vignette, .vue img, .autour img')) { const o = tous().get(e.target.dataset.cle), t = document.createElement('template'); t.innerHTML = o ? vignetteAmbiance(o) : '<span class="vignette"></span>'; e.target.replaceWith(t.content); } else if (e.target.matches?.('figure img')) { const z = e.target.closest('.bande'); e.target.closest('figure').remove(); if (z && !z.children.length) z.closest('.galerie').classList.add('panne'); } }, true);

const nombre = (t) => +String(t).replace(/[\s\u00a0\u202f]/g, '').replace(',', '.');
function montrerVilles(q) {
  const l = chercherVilles(D.villes ?? [], q, position());
  $('#villes').innerHTML = q.trim().length < 2 ? '' : l.length ? h`<ul class="liste">${l.map((v) => h`<li><button class="ligne sans" data-a="ville" data-v="${v.lat}|${v.lon}|${v.nom}"><span><h3>${v.nom}</h3><p class="petit">${v.genre}${v.region && v.region !== v.nom ? `, région de ${v.region}` : ''}, à ${fmtKm(v.km)}</p></span></button></li>`)}</ul>` : h`<p class="petit">${D.villes?.length ? 'Aucun endroit de ce nom dans la région du guide. Vérifie l’orthographe.' : 'La liste des villes n’est pas encore téléchargée. Choisis une région ci-dessous.'}</p>`;
}
let attente = 0;
// Même règle pour une liste qui suit la frappe : pas de réécriture sous le doigt.
function ecrireListe(id, f) { if (doigt) { clearTimeout(attente); attente = setTimeout(() => ecrireListe(id, f), 40); return; } const z = $(id); if (z) z.innerHTML = f(); }
document.addEventListener('input', (e) => { const c = e.target.dataset.c; if (c === 'ville') { montrerVilles(e.target.value); return; } if (c === 'plat') { E.f.plat = e.target.value; clearTimeout(attente); attente = setTimeout(() => ecrireListe('#tables', () => String(V.tables())), 120); return; } if (c === 'chercher') { E.q = e.target.value; clearTimeout(attente); attente = setTimeout(() => ecrireListe('#resultats', () => resultats(E.q)), 90); return; } if (c !== 'mxn' && c !== 'cad') return; const n = nombre(e.target.value), t = D.taux.mxnParCad; $(c === 'mxn' ? '#cad' : '#mxn').value = Number.isFinite(n) ? nb(c === 'mxn' ? n / t : n * t, 2) : ''; });
const changer = async (e) => {
  const { c, k, i } = e.target.dataset, v = e.target.type === 'checkbox' ? e.target.checked : e.target.value;
  if (c === 'googleTel') { regler({ tel: +v }); dessiner(); } else if (c === 'googleAuto') { regler({ auto: v }); dessiner(); } else if (c === 'age') { reglerProfil({ enfants: profil().enfants.map((a, n) => (n === +i ? +v : a)) }); dire(`Noté : ${texteAge(+v)}.`); } else if (c === 'rythme') reglerProfil({ rythme: v });
  else if (c === 'f') { E.f[k] = v; dessiner(); } else if (c === 'filtre') { E.filtres[k] = typeof v === 'boolean' ? v : +v; dessiner(); }
  else if (c === 'journee') reglerJournee(k, v);
  else if (c === 'photo') {
    const l = [...e.target.files]; if (!l.length) return; dire(l.length > 1 ? `Ajout de ${l.length} photos…` : 'Ajout de la photo…');
    try { const { n, rate } = await ajouterPhotos(k, l); consolider(); dire(n ? `${n > 1 ? `${n} photos ajoutées` : 'Photo ajoutée'}${rate ? `, ${rate} illisible${rate > 1 ? 's' : ''}` : ''}.` : 'Ce fichier n’est pas une photo lisible.'); if (n && $('#feuille').open) { fiche(k); const d = $('#feuille'), z = $('.bande', d); d.scrollTop = 0; if (z) z.scrollLeft = z.scrollWidth; } dessiner(); } catch { dire('Enregistrement impossible : la mémoire de l’appareil est pleine.'); }
  }
  else if (c === 'idee') { E.idee = { ...E.idee, [k]: +v }; if (k !== 'jour') { const { jour, ...g } = E.idee; E.idee = g; sauver('idee'); if (jour != null) E.idee.jour = jour; } dessiner(); }
  else if (c === 'liste') { E.listes[k][i].ok = v; sauver('listes'); dessiner(); }
  else if (c === 'pret') { E.sorties.find((s) => s.id === k).apporter[i].ok = v; sauver('sorties'); e.target.parentElement.classList.toggle('fait', v); dessiner(); }
  else if (c === 'importer') {
    try {
      const j = JSON.parse(await e.target.files[0].text()); if (j.guide !== 1 || !Array.isArray(j.favoris) || !Array.isArray(j.sorties)) throw new Error();
      const obj = (x) => (x && typeof x === 'object' && !Array.isArray(x) ? x : {});
      j.favoris.forEach((x) => E.favoris.add(String(x))); Object.assign(E.visites, obj(j.visites)); Object.assign(E.masques, obj(j.masques)); Object.assign(E.notes, obj(j.notes)); for (const [c, s] of Object.entries(obj(j.signalements))) if (Array.isArray(s?.q) && typeof s.t === 'string' && typeof s.nom === 'string') E.signalements[c] ??= s;
      const miens = new Set(E.perso.map((x) => x.id)); E.perso.push(...(Array.isArray(j.perso) ? j.perso : []).filter((x) => typeof x?.id === 'string' && typeof x.nom === 'string' && Number.isFinite(x.lat) && Number.isFinite(x.lon) && !miens.has(x.id)).map((x) => ({ id: x.id, nom: x.nom, c: String(x.c ?? 'autre'), lat: x.lat, lon: x.lon, t: String(x.t ?? ''), date: String(x.date ?? isoJour(0)) }))); await rentrerPhotos(j.photos); for (const [c, s] of Object.entries(obj(j.souvenirs))) if (s && typeof s.n === 'string' && Number.isFinite(s.y) && Number.isFinite(s.x)) E.souvenirs[c] ??= s; reindexer();
      const ids = new Set(E.sorties.map((s) => s.id)); E.sorties.push(...j.sorties.filter((s) => s?.id && !ids.has(s.id) && /^\d{4}-\d{2}-\d{2}$/.test(s.date)));
      const dep = new Set(E.depenses.map((d) => d.id)); E.depenses.push(...relireDepenses(j.depenses).filter((d) => !dep.has(d.id))); sauver('depenses');
      E.observations = Array.isArray(j.observations) ? j.observations : E.observations; E.listes = j.listes ?? E.listes; E.maison = E.maison ?? j.maison ?? null; for (const x of Array.isArray(j.trouvailles) ? j.trouvailles : []) if (typeof x?.id === 'string' && typeof x.nom === 'string' && !trouvailles().some((y) => y.id === x.id)) garderTrouvaille(x.id, x.nom); if (j.profil) reglerProfil(profilPropre(j.profil));
      enr('Données restaurées.', 'favoris', 'visites', 'masques', 'notes', 'perso', 'signalements', 'sorties', 'observations', 'listes', 'maison'); dessiner();
    } catch { dire('Ce fichier n’est pas une sauvegarde du guide.'); }
  }
};
document.addEventListener('change', changer);
// Pendant qu'on choisit un fichier, l'écran peut se redessiner. Le champ détaché garde quand même le choix.
document.addEventListener('click', (e) => { const i = e.target; if (i.type === 'file' && !i.suivi) { i.suivi = true; i.addEventListener('change', (x) => { if (!i.isConnected) changer(x); }); } }, true);
document.addEventListener('submit', async (e) => {
  e.preventDefault(); const f = e.target, d = Object.fromEntries(new FormData(f, e.submitter)), n = f.dataset.f;
  if (n === 'demander') { document.activeElement?.blur(); demander(d.q); f.reset(); }
  else if (n === 'google') { reglerCle(d.cle.trim()); f.reset(); dire('Activé. La note et les heures de Google s’ouvrent maintenant dans les fiches.'); dessiner(); }
  else if (n === 'autour') { document.activeElement?.blur(); if (d.q.trim()) voirAutour(null, d.q.trim().replaceAll('|', ' ')); }
  else if (n === 'liste') { if (d.t.trim()) { E.listes[f.dataset.k].push({ t: d.t.trim(), ok: false }); sauver('listes'); document.activeElement?.blur(); dessiner(); } }
  else if (n === 'plat') { const t = d.t.trim(); document.activeElement?.blur(); if (t.length > 2) A.plat(t); }
  else if (n === 'signaler') carnet((m) => { const r = m.garderSignalement(f.dataset.k, new FormData(f).getAll('q'), d.t); if (r === false) return; if (!r) { dire('Enregistrement impossible : la mémoire de l’appareil est pleine.'); return; } consolider(); dessiner(); m.merci(f.dataset.k); });
  else if (n === 'endroit') carnet((m) => { const x = m.garderEndroit(f.dataset.k, d, uid()); if (!x) return; enr(f.dataset.k ? 'Endroit modifié.' : 'Ajouté. Il est sur ta carte et dans la recherche.', 'perso'); dessiner(); fiche(`perso:${x.id}`); });
  else if (n === 'note') { E.notes[f.dataset.k] = { ...(d.f && { f: +d.f }), ...(d.p && { p: +d.p }), ...(d.q && { q: +d.q }), t: d.t, date: isoJour(0) }; enr('Ta note est enregistrée.', 'notes'); fermer(); dessiner(); }
  else if (n === 'depense') { const id = f.dataset.k, anc = E.depenses.find((y) => y.id === id), x = depense({ ...d, id: id || uid() }, anc?.taux ?? D.taux?.mxnParCad); if (!x) { dire('Écris un montant plus grand que zéro.'); return; } E.depenses = [...E.depenses.filter((y) => y.id !== id), x]; enr('Dépense enregistrée.', 'depenses'); fermer(); dessiner(); }
  else if (n === 'sortie') {
    const { nouveau, ...s } = brouillon, anc = new Map((s.apporter ?? []).map((x) => [x.t, x.ok]));
    Object.assign(s, { titre: d.titre.trim(), date: d.date, heure: d.heure, budget: nombre(d.budget) || '', rappel: +d.rappel, reservation: d.reservation, note: d.note, apporter: d.apporter.split('\n').map((t) => t.trim()).filter(Boolean).map((t) => ({ t, ok: anc.get(t) ?? false })) });
    const i = E.sorties.findIndex((x) => x.id === s.id); if (i >= 0) E.sorties[i] = s; else E.sorties.push(s);
    enr('Sortie enregistrée.', 'sorties'); fermer(); dessiner();
  } else if (n === 'itineraire') {
    const debut = Math.round((Date.parse(d.d) - Date.parse(isoJour(0))) / 864e5), plan = itineraire(contexte(), { region: d.r, jours: +d.n, debut });
    E.itin = { plan, region: d.r }; const mer = d.r === 'Bacalar' ? ' Les bateaux ne naviguent pas le mercredi.' : '';
    feuille(h`<div class="fiche">${tete(`${plan.length} jour${plan.length > 1 ? 's' : ''} à ${d.r}`, `${plan.length < +d.n ? 'Pas assez de sorties adaptées pour remplir tous les jours.' : 'Choisi selon votre profil et la météo connue.'}${mer}`)}${V.planJours(E.itin, -1)}</div>`, 'Itinéraire');
  } else if (n === 'traduire') { const z = $('#trad'); z.textContent = 'Traduction…'; try { const t = await traduire(d.q, d.s); z.innerHTML = h`<p style="font-size:1.25rem" lang="${d.s.slice(3)}">${t}</p>${d.s === 'fr|es' ? h`<button class="puce" data-a="dire" data-v="${t}">Écouter</button>` : ''}`; } catch { z.textContent = 'La traduction ne répond pas. Utilise les phrases prêtes ci-dessous.'; } }
});
// La page Google isolée demande un geste : ouvrir une fiche du guide, confirmer un lieu gardé.
addEventListener('message', (e) => {
  const x = e.origin === location.origin && e.data?.guideGoogle, d = $('#feuille'); if (!x || !d.querySelector('iframe')) return;
  if (x.v === 'fiche') fiche(String(x.c));
  else { dire({ garde: 'Gardé dans tes trouvailles.', ote: 'Retiré de tes trouvailles.' }[x.v] ?? 'Enregistrement impossible : la mémoire de l’appareil est pleine.'); if (page() === 'decouvrir') dessiner(); }
});
// Un lien de partage ouvert pendant que le guide tourne déjà ne recharge pas la page.
const lienRecu = () => { if (!location.hash.startsWith('#partage=')) return null; const x = lirePartage(location.hash.slice(9)); history.replaceState(null, '', location.pathname); return x ?? 'illisible'; };
const lienAbime = () => dire('Ce lien de partage est incomplet. Demande qu’on te le renvoie.');
addEventListener('hashchange', () => { const x = lienRecu(); fermer(false); dessiner(true); if (x === 'illisible') lienAbime(); else if (x) montrerPartage(x); });
addEventListener('pointerdown', () => { doigt = true; }, { passive: true, capture: true });
for (const g of ['pointerup', 'pointercancel']) addEventListener(g, () => setTimeout(() => { doigt = false; if (retenu) { retenu = false; rafraichir(); } }, 60), { passive: true, capture: true });
for (const g of ['pointerdown', 'wheel', 'keydown']) addEventListener(g, () => { cible = null; }, { passive: true, capture: true });

// Android propose l'installation en un toucher ; l'iPhone passe toujours par le menu Partager.
addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); E.invite = e; if (page() === 'pratique') rafraichir(); });
addEventListener('appinstalled', () => { E.invite = null; dire('Application installée.'); rafraichir(); });

let veille = null, dernier = 0;
function demarrerGps(manuel = false) {
  if (!navigator.geolocation) { E.gpsEtat = 'absent'; if (manuel) dire('Le GPS n’est pas disponible sur cet appareil.'); return; }
  if (veille != null) navigator.geolocation.clearWatch(veille);
  if (manuel) dire('Recherche de ta position…');
  veille = navigator.geolocation.watchPosition((p) => {
    const avant = position(), premier = !E.gps; E.gps = { lat: p.coords.latitude, lon: p.coords.longitude, precision: p.coords.accuracy }; E.gpsEtat = 'ok'; C.majMoi();
    const apres = position(), change = avant.nom !== apres.nom || !!avant.gps !== !!apres.gps; // La région change d'elle-même en route vers Holbox, Bacalar, etc.
    if (premier || change || Date.now() - dernier > 60e3) { dernier = Date.now(); rafraichir(); if (change && !premier) dire(`Bienvenue à ${apres.nom} : les suggestions suivent.`); if (premier || change) majHeures(apres).then(rafraichir).catch(() => {}); }
    if (premier && manuel && !regionDe(E.gps)) dire('Tu es hors de la région. Les distances partent de Tulum.');
  }, (err) => { E.gpsEtat = err.code === 1 ? 'refuse' : 'erreur'; if (manuel) { if (err.code === 1) feuilleLieu(); else dire('Position introuvable pour le moment. Réessaie dehors.'); } }, { enableHighAccuracy: true, maximumAge: 20000, timeout: 20000 });
}
async function actualiser(force = false) {
  const r = await Promise.allSettled([chargerMeteo(force), majHeures(position()), Date.now() - Date.parse(D.taux?.maj ?? 0) > 12 * 36e5 ? majTaux() : false]);
  if (r.slice(1).some((x) => x.status === 'rejected' || x.value !== false)) rafraichir(); // La météo redessine déjà l'écran en arrivant.
}
const souffle = () => new Promise((r) => setTimeout(r)); // Rend la main au doigt entre deux gros calculs.
async function demarrer() {
  // Pendant que les données voyagent, les calendriers des deux fuseaux et les formats français se préparent.
  const idees = lienRecu(), base = chargerBase(); base.catch(() => {});
  for (const f of [() => local(new Date(), DESTINATION.fuseau), () => REGIONS.forEach((r) => local(new Date(), fuseau(r))), () => { jourLong(isoJour(0)); jourCourt(isoJour(0)); nb(1.5, 1); }]) { await souffle(); f(); }
  try { await base; } catch { $('#vue').innerHTML = h`<div class="bloc pile"><h1>Le guide n’a pas pu s’ouvrir</h1><p>Vérifie ta connexion, puis réessaie. Après une première ouverture, il fonctionne aussi hors ligne.</p><button class="btn">Réessayer</button></div>`; $('#vue .btn').onclick = () => location.reload(); return; }
  D.images = page() !== 'accueil'; preparerFeuille(); reindexer(); tous(); await souffle(); D.bref = page() === 'accueil'; dessiner(true); D.bref = false; const direct = actualiser(); await souffle(); rafraichir();
  const partage = new URLSearchParams(location.search).get('lieu'); if (partage) history.replaceState(null, '', location.pathname + location.hash);
  // Les 8 000 commerces laissent passer la photo du jour, sans jamais l'attendre plus de 2,5 s. Ailleurs qu'à l'accueil, ils partent tout de suite.
  const photo = () => new Promise((r) => { const i = $('#vue .fond'); if (!i || i.complete) r(); else { i.addEventListener('load', r); i.addEventListener('error', r); } });
  // Les vignettes plus bas laissent d'abord passer la grande photo.
  const vignettes = () => { D.images = true; document.querySelectorAll('img[data-plus]').forEach((i) => { i.src = i.dataset.plus; }); };
  const pret = partage || idees || page() !== 'accueil' ? Promise.resolve() : Promise.race([direct.then(meteoEnVol).then(photo), new Promise((r) => setTimeout(r, 2500))]);
  pret.then(vignettes); pret.then(chargerPhotos).then(() => { const k = feuilleOuverte(); if (photosDeMoi(k).length) fiche(k); if (nbPhotos()) rafraichir(); }); pret.then(() => Promise.all([chargerReste(), chargerPhotos()])).then(() => dresserDoucement(souffle)).then(souffle).then(() => { consolider(); return souffle(); }).then(() => { rafraichir(); cartesArrivees(); document.documentElement.dataset.complet = '1'; autourArrive(); creditArrive(); if (partage && !$('#feuille').open) fiche(partage); if (idees === 'illisible') lienAbime(); else if (idees) montrerPartage(idees); if (garder.lire('rappel', false)) pourtoi((m) => m.suivreRappel()); }).catch(() => {});
  if (partage && tous().has(partage)) fiche(partage);
  const perm = await navigator.permissions?.query({ name: 'geolocation' }).catch(() => null);
  if (perm?.state === 'granted') demarrerGps();
  navigator.storage?.persist?.();
  document.addEventListener('visibilitychange', () => { if (!document.hidden) { actualiser(); relire().then((oui) => { if (oui) { reindexer(); consolider(); rafraichir(); } }).catch(() => {}); if (E.gpsEtat === 'ok') demarrerGps(); } });
  addEventListener('online', () => { actualiser(true); rafraichir(); }); addEventListener('offline', rafraichir); setInterval(() => actualiser(), 15 * 60e3);
  suivreVersion(() => dire('Une nouvelle version est prête.', ['neuve', 'Ouvrir']));
}
demarrer();
