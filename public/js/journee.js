// L'écran du concierge : une journée complète, que l'on ajuste une étape à la fois.
import { D, isoJour, previsionDe } from './donnees.js';
import { E, contexte, idRegion, mxnVersCad, position, tous } from './etat.js';
import { h, icone, feuille, tete, nb, jourLong, capital, ciel, ext } from './ui.js';
import { fmtMin, fuseau, REGIONS } from './geo.js';
import { composer, cleDe, heureDe } from './concierge.js';
import { emplacement, parcours } from './emplacement.js';
import { profil, plusJeune } from './profil.js';
import { local } from './heures.js';
import { photosDe, taille } from './decision.js';
import { imageAmbiance } from './images.js';

const FINS = [[780, '13 h'], [930, '15 h 30'], [1080, '18 h'], [1200, '20 h']], DEBUTS = [[480, '8 h'], [540, '9 h'], [600, '10 h'], [720, 'midi'], [840, '14 h']], BUDGETS = [[0, 'sans limite'], [800, '800 pesos'], [1500, '1 500 pesos'], [3000, '3 000 pesos'], [6000, '6 000 pesos']];
const SORTIES = { doux: 1, normal: 2, plein: 3 };
let J = null, P = null; // J : les réglages. P : la journée affichée.
const maintenant = () => local(new Date(), fuseau(position())).min;
export const journee = () => P;

// La journée part d'ici, ou d'une destination demandée au guide : « une journée à Holbox ».
const dela = () => REGIONS.find((r) => r.nom === J.lieu) ?? null;
function calculer() {
  const ctx = { ...contexte(), ...(dela() && { pos: dela() }) }, t = maintenant(), plusTot = J.jour === 0 ? Math.ceil((t + 15) / 15) * 15 : 0, debut = Math.max(J.debut, plusTot);
  // Un départ tardif repousse la fin : trois heures au moins, sans dépasser 21 h.
  P = { ...composer(ctx, { jour: J.jour, debut, fin: Math.max(J.fin, Math.min(1260, debut + 180)), budget: J.budget, age: ctx.age, sorties: profil().pret ? SORTIES[profil().rythme] : 2, sieste: plusJeune() != null ? plusJeune() < 4 : !profil().pret, fixes: J.fixes, sauf: J.sauf }), depart: ctx.pos.nom };
}
export function ouvrirJournee(reglages = {}) {
  const tard = maintenant() >= 960;
  J = { jour: tard ? 1 : 0, debut: 540, fin: 1080, budget: 0, fixes: {}, sauf: new Set(), ...reglages }; if (J.jour === 0 && maintenant() >= 1080) J.jour = 1;
  calculer(); feuille(vue, 'Ma journée', { cle: 'journee' });
}
const repeindre = () => { calculer(); feuille(vue, 'Ma journée', { cle: 'journee' }); };
export function reglerJournee(k, v) { J[k] = +v; J.fixes = {}; if (k !== 'budget') J.sauf = new Set(); repeindre(); }
// Changer une étape garde toutes celles qui la précèdent ; la suite se recale si la route change.
export function autreEtape(slot) {
  const i = P.etapes.findIndex((e) => e.slot === slot); if (i < 0) return false;
  const avant = cleDe(P.etapes[i]), garde = Object.fromEntries(P.etapes.filter((e, k) => e.type && k !== i).map((e) => [e.slot, cleDe(e)]));
  J.sauf.add(avant); J.fixes = garde; calculer();
  const trouve = P.etapes.some((e) => e.slot === slot); if (!trouve) { J.sauf.delete(avant); J.fixes = { ...garde, [slot]: avant }; }
  repeindre(); return trouve;
}
const sel = (k, nom, opts, v) => h`<label class="mot-choix"><span class="cache">${nom}</span><select data-c="journee" data-k="${k}">${opts.map(([x, t]) => h`<option value="${x}" ${x === v ? h`selected` : ''}>${t}</option>`)}</select>${icone('fleche')}</label>`;
const argent = (m) => `${nb(m)} MXN${mxnVersCad(m) ? ` (${nb(mxnVersCad(m))} $ CA)` : ''}`;
const combien = (n) => (n === 1 ? 'un prix' : `${n} prix`);
const prixDe = (e) => (e.cout === 0 ? (e.genre === 'repas' ? '' : 'Entrée gratuite') : e.cout ? `Au plus ${argent(e.cout)}` : 'Prix à vérifier');

function etape(e, i, l) {
  const o = e.type && tous().get(cleDe(e)), libre = i ? e.de - l[i - 1].a - (e.route?.auto ?? 0) : 0, ph = o && photosDe(o)[0];
  return h`${libre >= 45 ? h`<li class="libre"><span></span><p class="petit">Temps libre, ${fmtMin(Math.floor(libre / 5) * 5)}</p></li>` : ''}
  <li><time>${heureDe(e.de)}</time><div>${e.route ? h`<p class="mini">${e.route.auto <= 3 ? 'Tout près' : `${fmtMin(e.route.auto)} de trajet`}</p>` : ''}
    ${o ? h`<button class="vue" data-a="fiche" data-v="${o.cle}" aria-label="Voir ${e.nom}" tabindex="-1">${ph ? h`<img src="${taille(ph.url, 960)}" alt="" loading="lazy" data-cle="${o.cle}">` : imageAmbiance(o, { grand: true })}</button>` : ''}${o ? h`<button class="nom-etape" data-a="fiche" data-v="${o.cle}">${e.nom}</button>` : h`<h3>${e.nom}</h3>`}<p class="petit">Jusqu’à ${heureDe(e.a)}. ${e.genre === 'sieste' ? '' : prixDe(e) ? `${prixDe(e)}.` : ''}</p><p class="raison">${e.raison}</p>${e.decalage ? h`<p class="petit doute">Sur place, il est une heure de ${e.decalage < 0 ? 'moins' : 'plus'} : ${heureDe(e.de + e.decalage)}.</p>` : ''}${e.doute ? h`<p class="petit doute">${e.doute}</p>` : ''}
    ${o ? h`<div class="puces-libres">${ext(emplacement(o).gps, 'Itinéraire', 'puce')}<button class="puce" data-a="autreEtape" data-v="${e.slot}">Autre idée</button></div>` : ''}</div></li>`;
}
function vue() {
  const p = previsionDe(dela() ? idRegion(dela()) : idRegion(), J.jour), l = P.etapes, arrets = l.map((e) => e.type && tous().get(cleDe(e))).filter(Boolean), tour = parcours(arrets), jours = [0, 1, 2, 3, 4, 5, 6].map((n) => [n, n === 0 ? 'Aujourd’hui' : n === 1 ? 'Demain' : capital(jourLong(isoJour(n)).replace(/ \d.*/, ''))]);
  return h`<div class="fiche journee">${tete('Ma journée', `Au départ de ${P.depart}`)}
    <p class="phrase-choix">${sel('jour', 'Quel jour', jours, J.jour)}, de ${sel('debut', 'Heure de départ', DEBUTS, J.debut)} à ${sel('fin', 'Heure du retour', FINS, J.fin)}, budget ${sel('budget', 'Budget', BUDGETS, J.budget)}.</p>
    ${l.length ? h`<div class="bilan"><p><b>${l.length > 1 ? 'Retour' : 'De retour'} vers ${heureDe(P.retour.a)}, ${fmtMin(P.route)} de trajet en tout.</b></p><p class="petit">${P.cout ? `Au plus ${argent(P.cout)} pour votre groupe${P.inconnus ? `, plus ${combien(P.inconnus)} à vérifier` : ''}` : P.inconnus ? `Coût total inconnu, ${combien(P.inconnus)} à vérifier` : 'Tout est gratuit'}.${p ? ` ${ciel(p.code, p.pluie)}, ${nb(p.tmax)} °C, pluie ${p.pluie} %.` : ' Météo pas encore connue pour ce jour.'}</p></div>
    <ol class="etapes">${l.map(etape)}<li><time>${heureDe(P.retour.a)}</time><div><h3>Retour</h3><p class="petit">${fmtMin(P.retour.route.auto)} de trajet.${P.surPlace ? ' Le repas et la sieste se passent sur place.' : ''}</p></div></li></ol>
    <div class="pile"><button class="btn" data-a="garderJournee">Garder cette journée</button><div class="rangee"><button class="btn doux" data-a="partagerJournee">${icone('partage')}Partager</button>${tour ? ext(tour, 'Trajet complet') : ''}</div></div>
    <p class="mini">Les temps de route sont estimés, sans circulation. Les prix prennent le haut de la fourchette connue.</p>` : h`<div class="vide-journee"><h3>Rien ne tient dans ces limites</h3><p>${J.budget ? 'Essaie un budget plus large, ou rentre un peu plus tard.' : 'Essaie un départ plus tôt, un retour plus tard ou un autre jour.'}</p></div>`}</div>`;
}
export const etapesAGarder = () => P.etapes.filter((e) => e.type).map((e) => ({ cle: cleDe(e), heure: `${String(Math.floor(e.de / 60)).padStart(2, '0')}:${String(e.de % 60).padStart(2, '0')}`, minutes: e.a - e.de, cout: e.cout, date: isoJour(P.jour), fuseau: P.fuseau }));
