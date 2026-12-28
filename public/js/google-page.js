// Page isolée : c'est le seul endroit où du code Google s'exécute. Elle n'est chargée que si le bloc est visible et qu'une clé existe.
// Conditions de Google : le contenu reste dans le composant officiel, avec son attribution. Seuls les identifiants de lieux sont gardés.
import { compter, connu, garderTrouvaille, lireGoogle, oterTrouvaille, plein, retenir, trouvailles } from './google.js';
import { distanceKm } from './geo.js';
const q = new URLSearchParams(location.hash.slice(1)), mode = q.get('m') ?? 'fiche', cle = q.get('c'), genre = q.get('t') ?? '', $ = (s) => document.querySelector(s), etat = $('#etat'), zone = $('#fiche'), liste = $('#liste'), g = lireGoogle();
const ici = q.has('lat') && Number.isFinite(+q.get('lat')) ? { lat: +q.get('lat'), lon: +q.get('lon') } : null;
const dire = (t) => { etat.hidden = !t; etat.textContent = t; };
const LIMITE = 'Limite de sécurité atteinte sur cet appareil. Rien de plus n’est demandé à Google.', INTROUVABLE = 'Google n’a pas trouvé ce lieu.';
let refus = false; const echec = () => dire('Google a refusé la demande. Vérifie la clé, ses restrictions et la facturation dans Google Cloud.');
window.gm_authFailure = () => { refus = true; echec(); };
const parent_ = (x) => { if (window.parent !== window) window.parent.postMessage({ guideGoogle: x }, location.origin); };
// Le cadre suit la hauteur du contenu, jusqu'à celle de l'écran : au-delà, une photo agrandie s'ouvrirait hors de vue.
const cadre = window.frameElement; if (cadre) new ResizeObserver(() => { cadre.style.height = `${Math.max(96, document.body.scrollHeight)}px`; }).observe(document.body);
const el = (n, a = {}, ...e) => { const x = document.createElement(n); for (const [k, v] of Object.entries(a)) if (v != null && v !== false) x.setAttribute(k, v === true ? '' : v); x.append(...e); return x; };
const bouton = (t, f, a = {}) => { const b = el('button', { type: 'button', ...a }, t); b.addEventListener('click', () => f(b)); return b; };
const deg = (p) => { const l = p?.location, v = (x) => (typeof x === 'function' ? x.call(l) : x), lat = v(l?.lat), lon = v(l?.lng); return Number.isFinite(lat) && Number.isFinite(lon) ? { lat, lon } : null; };

// Photos et avis filtrés par sujet, avec les mots que les clients écrivent sur place.
const SUJETS = genre === 'plage' ? [['', 'Tout'], ['sargazo', 'Sargasses'], ['niños', 'Enfants'], ['estacionamiento', 'Stationnement']] : genre !== 'resto' ? [['', 'Tout'], ['niños', 'Enfants'], ['precio', 'Prix'], ['espera', 'Attente']] : [['', 'Tout'], ['menú', 'Menu'], ['niños', 'Enfants'], ['precio', 'Prix'], ['espera', 'Attente']];
function fiche(id, { sujet = '', verifier = false, garde = false } = {}) {
  if (!compter('f')) { zone.replaceChildren(); return dire(LIMITE); }
  dire('Chargement depuis Google…');
  const lieu = el('gmp-place-details-place-request', { place: id }), mot = sujet ? { query: sujet } : {};
  // La version avancée classe les avis du plus récent au plus ancien et les filtre. Google choisit l'ordre des blocs.
  const d = el('gmp-advanced-place-details', {}, lieu, el('gmp-place-media', { 'lightbox-preferred': true, ...mot }), ...['name', 'address', 'rating', 'price', 'type', 'accessible-entrance-icon', 'opening-hours', 'popular-times', 'summary', 'type-specific-highlights', 'review-summary'].map((n) => el(`gmp-place-${n}`)), el('gmp-place-reviews', { 'rank-preference': 'newest', ...mot }), ...['feature-list', 'phone-number', 'website'].map((n) => el(`gmp-place-${n}`)), el('gmp-place-attribution'));
  const sujets = el('div', { class: 'sujets', role: 'group', 'aria-label': 'Photos et avis sur' }, ...SUJETS.map(([v, t]) => bouton(t, () => { if (v !== sujet) fiche(id, { sujet: v }); }, { 'aria-pressed': String(v === sujet) })));
  d.addEventListener('gmp-load', () => {
    if (refus) return; dire('');
    // Un sujet sans résultat se dit : une fiche vide laisserait croire à une panne.
    const avis = d.querySelector('gmp-place-reviews')?.searchReviewsCount, photos = d.querySelector('gmp-place-media')?.searchMediaCount;
    if (sujet && avis === 0 && !photos) dire('Aucune photo ni aucun avis sur ce sujet.');
    if (mode === 'lieu') situer(id, d.place);
  });
  d.addEventListener('gmp-error', () => {
    if (refus) return;
    // Un identifiant gardé peut expirer : on le cherche une seule fois de nouveau.
    if (garde && q.get('q')) { retenir(cle, null); zone.replaceChildren(); chercher(); } else echec();
  });
  zone.replaceChildren(sujets, d);
}
function chercher() {
  if (!compter('r')) return dire(LIMITE);
  const r = el('gmp-place-text-search-request', { 'text-query': q.get('q'), 'max-result-count': '1', 'location-bias': ici && `2000@${ici.lat},${ici.lon}` }), s = el('gmp-place-search', {}, r, el('gmp-place-all-content'));
  s.addEventListener('gmp-load', () => {
    if (refus) return; const p = s.places?.[0], o = deg(p); s.remove();
    // Un nom semblable dans une autre ville ne doit jamais passer pour ce lieu.
    if (!p?.id || (ici && o && distanceKm(ici, o) > (q.has('ap') ? 25 : genre === 'resto' ? 2 : 6))) { dire(p?.id ? 'Google propose un lieu du même nom, mais trop loin d’ici. Rien n’est affiché pour éviter une erreur.' : INTROUVABLE); $('#barre').replaceChildren(el('div', { class: 'gestes' }, el('a', { target: '_blank', rel: 'noopener noreferrer', href: `https://www.google.com/maps/search/?${new URLSearchParams({ api: 1, query: q.get('q') })}` }, 'Chercher dans Google Maps'))); return; }
    retenir(cle, p.id); fiche(p.id);
  });
  s.addEventListener('gmp-error', () => { if (!refus) echec(); }); $('#recherche').append(s);
}

// Recherche à proximité : une seule demande pour toute la liste.
let haut = 0;
function chercherAutour() {
  if (!compter('r')) return dire(LIMITE);
  const km = Math.min(50, Math.max(0.5, +q.get('km') || 3)), dy = km / 111.32, dx = km / (111.32 * Math.cos((ici.lat * Math.PI) / 180)), f = (n) => n.toFixed(5);
  const r = el('gmp-place-text-search-request', { 'text-query': q.get('q'), 'max-result-count': '20', 'is-open-now': q.has('ouvert'), 'min-rating': q.get('note') || null, 'rank-preference': q.has('proche') ? 'distance' : null, 'location-restriction': `${f(ici.lat - dy)},${f(ici.lon - dx)}|${f(ici.lat + dy)},${f(ici.lon + dx)}` });
  const s = el('gmp-place-search', { selectable: true }, r, el('gmp-place-all-content'));
  s.addEventListener('gmp-load', () => { if (!refus) dire(s.places?.length ? '' : 'Google n’a rien trouvé avec ces critères. Élargis le rayon ou retire un filtre.'); });
  s.addEventListener('gmp-error', () => { if (!refus) echec(); });
  s.addEventListener('gmp-select', (e) => { const p = e.place; if (!p?.id) return; haut = scrollY; liste.hidden = true; barre(p.id, deg(p)); fiche(p.id); scrollTo(0, 0); });
  liste.append(s);
}
const retour = () => { zone.replaceChildren(); $('#barre').replaceChildren(); $('#bas').replaceChildren(); dire(''); liste.hidden = false; scrollTo(0, haut); };
const trajet = (id, p) => el('a', { target: '_blank', rel: 'noopener noreferrer', href: `https://www.google.com/maps/dir/?${new URLSearchParams({ api: 1, destination: p ? `${p.lat},${p.lon}` : 'México', destination_place_id: id })}` }, 'Itinéraire');
const situer = (id, p) => { const a = $('#barre a'), o = deg(p); if (a && o) a.replaceWith(trajet(id, o)); };
function barre(id, p) {
  const k = connu(id), deja = () => trouvailles().find((x) => x.id === id), z = $('#barre'), b = el('div', { class: 'gestes' }, trajet(id, p));
  if (k) b.append(bouton('Fiche du guide', () => parent_({ v: 'fiche', c: k })));
  const champ = el('input', { type: 'text', maxlength: '60', autocomplete: 'off', enterkeyhint: 'done' }), saisie = el('div', { class: 'saisie', hidden: true }, el('label', {}, 'Le nom que tu veux lui donner', champ), bouton('Garder ce lieu', () => { if (!champ.value.trim()) return champ.focus(); const ok = garderTrouvaille(id, champ.value); saisie.hidden = true; peindre(); parent_({ v: ok ? 'garde' : 'plein' }); }));
  const garde = bouton('', () => { if (deja()) { oterTrouvaille(id); peindre(); parent_({ v: 'ote' }); } else { saisie.hidden = false; champ.focus(); } }), peindre = () => { garde.textContent = deja() ? 'Gardé, retirer' : 'Garder'; };
  peindre(); b.append(garde); z.replaceChildren(...(mode === 'liste' && liste.childElementCount ? [bouton('Retour aux résultats', retour, { class: 'retour' })] : []), b, saisie);
  $('#bas').replaceChildren(...(liste.childElementCount ? [bouton('Retour aux résultats', retour, { class: 'retour' })] : []));
}

if (!g.cle) dire('Aucune clé Google sur cet appareil.');
else if (plein()) dire(LIMITE);
else {
  window.pret = () => {
    if (mode === 'liste') return ici && q.get('q') ? chercherAutour() : dire(INTROUVABLE);
    if (mode === 'lieu') { barre(q.get('id'), null); return fiche(q.get('id')); }
    return g.lieux?.[cle] ? fiche(g.lieux[cle], { garde: true }) : chercher();
  };
  const s = document.createElement('script');
  s.src = `https://maps.googleapis.com/maps/api/js?${new URLSearchParams({ key: g.cle, v: 'weekly', loading: 'async', libraries: 'places', language: 'fr', region: 'MX', callback: 'pret' })}`;
  s.onerror = () => dire('Google ne répond pas. Réessaie avec une meilleure connexion.'); document.head.append(s);
}
