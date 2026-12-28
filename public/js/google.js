// Google sans carte de crédit. Par défaut, chaque fiche ouvre simplement Google Maps : ni compte, ni clé, ni frais.
// En option, la clé de démonstration de Google, sans mode de paiement, montre la note et les heures dans le guide.
// La clé reste dans la mémoire de cet appareil, jamais dans le dépôt ni dans une sauvegarde.
import { garder } from './donnees.js';
import { h, ext, nb } from './ui.js';
import { etatDe, regionDe } from './geo.js';
// Google met la clé de démonstration en pause après 100 demandes par jour. Le guide s'arrête avant, et partage ce nombre entre les téléphones.
export const PLAFOND_JOUR = 90, TELEPHONES = [1, 2, 3, 4];
const pacifique = new Intl.DateTimeFormat('sv-SE', { timeZone: 'America/Los_Angeles', year: 'numeric', month: '2-digit', day: '2-digit' });
// Google remet ses compteurs à zéro à minuit, heure du Pacifique : le guide compte de la même façon.
export const jourGoogle = (t = new Date()) => pacifique.format(t);
const mois = () => jourGoogle().slice(0, 7);
export const lireGoogle = () => garder.lire('google', {});
export const telephones = () => { const t = lireGoogle().tel; return TELEPHONES.includes(t) ? t : 2; };
export const limiteJour = () => Math.floor(PLAFOND_JOUR / telephones());
export const compte = () => { const g = lireGoogle(); return g.mois === mois() ? g.n ?? 0 : 0; };
export const compteJour = () => { const g = lireGoogle(); return g.jour === jourGoogle() ? g.nj ?? 0 : 0; };
export const reste = () => Math.max(0, limiteJour() - compteJour());
export const plein = () => reste() === 0;
export const regler = (x) => garder.ecrire('google', { ...lireGoogle(), ...x });
// genre : « f » pour une fiche, « r » pour une recherche. Compté avant l'envoi : une demande ratée compte aussi.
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

// Adresses « Maps URLs » de Google : gratuites, sans clé ni compte. L'identifiant, quand il est connu, ouvre le bon lieu à coup sûr.
export const lienMaps = (recherche, id) => `https://www.google.com/maps/search/?${new URLSearchParams({ api: 1, query: recherche, ...(id && { query_place_id: id }) })}`;
export const mapsDe = (o) => lienMaps(`${o.nom} ${o.region ?? ''} ${etatDe(o.region ?? regionDe(o))}`.replace(/ +/g, ' ').trim(), lireGoogle().lieux?.[o.cle]);
const versMaps = (u, titre = 'Photos, note, avis et menu') => h`<a class="versgoogle" href="${u}" target="_blank" rel="noopener noreferrer"><b>${titre}</b><span>Ouvrir ce lieu dans Google Maps</span></a>`;
export function blocGoogle(o) {
  const g = lireGoogle(), u = mapsDe(o);
  if (!g.cle) return h`<div class="google">${versMaps(u)}</div>`;
  if (plein()) return h`<div class="google"><p class="petit">Limite atteinte pour aujourd’hui : rien de plus n’est demandé à Google.</p>${versMaps(u)}</div>`;
  return h`<div class="google" ${g.auto ? h`data-auto` : ''}><h3>En direct de Google</h3><button class="btn doux large" data-a="google" data-v="${o.cle}">Voir la note, les prix et les heures</button>${versMaps(u, 'Photos et avis des clients')}</div>`;
}
export function cadreGoogle(titre, params) { const f = document.createElement('iframe'); f.title = titre; f.src = `google.html#${new URLSearchParams(params)}`; return f; }
export const ouvrirGoogle = (o, bouton) => bouton.replaceWith(cadreGoogle(`Note, prix et heures Google de ${o.nom}`, { m: 'fiche', c: o.cle, q: `${o.nom}, ${o.region ?? ''}, México`, lat: o.lat, lon: o.lon, t: o.type, ...(o.x?.approx && { ap: 1 }) }));
// Charge le bloc quand il arrive à l'écran, jamais avant : une fiche survolée ne consomme rien.
export function surveillerGoogle(d, o) {
  const z = d.querySelector('.google[data-auto]'), b = z?.querySelector('button'); if (!b || !navigator.onLine) return;
  const v = new IntersectionObserver((l) => { if (l.some((x) => x.isIntersecting)) { v.disconnect(); if (b.isConnected) ouvrirGoogle(o, b); } }, { root: d, threshold: 0.6 }); v.observe(b);
}

const nomMois = (m) => new Intl.DateTimeFormat('fr-CA', { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${m}-15T12:00:00Z`)), pluriel = (n, x) => `${nb(n)} ${x}${n > 1 ? 's' : ''}`;
export function compteur() {
  const g = lireGoogle(), n = compteJour(), l = limiteJour(), passe = Object.entries(g.passe ?? {}).sort().reverse();
  return h`<div class="conso"><div class="total"><strong>${nb(n)}</strong><span>${n > 1 ? 'demandes' : 'demande'} aujourd’hui sur ${nb(l)}</span><b>0 $</b></div><meter min="0" max="${l}" high="${Math.round(l * 0.8)}" value="${n}" aria-label="Demandes à Google aujourd’hui"></meter>
    ${n >= l * 0.8 ? h`<p class="alerte">${n >= l ? 'Limite atteinte : Google reste en pause jusqu’à demain.' : `Il reste ${pluriel(l - n, 'demande')} aujourd’hui. Ensuite, Google se met en pause.`}</p>` : ''}
    <p class="petit">Ce mois-ci : ${pluriel(compte(), 'demande')}${compte() ? `, dont ${pluriel(g.f ?? 0, 'fiche')} et ${pluriel(g.r ?? 0, 'recherche')}` : ''}.</p>
    ${passe.length ? h`<details><summary>Mois précédents</summary><div><ul>${passe.map(([k, v]) => h`<li>${nomMois(k)} : ${pluriel(v, 'demande')}</li>`)}</ul></div></details>` : ''}</div>`;
}
const form = () => h`<form class="pile" data-f="google"><label class="champ">Clé de démonstration<input name="cle" type="password" autocomplete="off" autocapitalize="off" spellcheck="false" required minlength="30"></label><button class="btn">Activer sur cet appareil</button></form>`;
export function reglages() {
  const g = lireGoogle();
  return h`<section class="bloc pile" id="google"><h2>Google Maps, sans frais</h2><p>Chaque fiche ouvre le lieu dans Google Maps, avec ses photos, sa note, ses avis récents et souvent son menu. Aucun abonnement, aucune carte de crédit, aucune clé.</p>
    ${g.cle ? h`<h3>Clé de démonstration active</h3>${compteur()}
    <label class="champ">Téléphones qui utilisent cette clé<select data-c="googleTel">${TELEPHONES.map((t) => h`<option value="${t}" ${t === telephones() ? h`selected` : ''}>${t}</option>`)}</select></label><p class="mini">Google arrête cette clé à 100 demandes par jour. Le guide s’arrête à ${PLAFOND_JOUR}, partagées entre vos téléphones : mets le même nombre sur chacun.</p>
    <label class="coche"><input type="checkbox" data-c="googleAuto" ${g.auto ? h`checked` : ''}><span>Charger sans toucher le bouton</span></label><p class="alerte">N’ajoute jamais de compte de facturation au projet Google de cette clé : elle deviendrait une clé payante.</p><button class="btn doux" data-a="googleRetirer">Retirer ma clé</button>`
    : h`<details><summary>Facultatif : la note et les heures dans le guide</summary><div><p>Google prête une clé de démonstration : aucun mode de paiement, 100 demandes par jour, puis pause jusqu’au lendemain. Google la réserve aux essais et peut la changer ou l’arrêter. Les photos et les avis des clients en sont exclus : ils restent dans Google Maps.</p><p>Il faut un compte Google personnel. Tu acceptes toi-même les conditions de Google, puis tu colles la clé ici, jamais dans un message.</p><p class="alerte">N’ajoute jamais de compte de facturation au projet Google : la clé deviendrait payante.</p>${ext('https://developers.google.com/maps/demo-key', 'Page de la clé de démonstration')}${form()}</div></details>`}
    <p class="mini">Google Maps suit ses propres <a href="https://maps.google.com/help/terms_maps/" target="_blank" rel="noopener noreferrer">conditions</a> et <a href="https://policies.google.com/privacy" target="_blank" rel="noopener noreferrer">règles de confidentialité</a>.</p></section>`;
}
