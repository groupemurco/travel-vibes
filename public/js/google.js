// Google Places UI Kit, désactivé par défaut. La clé reste dans la mémoire de cet appareil, jamais dans le dépôt ni dans une sauvegarde.
import { garder } from './donnees.js';
import { h, ext, nb } from './ui.js';
// Tarifs publics de Google, en dollars américains par 1 000 demandes, et part gratuite chaque mois. Lus le 27 décembre 2026.
export const TARIFS = { lu: '2026-12-27', url: 'https://developers.google.com/maps/billing-and-pricing/pricing', kit: { prix: 1, gratuit: 10000 }, kitAvance: { prix: 5, gratuit: 5000 }, details: { prix: 25, gratuit: 1000 }, photos: { prix: 7, gratuit: 1000 } };
const facture = (n, t) => (Math.max(0, n - t.gratuit) / 1000) * t.prix;
// Coût d'un mois selon le nombre de fiches ouvertes. L'API brute paie chaque photo ; le composant officiel les inclut.
export const coutMois = (fiches, photos = 5) => ({ kit: facture(fiches, TARIFS.kit), kitAvance: facture(fiches, TARIFS.kitAvance), api: facture(fiches, TARIFS.details) + facture(fiches * photos, TARIFS.photos) });
// Un seul plafond pour toutes les demandes, calculé sur la plus petite part gratuite, 5 000, avec une marge. Il se partage entre les téléphones qui utilisent la clé.
export const PLAFOND_MOIS = 4600, PLAFOND_CLOUD = 150, TELEPHONES = [1, 2, 3, 4];
const pacifique = new Intl.DateTimeFormat('sv-SE', { timeZone: 'America/Los_Angeles', year: 'numeric', month: '2-digit', day: '2-digit' });
// Google remet ses compteurs à zéro à minuit, heure du Pacifique : le guide compte de la même façon.
export const jourGoogle = (t = new Date()) => pacifique.format(t);
const mois = () => jourGoogle().slice(0, 7);
export const lireGoogle = () => garder.lire('google', {});
export const telephones = () => { const t = lireGoogle().tel; return TELEPHONES.includes(t) ? t : 2; };
export const limite = () => Math.floor(PLAFOND_MOIS / telephones());
export const limiteJour = () => Math.floor(PLAFOND_CLOUD / telephones());
export const compte = () => { const g = lireGoogle(); return g.mois === mois() ? g.n ?? 0 : 0; };
export const compteJour = () => { const g = lireGoogle(); return g.jour === jourGoogle() ? g.nj ?? 0 : 0; };
export const reste = () => Math.max(0, Math.min(limite() - compte(), limiteJour() - compteJour()));
export const plein = () => reste() === 0;
export const regler = (x) => garder.ecrire('google', { ...lireGoogle(), ...x });
// genre : « f » pour une fiche avec photos et avis, « r » pour une recherche. Compté avant l'envoi : une demande ratée compte aussi.
// Une demande qui ne peut pas être comptée n'est pas envoyée : la réponse est alors fausse.
export function compter(genre = 'f') {
  if (plein()) return false;
  const g = lireGoogle(), m = mois(), meme = g.mois === m, passe = !meme && g.mois && g.n ? { ...g.passe, [g.mois]: g.n } : g.passe ?? {};
  return regler({ mois: m, n: compte() + 1, f: (meme ? g.f ?? 0 : 0) + (genre === 'f'), r: (meme ? g.r ?? 0 : 0) + (genre === 'r'), jour: jourGoogle(), nj: compteJour() + 1, passe: Object.fromEntries(Object.entries(passe).sort().slice(-6)) }) !== false;
}
export const retenir = (c, id) => { const lieux = { ...lireGoogle().lieux }; if (id) lieux[c] = id; else delete lieux[c]; regler({ lieux }); };
export const connu = (id) => Object.entries(lireGoogle().lieux ?? {}).find(([, v]) => v === id)?.[0] ?? null;
export const reglerCle = (cle) => { const { cle: _, ...g } = lireGoogle(); garder.ecrire('google', cle ? { ...g, cle } : g); };
// Lieux trouvés avec Google : seuls l'identifiant, permis par Google, et un nom écrit par toi sont gardés.
export const trouvailles = () => { const l = garder.lire('trouvailles', []); return Array.isArray(l) ? l.filter((x) => typeof x?.id === 'string' && typeof x.nom === 'string') : []; };
export const garderTrouvaille = (id, nom) => garder.ecrire('trouvailles', [...trouvailles().filter((x) => x.id !== id), { id, nom: nom.trim().slice(0, 60), date: jourGoogle() }].slice(-200));
export const oterTrouvaille = (id) => garder.ecrire('trouvailles', trouvailles().filter((x) => x.id !== id));

const lienMaps = (recherche) => `https://www.google.com/maps/search/?api=1&query=${recherche}`;
export const finPlafond = () => (reste() === 0 && compte() >= limite() ? 'ce mois-ci' : 'pour aujourd’hui');
export function blocGoogle(o, recherche, haut = false) {
  const g = lireGoogle(), u = lienMaps(recherche);
  if (!g.cle) return h`<div class="google"><a class="versgoogle" href="${u}" target="_blank" rel="noopener noreferrer"><b>Photos, note et avis récents</b><span>Ouvrir ce lieu dans Google Maps</span></a></div>`;
  if (plein()) return h`<div class="google"><p class="petit">Limite de sécurité atteinte ${finPlafond()} : rien de plus n’est demandé à Google.</p>${ext(u, 'Ouvrir dans Google Maps')}</div>`;
  return h`<div class="google ${haut ? 'court' : ''}" ${g.auto === false ? '' : h`data-auto`}><h3>En direct de Google</h3><button class="btn doux large" data-a="google" data-v="${o.cle}">Voir les photos, la note et les avis récents</button></div>`;
}
export function cadreGoogle(titre, params) { const f = document.createElement('iframe'); f.title = titre; f.src = `google.html#${new URLSearchParams(params)}`; return f; }
export function ouvrirGoogle(o, bouton) {
  const z = bouton.closest('.google'), f = cadreGoogle(`Photos, note et avis Google de ${o.nom}`, { m: 'fiche', c: o.cle, q: `${o.nom}, ${o.region ?? ''}, México`, lat: o.lat, lon: o.lon, t: o.type, ...(o.x?.approx && { ap: 1 }) });
  bouton.replaceWith(f); if (z?.classList.contains('court')) f.insertAdjacentHTML('afterend', '<button class="btn doux large" data-a="googleTout">Tout afficher</button>');
}
// Charge le bloc quand il arrive à l'écran, jamais avant : une fiche survolée ne consomme rien.
export function surveillerGoogle(d, o) {
  const z = d.querySelector('.google[data-auto]'), b = z?.querySelector('button'); if (!b || !navigator.onLine) return;
  const v = new IntersectionObserver((l) => { if (l.some((x) => x.isIntersecting)) { v.disconnect(); if (b.isConnected) ouvrirGoogle(o, b); } }, { root: d, threshold: 0.6 }); v.observe(b);
}

const usd = (n) => (n < 0.005 ? '0 $' : `${nb(n, 2)} $ US`), nomMois = (m) => new Intl.DateTimeFormat('fr-CA', { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${m}-15T12:00:00Z`));
const pluriel = (n, x) => `${nb(n)} ${x}${n > 1 ? 's' : ''}`;
export function compteur() {
  const g = lireGoogle(), n = compte(), l = limite(), meme = g.mois === mois(), [a, m, j] = jourGoogle().split('-').map(Number), jours = new Date(Date.UTC(a, m, 0)).getUTCDate(), fin = Math.min(l, Math.round((n / j) * jours)), passe = Object.entries(g.passe ?? {}).sort().reverse(), suivant = new Intl.DateTimeFormat('fr-CA', { day: 'numeric', month: 'long', timeZone: 'UTC' }).format(new Date(Date.UTC(a, m, 1))).replace(/^1 /, '1er ');
  return h`<div class="conso"><div class="total"><strong>${nb(n)}</strong><span>${n > 1 ? 'demandes' : 'demande'} ce mois-ci sur ${nb(l)}</span><b>${usd(facture(n * telephones(), TARIFS.kitAvance))}</b></div><meter min="0" max="${l}" high="${Math.round(l * 0.8)}" value="${n}" aria-label="Demandes à Google ce mois-ci"></meter>
    ${n >= l * 0.8 ? h`<p class="alerte">${n >= l ? 'Plafond atteint : Google reste en pause jusqu’au mois prochain.' : `Il reste ${pluriel(l - n, 'demande')} ce mois-ci. Ensuite, Google se met en pause. Rien ne devient payant.`}</p>` : ''}
    <p class="petit">${meme ? `${pluriel(g.f ?? 0, 'fiche')} et ${pluriel(g.r ?? 0, 'recherche')}. ` : ''}Aujourd’hui : ${nb(compteJour())} sur ${nb(limiteJour())}.${n && j > 2 ? ` À ce rythme, environ ${nb(fin)} à la fin du mois.` : ''} Remise à zéro le ${suivant}.</p>
    ${passe.length ? h`<details><summary>Mois précédents</summary><div><ul>${passe.map(([k, v]) => h`<li>${nomMois(k)} : ${pluriel(v, 'demande')}</li>`)}</ul></div></details>` : ''}
    <p class="mini">Ce compteur suit seulement ce téléphone. Le total officiel est dans Google Cloud, avec jusqu’à deux jours de retard.</p></div>`;
}
const form = () => h`<form class="pile" data-f="google"><label class="champ">Clé Google<input name="cle" type="password" autocomplete="off" autocapitalize="off" spellcheck="false" required minlength="30"></label><button class="btn">Activer sur cet appareil</button></form>`;
const PAS = (site) => h`<ol class="pas"><li>Ouvre Google Cloud avec ton compte Google et crée un projet pour ce guide. Si Google te propose l’essai gratuit de 90 jours, prends-le : tant que tu ne passes pas toi-même au compte payant, Google ne facture rien.</li><li>Active deux services : « Maps JavaScript API » et « Places UI Kit ». Aucun autre.</li><li>Dans « Quotas », cherche les limites par jour de ces deux services et mets chacune à ${PLAFOND_CLOUD}. S’il n’y a pas de limite par jour, arrête ici et demande de l’aide avant de continuer.</li><li>Crée une clé. Restriction d’application : « Sites web », avec ${site}</li><li>Restriction d’API : seulement ces deux services.</li><li>Dans « Facturation », ajoute une alerte de budget à 1 $. Elle prévient, elle n’arrête rien.</li><li>Colle la clé ici, jamais dans un message.</li></ol>`;
export function reglages() {
  const g = lireGoogle(), CAS = [[600, '20 fiches par jour'], [3000, '100 fiches par jour'], [12000, '400 fiches par jour']], site = location.origin.startsWith('https') ? `${location.origin}/*` : 'l’adresse de ce guide suivie de /*';
  return h`<section class="bloc pile" id="google"><h2>Photos et avis Google</h2>${g.cle ? h`<p>Activé sur cet appareil, dans la part gratuite de Google.</p>${compteur()}
    <label class="champ">Téléphones qui utilisent cette clé<select data-c="googleTel">${TELEPHONES.map((t) => h`<option value="${t}" ${t === telephones() ? h`selected` : ''}>${t}</option>`)}</select></label><p class="mini">Le plafond de ${nb(PLAFOND_MOIS)} demandes par mois est partagé entre eux, sous les 5 000 gratuites de Google. Mets le même nombre sur chaque téléphone. Au plafond, tout s’arrête : le guide n’a aucun mode payant.</p>
    <label class="coche"><input type="checkbox" data-c="googleAuto" ${g.auto === false ? '' : h`checked`}><span>Charger quand le bloc Google arrive à l’écran</span></label><div class="rangee"><button class="btn" data-a="aller" data-v="decouvrir">Trouver de nouveaux lieux</button><button class="btn doux" data-a="googleRetirer">Retirer ma clé</button></div>${ext('https://console.cloud.google.com/google/maps-apis/quotas', 'Voir mes quotas chez Google')}`
    : h`<p>Désactivé. Rien n’est envoyé à Google et rien n’est facturé.</p><p>Avec ta clé, les fiches montrent ici même les photos récentes, la note, le nombre d’avis, les derniers commentaires, les prix et les heures. Tu peux aussi chercher de nouveaux lieux autour de toi.</p>
    <details><summary>Activer en restant à 0 $</summary><div><p>Google exige une carte de crédit, même pour la part gratuite. L’ordre des étapes compte : les limites d’abord, la clé ensuite.</p>${PAS(site)}<div class="rangee">${ext('https://console.cloud.google.com/', 'Ouvrir Google Cloud')}${ext('https://developers.google.com/maps/billing-and-pricing/manage-costs', 'Régler les limites')}${ext('https://developers.google.com/maps/api-security-best-practices', 'Restreindre la clé')}</div>${form()}</div></details>
    <details><summary>Essayer sans carte de crédit</summary><div><p>Google offre une clé de démonstration : aucun mode de paiement, 100 demandes par jour, puis arrêt jusqu’au lendemain. Il faut un compte Google personnel. Elle sert à essayer, pas à un usage permanent, et les photos et les avis de clients en sont exclus.</p>${ext('https://developers.google.com/maps/demo-key', 'Page de la clé de démonstration')}<p class="petit">Tu acceptes toi-même les conditions de Google, puis tu colles la clé ici.</p>${form()}</div></details>
    <details><summary>Combien ça coûterait sans plafond</summary><div><table class="tarifs"><thead><tr><th scope="col">Par mois</th><th scope="col">Composant officiel</th><th scope="col">API brute</th></tr></thead><tbody>${CAS.map(([n, t]) => { const c = coutMois(n); return h`<tr><th scope="row">${t}</th><td>${usd(c.kitAvance)}</td><td>${usd(c.api)}</td></tr>`; })}</tbody></table><p class="petit">Le guide utilise le composant officiel et s’arrête à ${nb(PLAFOND_MOIS)} demandes par mois, tous téléphones réunis. Tarifs de <a href="${TARIFS.url}" target="_blank" rel="noopener noreferrer">Google</a>, lus le 27 décembre 2026.</p></div></details>`}
    <p class="mini">En activant cette option, tu acceptes les <a href="https://maps.google.com/help/terms_maps/" target="_blank" rel="noopener noreferrer">conditions de Google Maps</a> et les <a href="https://policies.google.com/privacy" target="_blank" rel="noopener noreferrer">règles de confidentialité de Google</a>.</p></section>`;
}
