// Google Places UI Kit, désactivé par défaut. La clé reste dans la mémoire de cet appareil, jamais dans le dépôt ni dans une sauvegarde.
import { garder } from './donnees.js';
import { h, ext, nb } from './ui.js';
// Tarifs publics de Google, en dollars américains par 1 000 demandes, et part gratuite chaque mois. Lus le 26 décembre 2026.
export const TARIFS = { lu: '2026-12-26', url: 'https://developers.google.com/maps/billing-and-pricing/pricing', kit: { prix: 1, gratuit: 10000 }, kitAvance: { prix: 5, gratuit: 5000 }, details: { prix: 25, gratuit: 1000 }, photos: { prix: 7, gratuit: 1000 } };
const facture = (n, t) => (Math.max(0, n - t.gratuit) / 1000) * t.prix;
// Coût d'un mois selon le nombre de fiches ouvertes. L'API brute paie chaque photo ; le composant officiel les inclut.
export const coutMois = (fiches, photos = 5) => ({ kit: facture(fiches, TARIFS.kit), kitAvance: facture(fiches, TARIFS.kitAvance), api: facture(fiches, TARIFS.details) + facture(fiches * photos, TARIFS.photos) });
// Deux téléphones à cette limite restent sous la part gratuite. Le vrai plafond, 150 par jour, se règle dans Google Cloud.
export const LIMITES = { kit: 4000, kitAvance: 2300 }, LIMITE_JOUR = 75, PLAFOND_CLOUD = 150;
const jour = () => new Date().toISOString().slice(0, 10), mois = () => jour().slice(0, 7);
export const lireGoogle = () => garder.lire('google', {});
export const compte = () => { const g = lireGoogle(); return g.mois === mois() ? g.n ?? 0 : 0; };
export const compteJour = () => { const g = lireGoogle(); return g.jour === jour() ? g.nj ?? 0 : 0; };
export const modeGoogle = () => (lireGoogle().avance === false ? 'kit' : 'kitAvance');
export const limite = () => LIMITES[modeGoogle()];
export const plein = () => compte() >= limite() || compteJour() >= LIMITE_JOUR;
export const regler = (x) => garder.ecrire('google', { ...lireGoogle(), ...x });
export const compter = () => regler({ mois: mois(), n: compte() + 1, jour: jour(), nj: compteJour() + 1 });
export const retenir = (c, id) => regler({ lieux: { ...lireGoogle().lieux, [c]: id } });
export const reglerCle = (cle) => { const { cle: _, ...g } = lireGoogle(); garder.ecrire('google', cle ? { ...g, cle } : g); };
const lienMaps = (recherche) => `https://www.google.com/maps/search/?api=1&query=${recherche}`;
export function blocGoogle(o, recherche) {
  const g = lireGoogle(), u = lienMaps(recherche);
  if (!g.cle) return h`<div class="google"><a class="versgoogle" href="${u}" target="_blank" rel="noopener noreferrer"><b>Photos, note et avis récents</b><span>Ouvrir ce lieu dans Google Maps</span></a></div>`;
  if (plein()) return h`<div class="google"><p class="petit">Limite de sécurité atteinte ${compteJour() >= LIMITE_JOUR ? 'pour aujourd’hui' : 'ce mois-ci'} : rien de plus n’est demandé à Google.</p>${ext(u, 'Ouvrir dans Google Maps')}</div>`;
  return h`<div class="google" ${g.auto === false ? '' : h`data-auto`}><h3>En direct de Google</h3><button class="btn doux large" data-a="google" data-v="${o.cle}">Voir les photos, la note et les avis récents</button></div>`;
}
export function ouvrirGoogle(o, bouton) {
  const f = document.createElement('iframe'); f.title = `Photos, note et avis Google de ${o.nom}`; f.src = `google.html#${new URLSearchParams({ c: o.cle, q: `${o.nom}, ${o.region ?? ''}, México` })}`; bouton.replaceWith(f);
}
// Charge le bloc quand il arrive à l'écran, jamais avant : une fiche survolée ne consomme rien.
export function surveillerGoogle(d, o) {
  const z = d.querySelector('.google[data-auto]'), b = z?.querySelector('button'); if (!b || !navigator.onLine) return;
  const v = new IntersectionObserver((l) => { if (l.some((x) => x.isIntersecting)) { v.disconnect(); if (b.isConnected) ouvrirGoogle(o, b); } }, { root: d, threshold: 0.6 }); v.observe(b);
}
const usd = (n) => (n < 0.005 ? '0 $' : `${nb(n, 2)} $ US`);
const form = () => h`<form class="pile" data-f="google"><label class="champ">Clé Google<input name="cle" type="password" autocomplete="off" autocapitalize="off" spellcheck="false" required minlength="30"></label><button class="btn">Activer sur cet appareil</button></form>`;
export function reglages() {
  const g = lireGoogle(), CAS = [[600, '20 fiches par jour'], [3000, '100 fiches par jour'], [12000, '400 fiches par jour']], site = location.origin.startsWith('https') ? `${location.origin}/*` : 'l’adresse de ce guide suivie de /*';
  return h`<section class="bloc pile" id="google"><h2>Photos et avis Google</h2><p>${g.cle ? `Activé sur cet appareil. ${nb(compteJour())} demandes aujourd’hui sur ${LIMITE_JOUR}, ${nb(compte())} ce mois-ci sur ${nb(limite())}. Au-delà, tout s’arrête.` : 'Désactivé. Rien n’est envoyé à Google et rien n’est facturé.'}</p>
    ${g.cle ? h`<label class="coche"><input type="checkbox" data-c="googleAuto" ${g.auto === false ? '' : h`checked`}><span>Charger quand le bloc Google arrive à l’écran</span></label><label class="coche"><input type="checkbox" data-c="googleAvance" ${modeGoogle() === 'kitAvance' ? h`checked` : ''}><span>Avis du plus récent au plus ancien. 5 000 demandes gratuites par mois, puis 5 $ US par 1 000.</span></label><button class="btn doux" data-a="googleRetirer">Retirer ma clé</button>` : h`<details><summary>Combien ça coûterait</summary><div><table class="tarifs"><thead><tr><th scope="col">Par mois</th><th scope="col">Standard</th><th scope="col">Avis récents</th><th scope="col">API brute</th></tr></thead><tbody>${CAS.map(([n, t]) => { const c = coutMois(n); return h`<tr><th scope="row">${t}</th><td>${usd(c.kit)}</td><td>${usd(c.kitAvance)}</td><td>${usd(c.api)}</td></tr>`; })}</tbody></table><p class="petit">Le guide utilise la colonne « Avis récents ». Avec un plafond de ${PLAFOND_CLOUD} demandes par jour dans Google Cloud, un mois ne peut pas dépasser 4 650 demandes, sous les 5 000 gratuites. Tarifs de <a href="${TARIFS.url}" target="_blank" rel="noopener noreferrer">Google</a>, lus le 26 décembre 2026.</p></div></details>
    <details><summary>Essayer sans carte de crédit</summary><div><p>Google offre une clé de démonstration : aucun mode de paiement, 100 demandes par jour, puis arrêt jusqu’au lendemain. Elle sert à essayer, pas à un usage permanent, et Google prévient que les photos et les avis de clients peuvent en être exclus.</p>${ext('https://developers.google.com/maps/demo-key', 'Page de la clé de démonstration')}<p class="petit">Tu acceptes toi-même les conditions de Google, puis tu colles la clé ici.</p>${form()}</div></details>
    <details><summary>Activer pour de bon</summary><div><p>Google exige une carte de crédit, même pour la part gratuite. L’ordre des étapes compte : le plafond d’abord, la clé ensuite.</p><ol class="pas"><li>Crée un projet dans Google Cloud, puis active « Maps JavaScript API » et « Places UI Kit ».</li><li>Dans « Quotas », limite chaque service à ${PLAFOND_CLOUD} demandes par jour. C’est ce plafond qui bloque les frais.</li><li>Crée une clé. Restriction d’application : sites web, avec ${site}</li><li>Restriction d’API : seulement ces deux services.</li><li>Ajoute une alerte de budget à 1 $. Elle prévient, elle n’arrête rien.</li><li>Colle la clé ici.</li></ol><div class="rangee">${ext('https://developers.google.com/maps/billing-and-pricing/manage-costs', 'Régler le plafond')}${ext('https://developers.google.com/maps/api-security-best-practices', 'Restreindre la clé')}</div>${form()}</div></details>`}
    <p class="mini">En activant cette option, tu acceptes les <a href="https://maps.google.com/help/terms_maps/" target="_blank" rel="noopener noreferrer">conditions de Google Maps</a> et les <a href="https://policies.google.com/privacy" target="_blank" rel="noopener noreferrer">règles de confidentialité de Google</a>.</p></section>`;
}
