// Page isolée : c'est le seul endroit où du code Google s'exécute. Elle n'est chargée que si le bloc est visible et qu'une clé existe.
// Conditions de Google : le contenu reste dans le composant officiel, avec son attribution, loin de notre carte. Seul le place_id est gardé.
import { compter, lireGoogle, modeGoogle, plein, retenir } from './google.js';
const q = new URLSearchParams(location.hash.slice(1)), cle = q.get('c'), nom = q.get('q'), etat = document.querySelector('#etat'), g = lireGoogle();
const dire = (t) => { etat.hidden = !t; etat.textContent = t; };
const echec = () => dire('Google a refusé la demande. Vérifie la clé, ses restrictions et la facturation dans Google Cloud.');
window.gm_authFailure = echec;
// Le cadre prend la hauteur du contenu : un seul défilement, celui de la fiche.
const cadre = window.frameElement; if (cadre) new ResizeObserver(() => { cadre.style.height = `${Math.max(96, document.body.scrollHeight)}px`; }).observe(document.body);
const el = (n, a = {}, ...e) => { const x = document.createElement(n); for (const [k, v] of Object.entries(a)) x.setAttribute(k, v); x.append(...e); return x; };
function fiche(id) {
  compter();
  const av = modeGoogle() === 'kitAvance', lieu = el('gmp-place-details-place-request', { place: id });
  // La version avancée classe les avis du plus récent au plus ancien. Le composant standard garde l'ordre choisi par Google.
  // Photos d'abord, puis ce qui aide à choisir, puis les avis.
  const d = av ? el('gmp-advanced-place-details', {}, lieu, el('gmp-place-media', { 'lightbox-preferred': '' }), ...['name', 'rating', 'price', 'type', 'accessible-entrance-icon', 'opening-hours', 'popular-times', 'summary', 'type-specific-highlights', 'review-summary'].map((n) => el(`gmp-place-${n}`)), el('gmp-place-reviews', { 'rank-preference': 'newest' }), ...['feature-list', 'phone-number', 'website'].map((n) => el(`gmp-place-${n}`)), el('gmp-place-attribution'))
    : el('gmp-place-details', {}, lieu, el('gmp-place-all-content'));
  d.addEventListener('gmp-load', () => dire('')); d.addEventListener('gmp-error', echec); document.querySelector('#fiche').append(d);
}
function chercher() {
  compter();
  const r = el('gmp-place-text-search-request', { 'text-query': nom, 'max-result-count': '1', 'language-code': 'fr' }), s = el('gmp-place-search', {}, r, el('gmp-place-all-content'));
  s.addEventListener('gmp-load', () => { const id = s.places?.[0]?.id; if (!id) return dire('Google n’a pas trouvé ce lieu.'); retenir(cle, id); s.remove(); fiche(id); });
  s.addEventListener('gmp-error', echec); document.querySelector('#recherche').append(s);
}
if (!g.cle) dire('Aucune clé Google sur cet appareil.');
else if (plein()) dire('Limite de sécurité atteinte sur cet appareil. Rien de plus n’est demandé à Google.');
else {
  window.pret = () => (g.lieux?.[cle] ? fiche(g.lieux[cle]) : chercher());
  const s = document.createElement('script');
  s.src = `https://maps.googleapis.com/maps/api/js?${new URLSearchParams({ key: g.cle, v: 'weekly', loading: 'async', libraries: 'places', language: 'fr', region: 'MX', callback: 'pret' })}`;
  s.onerror = () => dire('Google ne répond pas. Réessaie avec une meilleure connexion.'); document.head.append(s);
}
