// Ce qui se répète d'un écran à l'autre : lignes, grandes photos, rangées à faire glisser.
import { D, meteoEnRoute } from './donnees.js';
import { RAPIDES as ECLAIR, E, trouver, distance, qualite, ouvertMaintenant, RANGS, rangDe, notePerso, repere, nomDe, sansNom } from './etat.js';
import { h, icone, nb, quand, capital } from './ui.js';
import { enRoute, fmtKm, fmtMin } from './geo.js';
import { detour } from './score.js';
import { photosDe, prixCourt, synthese, enListe, taille, VCOURT } from './decision.js';
import { signaleFerme } from './signaler.js';
import { imageAmbiance, vignetteAmbiance } from './images.js';
import { profil, toutPetit } from './profil.js';
import { plat } from './gourmand.js';
import { genre, service } from './genres.js';

export const MICH = { etoile: '1 étoile Michelin', bib: 'Bib Gourmand', selection: 'Sélection Michelin' };
export const PRIX = ['Gratuit', 'Prix doux', 'Prix modéré', 'Prix élevé', 'Très cher'];
const ENF = { oui: ['bon', 'Facile avec un tout-petit'], prudence: ['moyen', 'Prudence avec un tout-petit'], non: ['mal', 'Pas pour un tout-petit'] };
// Mêmes heures (UTC) que l'horaire de .github/workflows/guide.yml : un test vérifie qu'elles restent identiques.
export const PASSAGES = [1, 9, 15, 20], MINUTE = 17;
export const prochainPassage = (t = Date.now()) => { const j = new Date(t); for (let d = 0; d < 2; d++) for (const h of PASSAGES) { const x = Date.UTC(j.getUTCFullYear(), j.getUTCMonth(), j.getUTCDate() + d, h, MINUTE); if (x > t) return new Date(x); } };
export const age = (d) => { if (!d) return 'jamais'; const m = Math.round((Date.now() - Date.parse(d)) / 6e4); return m < 2 ? 'à l’instant' : m < 60 ? `il y a ${m} min` : m < 1440 ? `il y a ${Math.round(m / 60)} h` : `le ${quand(d)}`; };
export const etat = (c, t) => h`<span class="etat ${c}">${t}</span>`;
export const temps = (o) => { const t = distance(o); return t.traversier ? 'Traversier nécessaire' : o.type === 'resto' && o.x.approx && !/barra/.test(o.id) ? `${o.region}, adresse à confirmer` : t.km < 1.3 ? `${fmtKm(t.km)}, ${fmtMin(Math.max(1, t.pied))} à pied` : `${fmtKm(t.km)}, ${fmtMin(t.auto)} ${enRoute(o)}`; };
export const badge = (o) => { const r = rangDe(o); return r ? etat(`rang ${r.e}`, RANGS[r.e]) : ''; };
export const vignette = (o) => { const p = photosDe(o)[0]; return p ? h`<img class="vignette" src="${taille(p.url, 330)}" alt="" loading="lazy" data-cle="${o.cle}">` : vignetteAmbiance(o); };
const coeur = (o) => h`<button class="coeur ${E.favoris.has(o.cle) ? 'on' : ''}" data-a="favori" data-v="${o.cle}" aria-pressed="${E.favoris.has(o.cle)}" aria-label="Garder ${o.nom} en favori">${icone('coeur')}</button>`;

// Ton avis en un toucher. C'est aussi ce qui apprend tes goûts au guide.
export const avisRapide = (o) => { const vu = !!E.visites[o.cle], g = (a, i, t, on) => h`<button data-a="${a}" data-v="${o.cle}" aria-pressed="${on ? 'true' : 'false'}">${icone(i)}${t}</button>`; return h`<div class="avis3" role="group" aria-label="Ton avis sur ce lieu">${g('favori', 'coeur', 'Favori', E.favoris.has(o.cle))}${g('visite', 'ok', 'Déjà visité', vu)}${g('masquer', 'cache', 'Pas pour moi', !!E.masques[o.cle])}</div>${vu ? etoiles(o) : ''}`; };
export const etoiles = (o) => { const n = Math.round(notePerso(o.cle) ?? 0); return h`<div class="etoiles" role="group" aria-label="Ta note"><span>${n ? 'Ta note' : 'Tu as aimé\u00a0?'}</span><span>${[1, 2, 3, 4, 5].map((i) => h`<button data-a="noter" data-v="${o.cle}|${i}" aria-label="${i} sur 5" aria-pressed="${i === n ? 'true' : 'false'}" class="${i <= n ? 'on' : ''}">${icone('etoile')}</button>`)}</span></div>`; };
// Deux étiquettes au plus, de la plus utile à la moins utile. Trop d'étiquettes, on n'en lit aucune.
export function etiquettes(o, n = 2) {
  const ou = ['resto', 'decouverte', 'lieu'].includes(o.type) ? ouvertMaintenant(o) : null, l = [], r = rangDe(o);
  if (E.masques[o.cle]) l.push(etat('', 'Masqué')); if (signaleFerme(o.cle)) l.push(etat('mal', 'Fermé, selon toi')); if (o.perso) l.push(etat('', 'À toi'));
  if (ou === false) l.push(etat('mal', 'Fermé maintenant'));
  if (o.type === 'resto' && o.x.michelin) l.push(etat('mich', MICH[o.x.michelin]));
  if (r && !(o.x.michelin === 'etoile')) l.push(badge(o));
  if (o.type === 'activite' && service(o.x) && o.x.enfant.v === 'non') l.push(etat('', 'Entre adultes'));
  else if (o.type === 'activite' && (toutPetit() || !profil().pret)) l.push(etat(...ENF[o.x.enfant.v]));
  if (o.x.club?.piscine) l.push(etat('', 'Piscine'));
  if (o.type === 'resto' && o.x.enfant === 'non') l.push(etat('', 'Plutôt entre adultes'));
  if (o.type === 'plage') { const q = qualite(o); l.push(etat('', q == null ? 'Note non disponible' : `${q} sur 100 aujourd’hui`)); }
  if (ou === true) l.push(etat('bon', 'Ouvert maintenant'));
  if (o.type === 'activite' && o.x.pluie) l.push(etat('', 'À l’abri'));
  if (o.type === 'decouverte' && ['voir', 'faire'].includes(o.g) && toutPetit()) l.push(etat('', 'Âge non évalué'));
  if (o.type === 'lieu') { const p = notePerso(o.cle); if (p) l.unshift(etat('bon', `Ta note : ${nb(p, 1)} sur 5`)); }
  return l.slice(0, n);
}
const sousTitre = (o) => (o.type === 'activite' && genre(o.x) ? `${o.cat}, ${o.region}` : o.type === 'activite' || o.type === 'plage' ? o.region : o.type === 'resto' ? [capital(o.x.styles.slice(0, 2).join(', ')), PRIX[o.x.prixNiveau]?.toLowerCase()].filter(Boolean).join(', ') : o.type === 'decouverte' ? [o.cat, o.region].filter(Boolean).join(', ') : o.cat);
// Le tampon ne sert qu'à l'exceptionnel et à ce qu'il faut éviter. Posé partout, il ne disait plus rien.
const tampon = (s, o) => (s && (s.v === 'non' || (s.v === 'oui' && ECLAIR.detour[1](o) && ['incontournable', 'tresor'].includes(rangDe(o)?.e))) ? h`<span class="tampon ${s.v}">${VCOURT[s.v]}</span>` : '');
const GUIDE = ['activite', 'resto', 'plage'];

export function ligne(o, plus, photo, place) {
  const s = synthese(o), bon = !plus || place ? plat(D.commander?.[o.cle]) : null, g = GUIDE.includes(o.type), ph = g ? photosDe(o) : [], pc = GUIDE.includes(o.type) ? prixCourt(o) : null, vu = E.visites[o.cle] ? etat('', 'Déjà visité') : '';
  // Un lieu du guide a toujours sa grande image : la sienne, ou une photo d'ambiance qui le dit.
  if (g) return h`<li class="carte-l"><button class="grande" data-a="fiche" data-v="${o.cle}"><span class="vue">${ph.length ? h`<img src="${enListe(ph[0].url)}" alt="${ph[0].legende ?? ''}" loading="lazy" data-cle="${o.cle}">` : imageAmbiance(o, { grand: true })}${place ? h`<b class="place">${place}</b>` : tampon(s, o)}${ph.length > 1 ? h`<span class="compte">${icone('photo')}${ph.length}</span>` : ''}</span><span class="tx"><h3>${o.nom}</h3>${pc && o.x.club ? h`<p class="li-prix">${pc}</p>` : ''}${s ? h`<p>${s.p}</p>` : h`<p class="petit">${sousTitre(o)}</p>`}<p class="petit">${s ? `${sousTitre(o)}. ` : ''}${temps(o)}</p>${bon ? h`<p class="li-plat"><span>À commander</span> ${bon}</p>` : ''}${pc && !o.x.club ? h`<p class="li-prix">${pc}</p>` : ''}${etiquettes(o)} ${vu} ${plus}</span></button>${coeur(o)}</li>`;
  if (o.type === 'lieu') return h`<li class="carte-l"><button class="ligne ${photo || photosDe(o).length ? '' : 'sans'}" data-a="fiche" data-v="${o.cle}">${photo || photosDe(o).length ? vignette(o) : ''}<span><h3>${nomDe(o)}</h3><p class="petit">${sansNom(o) ? 'Sans nom sur la carte' : o.cat}. ${temps(o)}</p>${o.x.mot ? h`<p class="mot">${o.x.mot}</p>` : ''}${repere(o) ? h`<p class="mot">Dans les guides : ${repere(o).g.map(([n]) => n).join(', ')}</p>` : ''}${etiquettes(o)} ${vu} ${plus}</span></button></li>`;
  return h`<li class="carte-l"><button class="ligne" data-a="fiche" data-v="${o.cle}">${vignette(o)}<span><h3>${o.nom}</h3><p class="petit">${sousTitre(o)}</p>${s ? h`<p class="mot">${s.p}</p>` : ''}<p class="petit">${temps(o)}</p>${etiquettes(o)} ${vu} ${plus}</span></button></li>`;
}
export const liste = (l, vide) => (l.length ? h`<ul class="liste">${l.map((o) => ligne(o))}</ul>` : h`<p class="vide">${vide}</p>`);

// Carte étroite pour les rangées : une image, un nom, une raison de s'y intéresser.
export function tuile(o, raison, bas, quand) {
  const p = photosDe(o)[0], s = synthese(o), pc = GUIDE.includes(o.type) ? prixCourt(o) : null;
  return h`<li class="carte-l"><button class="tuile" data-a="fiche" data-v="${o.cle}"><span class="vue">${p ? h`<img ${D.images ? 'src' : 'data-plus'}="${taille(p.url, 500)}" alt="${p.legende ?? ''}" loading="lazy" fetchpriority="low" data-cle="${o.cle}">` : imageAmbiance(o, { plus: !D.images })}${quand ? h`<span class="quand">${quand}</span>` : tampon(s, o)}</span><span class="tx"><h3>${o.nom}</h3><p>${raison ?? s?.p ?? sousTitre(o)}</p><p class="petit">${bas ?? [pc, temps(o)].filter(Boolean).join('. ')}</p></span></button>${GUIDE.includes(o.type) ? coeur(o) : ''}</li>`;
}
export const rail = (l) => h`<ul class="rail">${l}</ul>`;

export function lignePlage(c, j = 0, i = 9) {
  const o = trouver('plage', c.plage.id), k = c.composantes, ph = photosDe(o)[0];
  const etiq = [c.plage.eauQualite?.v === false ? etat('mal', 'Eau déclarée non conforme') : '', badge(o), c.plage.auto ? etat('', 'Pas encore évaluée') : ''].filter((x) => x !== '').slice(0, 2), grand = i < 3;
  return h`<div class="carte-l rang-p ${grand ? 'avec' : ''}">${grand ? h`<button class="grande tete" data-a="fiche" data-v="${o.cle}" data-j="${j}" aria-label="Voir ${c.plage.nom}" tabindex="-1"><span class="vue">${ph ? h`<img src="${enListe(ph.url)}" alt="${ph.legende ?? ''}" data-cle="${o.cle}">` : imageAmbiance(o, { grand: true })}</span></button>` : ''}<button class="plage ${grand ? 'suite' : 'photo'}" data-a="fiche" data-v="${o.cle}" data-j="${j}">${grand ? '' : vignette(o)}<span><h3>${c.plage.nom}</h3><p class="petit">${c.plage.region}, ${temps(o).toLowerCase()}</p><p class="petit">${c.vague == null ? (meteoEnRoute(c.plage.id) ? 'Prévisions en chargement' : 'Vagues non disponibles') : k.vagues.valeur}. Sargasses : ${k.sargasses ? k.sargasses.valeur.toLowerCase() : 'non vérifié'}.</p>${etiq}</span>${c.note == null ? h`<span class="n vide">${meteoEnRoute(c.plage.id) ? 'Note en calcul' : c.vague == null && D.erreurs.meteo ? 'Météo sans réponse' : 'Données insuffisantes'}</span>` : h`<span class="n" style="--n:${c.note}%" role="img" aria-label="${c.note} sur 100">${c.note}</span>`}</button>${grand ? coeur(o) : ''}</div>`;
}
