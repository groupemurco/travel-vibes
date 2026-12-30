import { DESTINATION } from './destination.js';
export class Brut { constructor(s) { this.s = s; } toString() { return this.s; } }
const ech = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const val = (v) => (v instanceof Brut ? v.s : Array.isArray(v) ? v.map(val).join('') : v == null || v === false || v === true ? '' : ech(v));
export const h = (t, ...v) => new Brut(t.reduce((a, s, i) => a + s + (i < v.length ? val(v[i]) : ''), ''));
export const $ = (s, r = document) => r.querySelector(s);

const I = {
  accueil: 'M12 4v2M5 7l1.4 1.4M19 7l-1.4 1.4M8 13a4 4 0 0 1 8 0M3 13h2M19 13h2M3 17c2-1.5 4-1.5 6 0s4 1.5 6 0 4-1.500 6 0M3 21c2-1.500 4-1.500 6 0s4 1.500 6 0 4-1.500 6 0',
  carte: 'M12 21s-7-6.200-7-11.500a7 7 0 0 1 14 0C19 14.800 12 21 12 21zM12 12a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5z',
  explorer: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM15.500 8.500l-2 5-5 2 2-5z',
  plan: 'M4 6h16v14H4zM4 10h16M8 3v4M16 3v4M8 14h3',
  pratique: 'M4 8h16v12H4zM9 8V5h6v3M12 11v6M9 14h6',
  plage: 'M12 5v16M3 13a9 8 0 0 1 18 0zM5 21h14',
  activite: 'M3 20l6-11 4 7 2-3 6 7zM17 8a2 2 0 1 0 0-4 2 2 0 0 0 0 4z',
  resto: 'M7 3v8M4 3v5a3 3 0 0 0 6 0V3M7 11v10M17 3c-2 1-3 4-3 8h3v10',
  destination: 'M12 3l2.6 5.6 6.1.7-4.500 4.200 1.200 6L12 16.500 6.600 19.500l1.200-6L3.300 9.300l6.100-.7z',
  lieu: 'M4 9h16l-2 11H6zM8 9l4-6 4 6',
  viser: 'M12 18a6 6 0 1 0 0-12 6 6 0 0 0 0 12zM12 2v4M12 18v4M2 12h4M18 12h4',
  loupe: 'M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM16.500 16.500L21 21',
  coeur: 'M12 20S3.500 15 3.500 8.900A4.700 4.700 0 0 1 12 6.200a4.700 4.700 0 0 1 8.500 2.700C20.500 15 12 20 12 20z',
  ok: 'M5 12.500l4.500 4.500L19 7.500', cache: 'M4 4l16 16M9.500 5.600A9.500 9.500 0 0 1 12 5.300c5 0 8.500 4.200 9.500 6.700a12 12 0 0 1-2.600 3.700M6.300 7.400A12 12 0 0 0 2.500 12c1 2.500 4.500 6.700 9.500 6.700 1.600 0 3-.4 4.200-1', etoile: 'M12 3.500l2.600 5.500 6 .8-4.400 4.200 1.100 6L12 17l-5.300 3 1.100-6-4.400-4.200 6-.8z', cadeau: 'M4 11h16v9H4zM3 7h18v4H3zM12 7v13M12 7S10.500 3 8 3.500 8 7 12 7zM12 7s1.500-4 4-3.500S16 7 12 7z',
  route: 'M12 3l9 9-9 9-9-9zM9 14v-2.500h5.500M12.500 9.500l2 2-2 2',
  partage: 'M12 15V4M8 7.500L12 3.500l4 4M6 11H5v9h14v-9h-1',
  photo: 'M4 7h4l1.500-2h5L16 7h4v12H4zM12 16a3 3 0 1 0 0-6 3 3 0 0 0 0 6z',
  filtre: 'M4 7h9M17 7h3M4 17h3M11 17h9M15 9.500a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5zM9 19.500a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5z',
  horloge: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7v5l3.500 2',
  fleche: 'M7 10l5 5 5-5',
  soin: 'M10 4h4v6h6v4h-6v6h-4v-6H4v-4h6z',
};
export const icone = (n) => h`<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="${I[n] ?? I.lieu}"/></svg>`;

const TZ = DESTINATION.fuseau;
const nombres = {};
export const nb = (x, d = 0) => (nombres[d] ??= new Intl.NumberFormat('fr-CA', { maximumFractionDigits: d })).format(Number(x));
export const jourLong = (iso) => new Intl.DateTimeFormat('fr-CA', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' }).format(new Date(`${iso.slice(0, 10)}T12:00:00Z`));
export const jourCourt = (iso) => new Intl.DateTimeFormat('fr-CA', { weekday: 'short', day: 'numeric', timeZone: 'UTC' }).format(new Date(`${iso.slice(0, 10)}T12:00:00Z`));
export function quand(d) {
  if (!d) return null;
  if (d.length <= 10) return new Intl.DateTimeFormat('fr-CA', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${d}T12:00:00Z`));
  return new Intl.DateTimeFormat('fr-CA', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', timeZone: TZ }).format(new Date(d));
}
export const capital = (s) => s[0].toUpperCase() + s.slice(1);
const CIEL = [[0, 'Ciel dégagé'], [1, 'Plutôt ensoleillé'], [2, 'Partiellement nuageux'], [3, 'Couvert'], [48, 'Brouillard'], [57, 'Bruine'], [67, 'Pluie'], [77, 'Pluie'], [82, 'Averses'], [94, 'Averses'], [99, 'Orages']];
// Une bruine annoncée avec presque aucun risque de pluie est un ciel nuageux.
export const ciel = (c, pluie) => (c >= 51 && c <= 57 && pluie < 25 ? ciel(3) : c == null ? 'Non disponible' : (CIEL.find(([n]) => c <= n) ?? CIEL.at(-1))[1]);

let minuterie;
export function dire(t, geste) { const z = $('#avis'); z.innerHTML = h`<p>${t}${geste && h`<button data-a="${geste[0]}">${geste[1]}</button>`}</p>`; clearTimeout(minuterie); minuterie = setTimeout(() => { z.innerHTML = ''; }, geste ? 15000 : 4200); }
// Feuilles empilées. Chaque ouverture ajoute une étape à l'historique : le bouton Retour d'Android referme une seule couche.
let pile = [], retour = null;
const D = () => $('#feuille');
function peindre({ contenu, nom, apres, y = 0 }) {
  const d = D(); d.setAttribute('aria-label', nom); d.innerHTML = typeof contenu === 'function' ? contenu() : contenu; if (!d.open) d.showModal(); d.scrollTop = y; d.focus({ preventScroll: true }); apres?.(d);
}
export function feuille(contenu, nom = 'Fiche', { apres, cle = nom } = {}) {
  if (retour) { retour.then(() => feuille(contenu, nom, { apres, cle })); return; }
  const haut = pile.at(-1), f = { contenu, nom, apres, cle };
  if (haut && D().open && haut.cle === cle) { f.y = D().scrollTop; pile[pile.length - 1] = f; } else { if (haut) haut.y = D().scrollTop; pile.push(f); history.pushState({ f: pile.length }, ''); }
  peindre(f);
}
export function fermer(historique = true) {
  const n = pile.length; pile = []; if (D().open) D().close();
  if (!n || !historique) return retour ?? Promise.resolve();
  retour = new Promise((ok) => { const fin = () => { removeEventListener('popstate', fin); clearTimeout(m); retour = null; ok(); }, m = setTimeout(fin, 1500); addEventListener('popstate', fin); });
  history.go(-n); return retour;
}
export const enRetour = () => retour;
export const feuilleOuverte = () => (D().open ? pile.at(-1)?.cle : undefined);
export function preparerFeuille() { // La touche Retour du système passe d'abord par le dialogue lui-même.
  history.replaceState(null, '');
  addEventListener('popstate', (e) => { const n = e.state?.f ?? 0; if (retour || pile.length <= n) return; pile = pile.slice(0, n); if (n) peindre(pile.at(-1)); else if (D().open) D().close(); });
  D().addEventListener('cancel', (e) => { if (pile.length > 1) { e.preventDefault(); history.back(); } });
  D().addEventListener('close', () => { if (pile.length && !D().open) fermer(); }); // L'événement arrive en différé : une nouvelle fiche peut déjà être ouverte.
}
export const tete = (titre, sous) => h`<div class="haut"><div><h2>${titre}</h2>${sous && h`<p class="petit">${sous}</p>`}</div><button class="fermer" data-a="fermer" aria-label="Fermer">×</button></div>`;
export const puce = (a, v, t, on) => h`<button class="puce" data-a="${a}" data-v="${v}" aria-pressed="${on ? 'true' : 'false'}">${t}</button>`;
export const ext = (u, t, c = 'btn doux') => h`<a class="${c}" href="${u}" target="_blank" rel="noopener noreferrer">${t}</a>`;
// Les deux boutons Google Maps, identiques partout : voir la fiche de l'établissement, ou préparer le trajet.
export const boutonsMaps = (e, classe = 'rangee maps') => h`<div class="${classe}"><a class="btn doux" href="${e.fiche}" target="_blank" rel="noopener noreferrer">Voir sur Google Maps</a><a class="btn" href="${e.gps}" target="_blank" rel="noopener noreferrer">${icone('route')}Itinéraire</a></div>`;
