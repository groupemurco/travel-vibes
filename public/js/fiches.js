// La fiche d'un lieu : on décide en haut, on vérifie en descendant.
import { D, isoJour, meteoEnRoute, previsionDe, route } from './donnees.js';
import { E, disparu, position, classement, distance, mxnVersCad, notePerso, suivi, RANGS, rangDe, texteDe, repere, nomDe, sansNom } from './etat.js';
import { boutonsMaps, h, $, feuille, icone, tete, nb, quand, ext, capital, ciel } from './ui.js';
import { enRoute, fmtKm, fmtMin } from './geo.js';
import { enFrancais } from './heures.js';
import { detour, NIVEAUX } from './score.js';
import { avisRapide, MICH, PRIX } from './listes.js';
import { aCommander, aTable, ambiance, autour, avis, bonASavoir, clubBref, doutePrix, galerie, photosDe, provenance, reperes, suivreGalerie, synthese, tableBudget, titre, toutPetitBloc, verdict } from './decision.js';
import { blocGoogle, mapsDe, surveillerGoogle } from './google.js';
import { emplacement } from './emplacement.js';
import { APPAREIL } from './appareil.js';
import { profil, toutPetit } from './profil.js';
import { coucherSoleil } from './genres.js';
import { listeEvenements, rendezVousDe } from './agenda.js';
import { heureDe } from './concierge.js';
import { signale } from './signaler.js';

const NV = h`<em class="nv">Non vérifié</em>`;
const src = (d) => d?.source && h`<span class="mini">${d.url ? h`<a href="${d.url}" target="_blank" rel="noopener noreferrer">${d.source}</a>` : d.source}${d.date ? `, ${quand(d.date)}` : ''}${d.confiance ? `. Confiance ${d.confiance}.` : ''}</span>`;
const rang = (t, v, s) => h`<div><dt>${t}</dt><dd>${v ?? NV}${src(s)}</dd></div>`;
// Ce qui est connu d'abord. Ce qui manque tient dans une phrase, au lieu d'une colonne de « Non vérifié ».
function grille(l, o) {
  const x = l.filter(Boolean), oui = x.filter((r) => r[1] != null && r[1] !== ''), non = x.filter((r) => r[1] == null || r[1] === '');
  return h`${oui.length ? h`<dl>${oui.map((r) => rang(...r))}</dl>` : ''}${non.length ? h`<p class="inconnus">Non vérifié : ${non.map((r) => r[0].toLowerCase()).join(', ')}.${o ? h` <a href="${mapsDe(o)}" target="_blank" rel="noopener noreferrer">Voir sur Google Maps</a>` : ''}</p>` : ''}`;
}
const ouiNon = (v) => (v === true ? 'Oui' : v === false ? 'Non' : null);
const numero = (t) => t.split(/[;,]/)[0].trim(), appel = (t) => h`<a href="tel:${numero(t).replace(/[^\d+]/g, '')}">${numero(t)}</a>`;
// Horaires suivis sur OpenStreetMap, sauf si une source plus directe a été trouvée.
function heures(o) {
  const s = suivi(o), x = o.x.horaires;
  if (!s?.h || (x && !/openstreetmap/i.test(x.source))) return ['Heures', x?.v, x];
  return ['Heures', enFrancais(s.h), { source: 'OpenStreetMap', url: osmUrl(s.i), confiance: 'moyenne' }];
}
const osmUrl = (i) => `https://www.openstreetmap.org/${{ n: 'node', w: 'way', r: 'relation' }[i[0]]}/${i.slice(1)}`;
function controle(o) {
  const p = D.fiches?.prix?.[o.id];
  return p?.etat === 'confirme' ? h`<span class="mini">Toujours affiché par la source le ${quand(p.date)}.</span>` : p?.etat === 'change' ? h`<span class="alerte" style="display:block;margin-top:.35rem">La source n’affiche plus ce prix depuis le ${quand(p.date)}. Confirme avant d’y aller.</span>` : '';
}
// Pourquoi ce lieu est classé ainsi, puis ce qui a changé depuis la rédaction.
function entete(o) {
  const r = rangDe(o), f = o.type === 'activite' || o.type === 'resto' ? D.fiches?.fermes?.[o.id] : null, m = o.type === 'resto' && D.michelin?.absents?.includes(o.id);
  return h`${f ? h`<p class="alerte forte">Ce lieu a quitté la carte OpenStreetMap depuis le ${quand(f.vu)}. Il est peut-être fermé : appelle avant d’y aller.</p>` : ''}${m ? h`<p class="alerte">Ce restaurant n’apparaît plus dans la liste des étoiles Michelin vérifiée le ${quand(D.michelin.maj)}. Confirme avant de te déplacer.</p>` : ''}${r ? h`<div><span class="etat rang ${r.e}">${RANGS[r.e]}</span> <span class="petit">${r.r.join('. ')}.</span></div>` : ''}`;
}
// Google Maps et l'itinéraire sont dans la barre du bas. Ici, les autres applications et la position à coller.
function placer(o) {
  const e = emplacement(o);
  return h`${e.approx ? h`<p class="petit">Point approximatif : le GPS part avec le nom${e.adresse ? ' et l’adresse' : ''}.</p>` : ''}<details class="placer"><summary>Ouvrir avec un autre GPS</summary>${e.adresse ? h`<p>${e.adresse}. <span class="mini">Selon ${ext(e.source[1], e.source[0], '')}.</span></p>` : ''}${e.note ? h`<p class="petit">${e.note}</p>` : ''}
    <div class="puces-libres">${ext(e.waze, 'Waze', 'puce')}${APPAREIL === 'android' ? h`<a class="puce" href="${e.geo}">Autre application</a>` : ext(e.plans, 'Plans', 'puce')}<button class="puce" data-a="copierPosition" data-v="${o.cle}">${e.approx ? 'Copier l’adresse' : 'Copier la position'}</button></div>${e.approx ? '' : h`<p class="mini">Position : <span class="point">${e.copie}</span></p>`}</details>`;
}
const tel = (o) => o.x.tel ?? suivi(o)?.t ?? (o.type === 'lieu' || o.type === 'decouverte' ? o.x.t : null);
// Une rangée de gestes secondaires, à faire glisser. Le geste principal reste dans la barre du bas.
function gestes(o) {
  const t = tel(o), g = (a, n, x = '') => h`<button class="puce" data-a="${a}" data-v="${o.cle}" ${x}>${n}</button>`;
  return h`<div class="trajet">${avisRapide(o)}<p id="trajet" class="petit">${(() => { const d = distance(o); return d.traversier ? 'Il faut prendre un traversier. Regarde le trajet dans Google Maps.' : `${fmtKm(d.km)} à vol d’oiseau. Environ ${fmtMin(d.auto)} ${enRoute(o)}${d.pied <= 90 ? `, ${fmtMin(d.pied)} à pied` : ''} (estimation).`; })()}</p>
  <div class="puces"><button class="puce forte" data-a="planifier" data-v="${o.cle}">${icone('plan')}Planifier</button>${t ? h`<a class="puce" href="tel:${numero(t).replace(/[^\d+]/g, '')}">Appeler</a>` : ''}${['activite', 'resto', 'plage'].includes(o.type) ? g('comparer', 'Comparer') : ''}${distance(o).km > 12 ? g('chemin', 'En chemin') : ''}${g('surcarte', 'Sur la carte')}${g('partager', 'Partager')}</div>${placer(o)}</div>`;
}
const barre = (o) => boutonsMaps(emplacement(o), 'barre');
const sommaire = (l) => h`<nav class="sommaire" aria-label="Dans cette fiche"><div>${l.map(([v, n], i) => h`<button data-a="section" data-v="${v}" ${i ? '' : h`aria-current="true"`}>${n}</button>`)}</div><button class="fermer" data-a="fermer" aria-label="Fermer la fiche">×</button></nav>`;
// Ce que tu ajoutes, puis ce que tu corriges. Rien ne quitte le téléphone sans un geste de plus.
const carnet = (o) => h`<section class="carnet"><h3>Ton carnet</h3><p class="petit">Tes photos et ta note restent sur ce téléphone.</p><label class="btn doux large">${icone('photo')}Ajouter une photo<input class="cache" type="file" accept="image/*" multiple data-c="photo" data-k="${o.cle}"></label>${maNote(o)}${o.perso ? h`<button class="signaler" data-a="endroit" data-v="${o.id}">Modifier ou effacer cet endroit</button>` : h`<button class="signaler" data-a="signaler" data-v="${o.cle}">Signaler une information incorrecte</button>`}</section>`;
function maNote(o) {
  const n = E.notes[o.cle] ?? {}, c = o.type === 'lieu' || o.type === 'resto' || (o.type === 'decouverte' && !['voir', 'faire'].includes(o.g)), q = c ? [['f', 'Fraîcheur'], ['p', 'Prix'], ['q', 'Qualité']] : [['q', 'Appréciation']];
  return h`<details><summary>Ma note${notePerso(o.cle) ? ` : ${nb(notePerso(o.cle), 1)} sur 5` : ''}</summary><div><form class="pile" data-f="note" data-k="${o.cle}">${q.map(([k, t]) => h`<label class="champ">${t}<select name="${k}"><option value="">Pas de note</option>${[5, 4, 3, 2, 1].map((i) => h`<option value="${i}" ${+n[k] === i ? h`selected` : ''}>${i} sur 5</option>`)}</select></label>`)}<label class="champ">Commentaire<textarea name="t">${n.t}</textarea></label><button class="btn">Enregistrer ma note</button></form></div></details>`;
}
const lien = (u, t) => u && (D.liens?.morts?.includes(u) ? h`Le site officiel ne répond plus <span class="mini">Vérifié le ${quand(D.liens.maj)}</span>` : h`<a href="${u}" target="_blank" rel="noopener noreferrer">${t}</a>`);

/* ---------- Fiches rédigées : plage, sortie, restaurant ---------- */
const chaise = (o) => (o.x.chaiseHaute ?? { yes: true, no: false }[suivi(o)?.b]);
const famille = () => toutPetit() || !profil().pret;
function guidee(o, { apercu, milieu = '', avant = '', infos }) {
  const resto = o.type === 'resto', sansPhoto = !photosDe(o).length, g = blocGoogle(o), av = avis(o);
  const l = [['s-apercu', 'Aperçu'], [resto ? 's-table' : 's-prix', resto ? 'À table' : 'Prix'], ['s-avis', 'Avis'], ['s-avant', 'Avant d’y aller'], ['s-infos', 'Infos']];
  return h`${verdict(o)}${reperes(o)}${entete(o)}${aCommander(o)}${sansPhoto ? g : ''}${gestes(o)}${sommaire(l)}
    <section id="s-apercu"><h3 class="cache">Aperçu</h3>${apercu}</section>${milieu}${tableBudget(o, (b) => (b.source ? controle(o) : doutePrix(o)))}
    <section id="s-avis">${av || h`<h3>Ce qu’en disent les visiteurs</h3><p class="petit">Pas assez de sources libres pour en faire une synthèse honnête. <a href="${mapsDe(o)}" target="_blank" rel="noopener noreferrer">Lire les avis sur Google Maps</a></p>`}${sansPhoto ? '' : g}</section>
    <section id="s-avant"><h3>Avant d’y aller</h3>${avant}${bonASavoir(o)}</section>
    <section id="s-infos"><h3>Renseignements</h3>${infos}</section>${autour(o)}${provenance(o)}${carnet(o)}`;
}
const sortie = (o) => guidee(o, {
  apercu: h`<p>${o.x.desc}</p>${famille() ? toutPetitBloc(o) : ''}`,
  milieu: h`${clubBref(o)}${rendezVousDe(o.cle)}`,
  avant: grille([heures(o), o.x.types.includes('coucher') && ['Coucher du soleil', `Vers ${heureDe(coucherSoleil(o, isoJour(0)))} aujourd’hui`], ...(famille() ? [] : [['Durée', o.x.duree], ['Âge minimum', o.x.ageMin?.v, o.x.ageMin]])], o),
  infos: grille([['Stationnement', o.x.stationnement?.v, o.x.stationnement], ['Site officiel', lien(o.x.lien, 'Réserver ou vérifier')]], o),
});
function table(o) {
  const x = o.x, d = detour(x), w = x.table?.site ?? suivi(o)?.w, t = tel(o);
  return guidee(o, {
    apercu: h`<p>${x.desc}</p>${ambiance(o)}${toutPetitBloc(o, chaise(o))}`,
    milieu: aTable(o),
    avant: grille([heures(o), ['Réserver', t ? appel(t) : w ? h`<a href="${w}" target="_blank" rel="noopener noreferrer">Sur le site du restaurant</a>` : null]], o),
    infos: grille([!synthese(o)?.r && x.prixNiveau && ['Niveau de prix', h`${PRIX[x.prixNiveau]} ${x.prixNote}<span class="mini">Fourchette indicative, montant exact non vérifié.</span>`], w && ['Site', lien(w, 'Site du restaurant')], x.lien && (x.michelin || !w) && [x.michelin ? 'Guide Michelin' : 'Site', lien(x.lien, x.michelin ? 'Voir la sélection' : 'Ouvrir le site')], x.guides.length && ['Cité par', x.guides.map((g) => h`<a style="display:block" href="${g.url}" target="_blank" rel="noopener noreferrer">${g.nom}</a>`)], ['Note du guide', h`${d.note} sur 100<span class="mini">${d.preuves.length ? `Tient compte de : ${d.preuves.map(([, p]) => p.replace(/^Recommandé par /, '')).join(', ')}.` : 'Pas encore de preuve indépendante.'} Les étoiles Google n’y entrent pas.</span>`]], o),
  });
}
const NOMC = { vagues: 'Vagues', sargasses: 'Sargasses', enfant: 'Facilité avec un tout-petit', meteo: 'Météo', services: 'Services' };
function plage(o, j) {
  const p = o.x, c = classement(j).find((k) => k.plage.id === p.id), v = previsionDe(p.id, j), eau = D.meteo?.points?.[p.id]?.eau, recu = { source: 'Open-Meteo', url: 'https://open-meteo.com/', date: D.meteo?.recu };
  const B = { favorable: ['bon', 'Conditions plutôt favorables'], prudence: ['moyen', 'Baignade avec prudence'], deconseillee: ['mal', 'Baignade déconseillée'] }[c.baignade];
  const jour = h`<div class="notejour"><strong class="anneau" style="--n:${c.note ?? 0}%">${c.note ?? (meteoEnRoute(p.id) ? '…' : '?')}</strong><div><p>${c.note == null ? (meteoEnRoute(p.id) ? 'Prévisions en chargement' : !v && D.erreurs.meteo ? 'La météo ne répond pas. Nouvel essai dans quelques minutes.' : 'Données insuffisantes pour une note') : ['sur 100, aujourd’hui', 'sur 100, demain'][j] ?? `sur 100, dans ${j} jours`}</p>${B ? h`<span class="etat ${B[0]}">${B[1]}</span>` : h`<span class="etat">Baignade non vérifiée</span>`}</div></div>
  ${c.alertes.map((a) => h`<p class="alerte forte">${a}</p>`)}<p>${p.note}</p>
  <details><summary>Détail de la note</summary><div>${Object.entries(c.composantes).map(([k, d]) => (d ? h`<div class="comp"><span>${NOMC[k]}</span><b>${nb(d.points, 0)} sur ${d.max}</b><meter min="0" max="${d.max}" value="${d.points}" aria-label="${NOMC[k]}"></meter><span style="grid-column:1/-1">${d.valeur}${d.detail && h`<span class="mini" style="display:block">${d.detail}</span>`}${src(d)}</span></div>` : h`<div class="comp"><span>${NOMC[k]}</span><span class="nv">Non disponible, retiré de la note</span></div>`))}<p class="mini">Données utilisées : ${c.couverture} % des critères.</p></div></details>
  <p class="petit">Prévision, pas un état en direct. Le drapeau et le sauveteur ont toujours raison.</p>
  ${p.eau === 'mer' ? h`<div class="pile"><h4>Tu y es ? Note les sargasses</h4><div class="rangee">${NIVEAUX.map((n, i) => h`<button class="puce" data-a="observer" data-v="${p.id}" data-n="${i}">${n}</button>`)}</div></div>` : ''}`;
  return guidee(o, { apercu: jour,
    avant: grille([['Accès', p.acces], ['Stationnement', p.stationnement?.v ?? p.stationnement], ['Sauveteurs', ouiNon(p.sauveteurs?.v), p.sauveteurs]], o),
    infos: grille([['Vent', v ? `${nb(v.vent)} km/h, rafales ${nb(v.rafales)} km/h` : null, v && recu], ['Météo', v ? `${ciel(v.code)}, ${nb(v.tmin)} à ${nb(v.tmax)} °C, pluie ${v.pluie} %` : null, v && recu], [p.eau === 'lagune' ? 'Température de la lagune' : 'Température de l’eau', eau != null ? `${nb(eau, 1)} °C` : null, eau != null && { ...recu, source: 'Open-Meteo Marine, température de surface au large' }], ['Qualité de l’eau', p.eauQualite ? h`${p.eauQualite.v ? 'Conforme au dernier contrôle connu' : h`<b>Non conforme</b> au dernier contrôle connu`}` : null, p.eauQualite], ['Toilettes', ouiNon(p.toilettes)], ['Restaurants', ouiNon(p.restaurants)], ['Chaises', ouiNon(p.chaises)], p.sources?.length && ['Décrit par', p.sources.map((s) => h`<a style="display:block" href="${s.url}" target="_blank" rel="noopener noreferrer">${s.nom}</a>`)]], o) });
}
/* ---------- Fiches trouvées automatiquement ---------- */
function decouverte(o) {
  const x = o.x, t = texteDe(x), visite = ['voir', 'faire'].includes(o.g);
  return h`${entete(o)}${t ? h`<div><p id="desc" ${t.en ? h`lang="en"` : ''}>${t.t}</p>${t.en ? h`<button class="puce" style="margin-top:.5rem" data-a="traduireFiche" data-v="${o.cle}">Traduire en français</button>` : t.auto ? h`<p class="mini">Traduction automatique de l’anglais.</p>` : ''}</div>` : ''}${gestes(o)}${blocGoogle(o)}
    <dl>${visite ? rang('Avec un tout-petit', null, { source: 'Le guide n’a pas évalué ce lieu. Vérifie l’accès et la sécurité avant d’y aller.' }) : ''}${x.ho ? rang('Heures', enFrancais(x.ho), { source: 'OpenStreetMap', url: osmUrl(x.i), confiance: 'moyenne' }) : rang('Heures', x.h ? h`<span lang="en">${x.h}</span>` : null, x.h && { source: 'Wikivoyage, en anglais', confiance: 'faible' })}${rang('Prix', x.p ? h`<span lang="en">${x.p}</span>` : null, x.p && { source: `Wikivoyage, en anglais${x.an ? `, fiche de ${x.an}` : ''}`, confiance: 'faible' })}${rang('Téléphone', x.t ? appel(x.t) : null)}${x.u ? rang('Site', lien(x.u, 'Ouvrir le site')) : ''}${rang('Sources', x.src.map((s) => h`<a style="display:block" href="${s.u}" target="_blank" rel="noopener noreferrer">${s.n}</a>`))}</dl>${carnet(o)}`;
}
function lieu(o) {
  const x = o.x;
  if (o.perso) return h`${x.mot ? h`<p class="mot-moi">${x.mot}</p>` : ''}<p class="petit">Ajouté par toi le ${quand(x.ajoute)}.</p>${gestes(o)}${blocGoogle(o)}${carnet(o)}`;
  return h`${disparu(o) ? h`<p class="alerte">Ce lieu n’est plus dans les données du guide. Tu l’avais gardé, alors il reste ici. Vérifie qu’il existe encore avant d’y aller.</p>` : ''}${gestes(o)}${repere(o) ? h`<section class="bloc"><h3>Nommé par ${repere(o).g.length} guides</h3><p>${repere(o).g.map(([n, u], i) => h`${i ? ', ' : ''}<a href="${u}" target="_blank" rel="noopener noreferrer">${n}</a>`)}.</p><p class="mini">Trouvée automatiquement le ${quand(repere(o).vu.slice(0, 10))}. Aucune fiche complète encore : confirme l’horaire avant d’y aller.</p></section>` : ''}${blocGoogle(o)}${grille([['Heures', x.h ? enFrancais(x.h) : null], ['Téléphone', x.t ? appel(x.t) : null]])}<dl>${x.w ? rang('Site', h`<a href="${x.w}" target="_blank" rel="noopener noreferrer">Ouvrir le site</a>`) : ''}${x.a ? rang('Adresse', x.a) : ''}${x.k ? rang('Cuisine', capital(x.k.replace(/[;_]/g, ' '))) : ''}${o.c === 'resto' ? rang('Chaise haute', x.b ? { yes: 'Oui', no: 'Non' }[x.b] ?? null : null) : ''}${x.r ? rang('Accès roulant', { yes: 'Oui', no: 'Non', limited: 'En partie' }[x.r] ?? null) : ''}${rang('Source', h`OpenStreetMap<span class="mini">${x.d ? `Fiche modifiée le ${quand(x.d)}. ` : ''}Confiance moyenne : ${x.t ? 'appelle' : 'vérifie'} avant un long trajet.</span>`)}</dl>${carnet(o)}`;
}

// Une fiche de restaurant ouverte avant la carte des plats se complète quand elle arrive.
let courante = null;
// Un doigt posé ou un défilement en cours : on attend qu'il finisse avant de compléter la fiche.
let bouge = 0; for (const e of ['scroll', 'pointerdown', 'pointermove', 'click']) document.addEventListener(e, (x) => { if (x.target?.closest?.('#feuille')) bouge = performance.now(); }, { capture: true, passive: true });
export function cartesArrivees() { const d = $('#feuille'); if (d.open && performance.now() - bouge < 450) { setTimeout(cartesArrivees, 200); return; } if (!courante || !d.open || d.querySelector('.google iframe') || d.getAttribute('aria-label') !== courante.nom) return; if (!D.cartes?.[courante.id] && !D.commander?.[courante.cle] && !d.querySelector('.plats')) { surveillerGoogle(d, courante); return; } 
  // Une section déjà ouverte le reste : rien ne se referme sous le doigt. Ce qui s'ajoute au-dessus ne déplace pas non plus ce qu'on lit.
  const nom = (e) => e.querySelector('summary')?.textContent, ouverts = new Set([...d.querySelectorAll('details[open]')].map(nom)), repere = [...d.querySelectorAll('summary,h3')].find((e) => e.getBoundingClientRect().top > d.getBoundingClientRect().top + 60), haut = repere?.getBoundingClientRect().top, mot = repere?.textContent, y = d.scrollTop;
  ouvrirFiche(courante); const n = $('#feuille'); n.querySelectorAll('details').forEach((e) => { if (ouverts.has(nom(e))) e.open = true; }); n.scrollTo({ top: y, behavior: 'instant' });
  const la = y > 40 && [...n.querySelectorAll('summary,h3')].find((e) => e.textContent === mot); if (la) n.scrollTop += la.getBoundingClientRect().top - haut;
}
// Une fiche de plage ouverte avant la météo, ou sur une copie datée, se met à jour quand la prévision fraîche arrive. Jamais pendant qu'on y écrit.
let attente = null;
const recuDe = (id) => D.meteo?.points?.[id]?.recu ?? null;
export function meteoArrivee(rate = false) { if (attente && $('#feuille').open && $('#feuille').getAttribute('aria-label') === attente.o.nom && (attente.recu ? recuDe(attente.o.id) !== attente.recu : rate || previsionDe(attente.o.id, attente.j)) && !$('#feuille').querySelector('.google iframe, textarea:focus, input:focus, select:focus')) { const { o, j } = attente, y = $('#feuille').scrollTop; ouvrirFiche(o, j); $('#feuille').scrollTop = y; } }
export function ouvrirFiche(o, j = 0) {
  const recu = o.type === 'plage' && previsionDe(o.id, j) ? recuDe(o.id) : null;
  attente = o.type === 'plage' && (!recu || Date.now() - Date.parse(recu) > 45 * 60e3) ? { o, j, recu } : null;
  if (attente) document.dispatchEvent(new CustomEvent('meteo-voulue', { detail: o.id }));
  courante = (o.type === 'resto' || o.x.types?.includes('cafe')) && !D.cartes ? o : null;
  const x = o.x; E.dernier = { type: o.type, x };
  const sous = o.type === 'resto' ? capital([MICH[x.michelin], x.styles.join(', '), o.region].filter(Boolean).join(', ')) : [o.cat, o.region].filter(Boolean).join(', ');
  const visuel = photosDe(o).length > 0 || ['plage', 'activite', 'resto'].includes(o.type);
  const corps = () => ({ plage: () => plage(o, j), activite: () => sortie(o), resto: () => table(o), decouverte: () => decouverte(o), lieu: () => lieu(o) })[o.type]();
  feuille(() => h`${visuel ? galerie(o) : ''}<div class="fiche">${visuel ? titre(o, sous) : tete(nomDe(o), sansNom(o) ? 'Sans nom sur la carte' : sous)}${signale(o)}${corps()}</div>${barre(o)}`, o.nom, { cle: o.cle, apres: (d) => { suivreGalerie($('[data-galerie]', d)); suivreSommaire(d); if (!courante) surveillerGoogle(d, o); tempsReel(o); } });
}
// Le sommaire dit où l'on est, et porte le bouton Fermer une fois collé en haut.
function suivreSommaire(d) {
  const s = $('.sommaire', d); if (!s) return;
  const b = [...s.querySelectorAll('[data-a=section]')], z = b.map((x) => d.querySelector(`#${x.dataset.v}`)); let actif = 0;
  d.onscroll = () => {
    const haut = d.getBoundingClientRect().top; s.classList.toggle('colle', s.getBoundingClientRect().top <= haut + 1);
    let i = 0; z.forEach((x, k) => { if (x && x.getBoundingClientRect().top - haut < 120) i = k; }); if (d.scrollTop + d.clientHeight > d.scrollHeight - 8) i = b.length - 1;
    if (i !== actif) { b[actif].removeAttribute('aria-current'); b[i].setAttribute('aria-current', 'true'); actif = i; const p = b[i].parentElement; p.scrollLeft = b[i].offsetLeft - 60; }
  };
}
export function allerSection(id) { const d = $('#feuille'), z = $(`#${id}`, d); if (z) d.scrollTo({ top: d.scrollTop + z.getBoundingClientRect().top - d.getBoundingClientRect().top - 64, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' }); }
// Temps de route réel demandé seulement à l'ouverture d'une fiche ; sinon l'estimation reste affichée.
async function tempsReel(o) {
  const t = distance(o); if (t.traversier || !navigator.onLine) return;
  const p = position(), z = $('#trajet');
  const [a, b] = await Promise.allSettled([route(p, o, 'car'), t.km < 5 ? route(p, o, 'foot') : Promise.reject()]);
  if (!z?.isConnected || a.status !== 'fulfilled') return;
  // La tuile du haut reprend le vrai trajet : une seule durée par fiche.
  const tuile = [...document.querySelectorAll('dialog .reperes dt')].find((d) => d.textContent === 'En auto')?.nextElementSibling;
  if (tuile) { tuile.textContent = fmtMin(Math.max(1, a.value.min)); const km = document.createElement('span'); km.textContent = fmtKm(a.value.km); tuile.append(km); }
  z.textContent = `${fmtKm(a.value.km)} par la route, ${fmtMin(Math.max(1, a.value.min))} en auto sans circulation${b.status === 'fulfilled' ? `, ${fmtMin(Math.max(1, b.value.min))} à pied` : ''}. Départ : ${p.gps ? 'ta position' : p.nom}.`;
}
