// La page « Pour toi » et la feuille « Surprends-moi ». Chargées au premier toucher, pour garder l'accueil rapide.
import { garder } from './donnees.js';
import { E, contexte, distance, qualite, rangDe, region, signaux, tous } from './etat.js';
import { h, feuille, icone, nb, puce, quand, tete } from './ui.js';
import { APPRIS, pourToi, profil } from './profil.js';
import { appris, bellesMers, humeur, meilleures, platPrefere, surprise, tablesDesPlats } from './humeurs.js';
import { PLATS } from './tables.js';
import { photosDe, prixCourt, taille } from './decision.js';
import { imageAmbiance } from './images.js';
import { avisRapide, etiquettes, etoiles, rail, temps, tuile } from './listes.js';
import { carteMer, vueProgramme } from './accueil.js';

const image = (o, l) => { const p = photosDe(o), x = p.find((y) => y.moi) ?? p[0]; return x ? h`<img src="${taille(x.url, l)}" alt="${x.legende ?? ''}" data-cle="${o.cle}">` : imageAmbiance(o, { grand: l > 500 }); };

/* ---------- Surprends-moi ---------- */
let montree = null;
export function montrerSurprise(autre = true) {
  if (autre || !montree) montree = surprise(contexte(), humeur());
  const x = montree; if (!x) return feuille(h`<div class="fiche">${tete('Plus de surprise ici')}<p>Tu connais déjà ce que le guide a de mieux dans ce coin, ou l’humeur choisie est trop précise.</p><button class="btn" data-a="lieu">Chercher ailleurs</button></div>`, 'Surprends-moi', { cle: 'surprise' });
  const o = x.o, prix = ['activite', 'resto', 'plage'].includes(o.type) ? prixCourt(o) : null;
  feuille(h`<div class="surprise"><div class="vue">${image(o, 960)}<button class="fermer" data-a="fermer" aria-label="Fermer">×</button></div><div class="fiche"><div><h2>${o.nom}</h2><p class="petit">${[o.cat, o.region].filter(Boolean).join(', ')}. ${temps(o)}</p></div>
    <p class="pourquoi"><b>Pourquoi ici</b>${x.raison}${x.tard ? ' À garder pour un autre moment : c’est fermé ou trop tard à cette heure.' : ''}</p>${prix ? h`<p class="li-prix">${prix}</p>` : ''}<div class="rangee">${etiquettes(o)}</div>
    <div class="deux"><button class="btn" data-a="fiche" data-v="${o.cle}">Voir la fiche</button><button class="btn doux" data-a="surprise">Une autre</button></div>${avisRapide(o)}</div></div>`, 'Surprends-moi', { cle: 'surprise' });
}

/* ---------- Pour toi ---------- */
const section = (id, titre, contenu) => h`<section class="bloc" id="${id}"><h2>${titre}</h2>${contenu}</section>`;
export const pucesPlats = () => h`<div class="puces-libres">${[...PLATS, ...profil().plats.filter((p) => !PLATS.includes(p))].map((p) => puce('plat', p, p, platPrefere(p)))}</div>`;
function plats() {
  const l = tablesDesPlats();
  return h`<p class="petit">Choisis ce que tu aimes. Le guide cherche dans les menus lus, près d’ici.</p>${pucesPlats()}<form class="demande" data-f="plat"><input name="t" maxlength="30" aria-label="Un autre plat" placeholder="Un autre plat" autocomplete="off"><button class="btn doux">Ajouter</button></form>
  ${l.length ? rail(l.map((x) => tuile(x.o, x.raison))) : profil().plats.length ? h`<p class="vide">Aucune table à moins de 45 minutes ne sert ces plats, d’après les menus lus.</p>` : ''}`;
}
// Le classement : ta note d'abord, puis la visite la plus récente. Les trois premiers en grand.
function decouvertes() {
  const { classees, moins, sans } = meilleures(); if (!classees.length && !sans.length && !moins.length) return h`<p class="petit">Dans une fiche, touche « Déjà visité », puis donne tes étoiles. Tes meilleurs endroits se classent ici.</p>`;
  const date = (x) => (x.date ? `, ${quand(x.date)}` : '');
  return h`${classees.length ? h`<ol class="podium">${classees.slice(0, 3).map((x, i) => h`<li><button data-a="fiche" data-v="${x.o.cle}"><span class="vue">${image(x.o, i ? 500 : 960)}<b>${i + 1}</b></span><span class="tx"><h3>${x.o.nom}</h3><p class="petit">${nb(x.note, 1)} sur 5${date(x)}</p>${x.mot && !i ? h`<p class="mot">« ${x.mot} »</p>` : ''}</span></button></li>`)}</ol>` : ''}
  ${classees.length > 3 ? h`<ol class="liste rang-suite" start="4">${classees.slice(3).map((x, i) => h`<li><button class="ligne sans" data-a="fiche" data-v="${x.o.cle}"><span><h3>${i + 4}. ${x.o.nom}</h3><p class="petit">${nb(x.note, 1)} sur 5${date(x)}. ${x.o.region ?? ''}</p></span></button></li>`)}</ol>` : ''}
  ${moins.length ? h`<p class="petit suite-bloc">Moins aimés : ${moins.map((x) => x.o.nom).join(', ')}.</p>` : ''}
  ${sans.length ? h`<div class="a-noter"><h3>Visités, à noter</h3>${sans.slice(0, 5).map((o) => h`<div><button class="lien" data-a="fiche" data-v="${o.cle}">${o.nom}</button>${etoiles(o)}</div>`)}</div>` : ''}`;
}
const gestes = (p) => p.slice(0, 2).map((x) => `${x.mot} ${x.nom}`).join(', ');
function memoire() {
  const { aime, moins } = appris(), p = profil(), max = Math.max(4, ...aime.map((x) => x.s)), rang = (x, bon) => h`<li><span><b>${APPRIS[x.t]}</b>${bon ? h`<meter min="0" max="${max}" value="${x.s}" aria-label="Force de ce goût"></meter>` : ''}<span class="petit">Tu as ${gestes(x.p)}${x.p.length > 2 ? ` et ${x.p.length - 2} autre${x.p.length > 3 ? 's' : ''}` : ''}</span></span><button class="puce" data-a="oublier" data-v="${x.t}" aria-label="Oublier ${APPRIS[x.t].toLowerCase()}">Oublier</button></li>`;
  return h`${!p.apprendre ? h`<p>Le guide n’apprend plus de tes gestes. Il suit seulement les goûts que tu as cochés.</p>` : aime.length + moins.length ? h`<p class="petit">Un favori ou une bonne note pèse beaucoup, une visite un peu. Une mauvaise note ou un lieu masqué joue contre.</p>${aime.length ? h`<ul class="appris">${aime.slice(0, 6).map((x) => rang(x, true))}</ul>` : ''}${moins.length ? h`<h3>Proposé moins souvent</h3><ul class="appris">${moins.slice(0, 4).map((x) => rang(x))}</ul>` : ''}` : h`<p>Rien encore. Garde un favori, note une visite ou masque un endroit : les idées s’ajustent tout de suite.</p>`}
  ${p.sauf.length ? h`<p class="petit">Oubliés : ${p.sauf.map((t) => APPRIS[t].toLowerCase()).join(', ')}. <button class="lien" data-a="oublier" data-v="">Tout remettre</button></p>` : ''}
  <div class="deux suite-bloc"><button class="btn doux" data-a="profil">Mes goûts</button><button class="btn doux" data-a="apprendre">${p.apprendre ? 'Ne plus apprendre' : 'Apprendre'}</button></div><p class="mini suite-bloc">Tout reste sur ce téléphone. « Ne plus apprendre » garde tes favoris, tes notes et tes visites.</p>`;
}
const masques = () => { const l = Object.keys(E.masques).map((c) => tous().get(c)).filter(Boolean); return l.length ? section('masques', 'Lieux masqués', h`<ul class="appris">${l.map((o) => h`<li><span><b>${o.nom}</b><span class="petit">${[o.cat, o.region].filter(Boolean).join(', ')}</span></span><button class="puce" data-a="masquer" data-v="${o.cle}">Remettre</button></li>`)}</ul>`) : ''; };

/* ---------- Le rappel du matin ---------- */
// Sans serveur d'envoi ni abonnement : Android réveille l'application une fois par jour, elle lit un petit fichier public et affiche l'avis.
export const rappelPossible = () => 'Notification' in window && 'serviceWorker' in navigator && 'periodicSync' in (window.ServiceWorkerRegistration?.prototype ?? {});
const actif = () => garder.lire('rappel', false) && Notification.permission === 'granted';
const poser = async (x) => (await caches.open('donnees')).put('local/rappel.json', new Response(JSON.stringify(x), { headers: { 'content-type': 'application/json' } }));
export async function basculerRappel() {
  const r = await navigator.serviceWorker.ready;
  if (actif()) { garder.ecrire('rappel', false); await r.periodicSync.unregister('matin').catch(() => {}); await (await caches.open('donnees')).delete('local/rappel.json'); return 'Rappel du matin arrêté.'; }
  if (await Notification.requestPermission() !== 'granted') return 'Les notifications sont refusées. Tu peux les permettre dans les réglages du site.';
  try { await r.periodicSync.register('matin', { minInterval: 6 * 36e5 }); } catch { return 'Android ne le permet pas encore. Installe l’application, sers-t’en quelques jours, puis réessaie.'; }
  await poser({ region: region() }); garder.ecrire('rappel', true); return 'C’est noté. Le rappel suivra ta région.';
}
// La région change avec le voyage : le rappel la suit, sans rien envoyer.
export const suivreRappel = async () => { if (!rappelPossible() || !actif()) return; const c = await caches.open('donnees'), a = await (await c.match('local/rappel.json'))?.json().catch(() => null); if (a?.region !== region()) await poser({ ...a, region: region() }); };
const rappel = () => section('rappel', 'Chaque matin', rappelPossible() ? h`<p>Une notification avec la meilleure plage du jour, les événements et les bons plans de ta région. Android choisit l’heure exacte, le plus souvent le matin.</p><button class="btn doux large" data-a="rappel" aria-pressed="${actif() ? 'true' : 'false'}">${actif() ? 'Arrêter le rappel du matin' : 'Me prévenir le matin'}</button>` : h`<p class="petit">Tes idées, l’alerte plage et le résumé sont prêts à chaque ouverture. Cet appareil ne permet pas au guide de t’avertir quand il est fermé.</p>`);

export function vue() {
  const ctx = contexte(), mers = bellesMers(ctx, 3), l = pourToi([...tous().values()], signaux(), { qualite, distance, rare: (o) => rangDe(o)?.e === 'tresor', n: 8 });
  return h`<div class="bloc"><button class="retour" data-a="aller" data-v="accueil">${icone('fleche')}Accueil</button><h1>Pour toi</h1></div>
  ${vueProgramme(ctx, false)}
  ${section('mers', 'Plages dans un bon jour', mers.length ? h`<div class="pile">${mers.map(carteMer)}</div>` : h`<p class="petit">Aucune plage ne sort du lot aujourd’hui ni demain près d’ici. L’alerte apparaîtra sur l’accueil dès que la mer sera belle.</p>`)}
  ${l.length >= 2 ? section('choisi', 'Choisi pour toi', rail(l.map((x) => tuile(x.o, x.raison)))) : ''}
  ${section('plats', 'Tes plats préférés', plats())}
  ${section('decouvertes', 'Mes meilleures découvertes', decouvertes())}
  ${section('appris', 'Ce que le guide a appris', memoire())}
  ${masques()}${rappel()}`;
}
