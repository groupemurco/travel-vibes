// « En chemin » : ce qui vaut un arrêt entre ici et la destination, avec le vrai détour en minutes.
import { tableRoute, traceRoute } from './donnees.js';
import { departPour, E, ouvertMaintenant, position, qualite, rangDe, tous, classement } from './etat.js';
import { $, dire, feuille, h, icone, puce, tete } from './ui.js';
import { distanceKm, fmtKm, fmtMin, ile, regionDe, trajet } from './geo.js';
import { photosDe, prixCourt, synthese, taille } from './decision.js';
import { vignetteAmbiance } from './images.js';
import { dans, service } from './genres.js';
import { toutPetit, profil } from './profil.js';
import { DESTINATION } from './destination.js';

// Une île se rejoint en bateau : la route s'arrête à l'embarcadère.
const parRoute = (p) => { const i = ile(p), q = i && DESTINATION.quais[i]; return q ? { lat: q[1], lon: q[2], nom: q[0], bateau: i } : p; };
// Distance d'un point à une ligne brisée, et avancement en kilomètres depuis le départ.
export function surLigne(p, ligne) {
  let mieux = { d: Infinity, km: 0 }, fait = 0; const r = Math.PI / 180, x = (q) => q.lon * Math.cos(p.lat * r) * 111.32, y = (q) => q.lat * 110.57;
  for (let i = 1; i < ligne.length; i++) {
    const a = ligne[i - 1], b = ligne[i], dx = x(b) - x(a), dy = y(b) - y(a), n = dx * dx + dy * dy, t = n ? Math.max(0, Math.min(1, ((x(p) - x(a)) * dx + (y(p) - y(a)) * dy) / n)) : 0;
    const d = Math.hypot(x(p) - x(a) - t * dx, y(p) - y(a) - t * dy), long = Math.sqrt(n); if (d < mieux.d) mieux = { d, km: fait + t * long }; fait += long;
  }
  return { ...mieux, total: fait };
}
const THEMES = { tout: ['Tout', () => true], bain: ['Se baigner', (o) => o.type === 'plage' || o.x.types?.some((t) => ['cenote', 'plage'].includes(t))], voir: ['Visiter', (o) => dans('visiter')(o) || o.type === 'decouverte'], manger: ['Manger', (o) => o.type === 'resto'], pause: ['Pause avec un petit', (o) => (o.type === 'activite' && o.x.enfant.v === 'oui') || dans('petits', 'jeux')(o) || dans('petits', 'douceur')(o)] };
const lent = [15, 30, 60];
// Choix sans réseau : proche de la route, ni au départ ni à l'arrivée, avec un détour estimé.
export function arrets(liste, de, a, ligne, { max = 30, note = () => 0, n = 14 } = {}) {
  const direct = trajet(de, a).auto ?? 0;
  return liste.map((o) => ({ o, ...surLigne(o, ligne) })).filter((x) => x.d <= Math.min(18, max * 0.6 + 2) && ile(x.o) === ile(de) && distanceKm(de, x.o) > 6 && distanceKm(a, x.o) > 4 && x.km > 4 && x.total - x.km > 3) // Un lieu derrière le départ ou au-delà de l'arrivée n'est pas en chemin.
   
    .map((x) => ({ ...x, detour: Math.max(0, Math.round((trajet(de, x.o).auto ?? 999) + (trajet(x.o, a).auto ?? 999) - direct)), approx: true })).filter((x) => x.detour <= max + 15)
    .map((x) => ({ ...x, s: note(x.o) - x.detour * 1.1 })).sort((p, q) => q.s - p.s).slice(0, n);
}
// Le trajet part de toi, pas de la destination que tu regardes. Trop près, il n'y a pas de route à remplir.
let S = null, tour = 0;
const NIVEAU = { incontournable: 25, tresor: 20, populaire: 10 };
const noteDe = (o) => { const s = synthese(o); return (qualite(o) ?? 35) * 0.5 + (NIVEAU[rangDe(o)?.e] ?? 0) + ({ oui: 18, selon: 4, non: -60 }[s?.v] ?? 0) + (photosDe(o).length ? 6 : 0) + (ouvertMaintenant(o) === false ? -8 : 0) - (o.type === 'lieu' ? 14 : 0); };
const candidats = () => [...tous().values()].filter((o) => THEMES[S.theme][1](o) && !o.x.approx && !(o.type === 'decouverte' && !o.x.e) && (o.type !== 'lieu' || S.theme === 'pause') && !(o.type === 'activite' && service(o.x) && S.theme !== 'manger') && !((toutPetit() || !profil().pret) && (o.x.enfant?.v === 'non' || o.x.enfant === 'non')));
function calculer() { S.arrets = arrets(candidats(), S.de, S.a, S.ligne, { max: S.max, note: noteDe }); }
export function ouvrirChemin(dest, nom) {
  const p = departPour(dest, 5); if (!p) { dire('Tu y es presque : pas besoin d’arrêt en chemin.'); return; } const a = parRoute(dest), de = parRoute(p);
  S = { nom, de, a, max: S?.max ?? 30, theme: 'tout', ligne: [de, a], choisis: new Set(), etat: 'estimation', min: trajet(de, a).auto };
  calculer(); montrer(); preciser();
}
// Le tracé et les détours exacts viennent du serveur public et gratuit d'OSRM. Sans réponse, l'estimation reste, et elle est annoncée.
async function preciser() {
  const n = ++tour; S.etat = navigator.onLine ? 'calcul' : 'estimation'; montrer();
  try {
    if (!S.trace) { const r = await traceRoute(S.de, S.a); if (n !== tour) return; Object.assign(S, { trace: true, ligne: r.ligne, min: r.min, km: r.km }); calculer(); }
    if (S.arrets.length) {
      const m = await tableRoute([S.de, S.a, ...S.arrets.map((x) => x.o)]); if (n !== tour) return; const direct = m[0][1];
      S.arrets = S.arrets.map((x, i) => (m[0][i + 2] == null || m[i + 2][1] == null ? x : { ...x, detour: Math.max(0, Math.round((m[0][i + 2] + m[i + 2][1] - direct) / 60)), approx: false }));
    }
    S.etat = 'exact';
  } catch { if (n !== tour) return; S.etat = 'estimation'; }
  montrer();
}
const vus = () => S.arrets.filter((x) => x.detour <= S.max).sort((a, b) => a.km - b.km);
export function lienArrets(de, a, etapes) { // Google Maps accepte neuf étapes au plus dans un lien.
  const p = (x) => `${(+x.lat).toFixed(6)},${(+x.lon).toFixed(6)}`; return `https://www.google.com/maps/dir/?api=1&origin=${p(de)}&destination=${p(a)}&travelmode=driving${etapes.length ? `&waypoints=${encodeURIComponent(etapes.slice(0, 9).map(p).join('|'))}` : ''}`;
}
function contenu() {
  const l = vus(), ch = l.filter((x) => S.choisis.has(x.o.cle)), detour = ch.reduce((s, x) => s + x.detour, 0);
  return h`<div class="fiche">${tete(`En chemin vers ${S.nom}`, `Depuis ${S.de.nom}${S.a.bateau ? `, jusqu’au bateau à ${S.a.nom}` : ''}. ${fmtMin(S.min)} sans arrêt${S.km ? `, ${fmtKm(S.km)}` : ''}.`)}
    <div class="puces" role="group" aria-label="Genre d’arrêt">${Object.entries(THEMES).map(([k, [n]]) => puce('cheminTheme', k, n, S.theme === k))}</div>
    <div class="puces" role="group" aria-label="Détour permis">${lent.map((n) => puce('cheminMax', n, `${n} min de détour`, S.max === n))}</div>
    <p class="petit" role="status">${{ calcul: 'Calcul des vrais détours…', exact: 'Détours calculés par la route, sans la circulation.', estimation: 'Détours estimés : le calcul de route ne répond pas en ce moment.' }[S.etat]}</p>
    ${l.length ? h`<ol class="arrets">${l.map((x) => { const { o } = x, s = synthese(o), p = photosDe(o)[0], on = S.choisis.has(o.cle), pl = o.type === 'plage' && classement(0).find((c) => c.plage.id === o.id)?.note; return h`<li><span class="km">${fmtKm(x.km)}</span><div><button class="ligne courte" data-a="fiche" data-v="${o.cle}">${p ? h`<img class="vignette" src="${taille(p.url, 330)}" alt="" loading="lazy" data-cle="${o.cle}">` : vignetteAmbiance(o)}<span><h3>${o.nom}</h3><p class="petit">${x.detour < 2 ? 'Sur ta route' : `${x.detour} min de détour`}${pl ? `. ${pl} sur 100 aujourd’hui` : ''}</p><p class="petit">${[s?.p ?? o.cat, ['activite', 'resto'].includes(o.type) ? prixCourt(o) : null].filter(Boolean).join(' ')}</p></span></button><button class="puce" data-a="cheminArret" data-v="${o.cle}" aria-pressed="${on ? 'true' : 'false'}">${on ? 'Arrêt ajouté' : 'Ajouter cet arrêt'}</button></div></li>`; })}</ol>` : h`<p class="vide">Rien de vérifié sur cette route avec ce détour. Permets un détour plus long, ou change de genre.</p>`}</div>
    <div class="barre seule"><a class="btn" href="${lienArrets(S.de, S.a, ch.map((x) => x.o))}" target="_blank" rel="noopener noreferrer">${icone('route')}${ch.length ? `Partir avec ${ch.length} arrêt${ch.length > 1 ? 's' : ''}${detour ? `, ${fmtMin(detour)} de plus` : ''}` : 'Partir sans arrêt'}</a></div>`;
}
function montrer() { const d = $('#feuille'); if (S.vu && !(d.open && d.getAttribute('aria-label') === 'En chemin')) return; S.vu = true; feuille(contenu, 'En chemin', { cle: 'chemin' }); }
export const regler = (k, v) => { S[k] = k === 'max' ? +v : v; calculer(); montrer(); preciser(); };
export const basculerArret = (c) => { if (S.choisis.has(c)) S.choisis.delete(c); else S.choisis.add(c); montrer(); };
export const encours = () => S;
export function choisirDestination(options) {
  feuille(() => h`<div class="fiche">${tete('Des arrêts en chemin', `Tu pars de ${position().nom}. Où vas-tu ?`)}<div class="puces-libres">${options.map((r) => h`<button class="puce" data-a="cheminVers" data-v="${r.lat}|${r.lon}|${r.nom}">${r.nom}</button>`)}</div><p class="petit">Pour un lieu précis, ouvre sa fiche et touche « En chemin ».</p></div>`, 'Où vas-tu ?', { cle: 'chemin-vers' });
}
